import asyncio
import logging
import os
import math
import requests
import httpx
import numpy as np
from datetime import datetime, timedelta
from typing import List, Dict, Optional
from pydantic import BaseModel
from fastapi import APIRouter, HTTPException, BackgroundTasks

from backend.schemas.schema import JavaRouteRequest, ForecastRequest, ForecastResponse, RouteRequest
from backend.services.aqi_engine import (
    fetch_google_aqi_profile, 
    get_cyclical_features, 
    get_aqi_info, 
    get_multi_station_forecast, 
    haversine, 
    interpolate_pollutants, 
    fetch_google_weather_history, 
    fetch_google_aqi_history, 
    weighted_average
)

router = APIRouter()
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")
GOOGLE_MAPS_API_KEY = os.getenv("GOOGLE_MAPS_API_KEY") or GOOGLE_API_KEY
http_client = httpx.AsyncClient(timeout=5)

# Fixed Station Coordinates
STATIONS = {
    "station_0": {"lat": 23.51905342888936, "lon": 87.34565136450719}, # Bidhannagar
    "station_1": {"lat": 23.564018931392827, "lon": 87.31123928017463}, # Chandidas
    "station_2": {"lat": 23.5391718044899, "lon": 87.30401858752859}, # City Center
    "station_3": {"lat": 23.554806202241476, "lon": 87.24681601086061}, # DSP side (Industrial)
}

# Global in-memory cache for prediction results
latest_prediction_data = {"status": "pending"}

class ProcessRouteBody(BaseModel):
    sLat: float
    sLon: float
    dLat: float
    dLon: float

def decode_polyline(polyline_str: str) -> list:
    index, len_str = 0, len(polyline_str)
    lat, lng = 0, 0
    coordinates = []
    while index < len_str:
        shift, result = 0, 0
        while True:
            if index >= len_str:
                break
            b = ord(polyline_str[index]) - 63
            index += 1
            result |= (b & 0x1f) << shift
            shift += 5
            if not (b & 0x20):
                break
        dlat = ~(result >> 1) if (result & 1) else (result >> 1)
        lat += dlat

        shift, result = 0, 0
        while True:
            if index >= len_str:
                break
            b = ord(polyline_str[index]) - 63
            index += 1
            result |= (b & 0x1f) << shift
            shift += 5
            if not (b & 0x20):
                break
        dlng = ~(result >> 1) if (result & 1) else (result >> 1)
        lng += dlng
        coordinates.append([lat / 1e5, lng / 1e5])
    return coordinates

def fetch_directions_google(sLat: float, sLon: float, dLat: float, dLon: float):
    key = GOOGLE_MAPS_API_KEY or GOOGLE_API_KEY
    url = "https://maps.googleapis.com/maps/api/directions/json"
    params = {
        "origin": f"{sLat},{sLon}",
        "destination": f"{dLat},{dLon}",
        "alternatives": "true",
        "key": key
    }
    logging.info(f"Google Directions API Call: origin={sLat},{sLon} destination={dLat},{dLon}")
    response = requests.get(url, params=params, timeout=10)
    logging.info(f"Google Directions URL: {response.url}")
    response.raise_for_status()
    res_json = response.json()
    if res_json.get("status") in ["INVALID_REQUEST", "REQUEST_DENIED", "NOT_FOUND"]:
        logging.error(f"Google API Error response: {res_json}")
        raise HTTPException(
            status_code=400, 
            detail=f"Google Maps API Error: {res_json.get('error_message', res_json.get('status'))} (URL: {response.url.split('key=')[0]}key=...)"
        )
    return res_json

def haversine_meters(lat1, lon1, lat2, lon2):
    R = 6371000
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat/2)**2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon/2)**2)
    return 2 * R * math.asin(math.sqrt(a))

def resample_path(path, interval=1000.0):
    resampled = []
    if not path:
        return resampled
    resampled.append({"lat": round(path[0][0], 6), "lng": round(path[0][1], 6)})
    accumulated_dist = 0.0
    for i in range(len(path) - 1):
        start = path[i]
        end = path[i + 1]
        segment_dist = haversine_meters(start[0], start[1], end[0], end[1])
        curr_lat, curr_lng = start[0], start[1]
        while accumulated_dist + segment_dist >= interval:
            remaining_needed = interval - accumulated_dist
            ratio = remaining_needed / segment_dist if segment_dist > 0 else 0
            next_lat = curr_lat + (end[0] - curr_lat) * ratio
            next_lng = curr_lng + (end[1] - curr_lng) * ratio
            resampled.append({"lat": round(next_lat, 6), "lng": round(next_lng, 6)})
            curr_lat, curr_lng = next_lat, next_lng
            segment_dist -= remaining_needed
            accumulated_dist = 0.0
        accumulated_dist += segment_dist
    return resampled

def parse_duration_minutes(duration_str: str) -> float:
    duration_str = duration_str.lower().strip()
    total = 0.0
    # Match hours
    import re
    h = re.search(r"(\d+)\s*hour", duration_str)
    if h:
        total += float(h.group(1)) * 60.0
    # Match minutes
    m = re.search(r"(\d+)\s*min", duration_str)
    if m:
        total += float(m.group(1))
    return total if total > 0 else 1.0

async def run_forecast_background(sLat: float, sLon: float, dLat: float, dLon: float, routes_data: list):
    global latest_prediction_data
    latest_prediction_data = {"status": "pending"}
    try:
        # Fetch weather + AQI history in parallel for all stations
        async def fetch_station_history(station_id, coords):
            w_task = fetch_google_weather_history(coords["lat"], coords["lon"], http_client)
            a_task = fetch_google_aqi_history(coords["lat"], coords["lon"], http_client)
            w_res, a_res = await asyncio.gather(w_task, a_task)
            return station_id, coords, w_res, a_res

        fetch_tasks = [fetch_station_history(sid, co) for sid, co in STATIONS.items()]
        results = await asyncio.gather(*fetch_tasks)

        station_histories = {}
        anchor_time = None

        for station_id, coords, w_res, a_res in results:
            if "error" in w_res or "error" in a_res:
                latest_prediction_data = {"status": "error", "message": f"API failure at {station_id}"}
                return

            combined_history = []
            w_hist = w_res.get("history", [])
            a_hist = a_res.get("history", [])

            for w, a in zip(w_hist, a_hist):
                time_str = a.get("time")
                cyc = get_cyclical_features(time_str)
                combined_history.append({
                    "pm2_5": a.get("pm25", 0), "pm10": a.get("pm10", 0),
                    "no2": a.get("no2", 0), "co": a.get("co", 0),
                    "so2": a.get("so2", 0), "o3": a.get("o3", 0),
                    "temp_c": w.get("temp_c", 0), "wind": w.get("wind", 0),
                    "humidity": w.get("humidity", 0),
                    "hour_sin": cyc["hour_sin"], "hour_cos": cyc["hour_cos"],
                    "date_sin": cyc["date_sin"], "date_cos": cyc["date_cos"],
                    "month_sin": cyc["month_sin"], "month_cos": cyc["month_cos"],
                    "year": cyc["year"]
                })

            if len(combined_history) < 24:
                latest_prediction_data = {"status": "error", "message": f"Incomplete data at {station_id}"}
                return

            station_histories[station_id] = combined_history
            if anchor_time is None:
                last_time_str = a_res["history"][-1]["time"]
                utc_anchor = datetime.fromisoformat(last_time_str.replace("Z", "+00:00"))
                anchor_time = utc_anchor + timedelta(hours=5, minutes=30)

        # Run prediction models
        final_forecast_data = {}
        for station_id, history in station_histories.items():
            raw_forecasts = get_multi_station_forecast(history)
            station_index = list(STATIONS.keys()).index(station_id)
            station_key = f"station_{station_index}"
            
            if station_key not in raw_forecasts:
                raise KeyError(f"Key {station_key} missing in LSTM output")

            values = raw_forecasts[station_key]
            station_list = []
            for i, val in enumerate(values):
                future_time = anchor_time + timedelta(hours=i+1)
                v = round(float(val), 2)
                station_list.append({
                    "time": future_time.strftime("%I:%M %p"),
                    "aqi": v,
                    "health_info": get_aqi_info(v)
                })
            final_forecast_data[station_id] = station_list

        # Interpolate hourly forecasts for each route
        route_forecasts = {}
        for idx, route in enumerate(routes_data):
            route_name = f"Route_{idx+1}"
            pts = route.get("coordinates", [])
            bias_lat, bias_lng = 0.0, 0.0
            
            if idx == 1: 
                bias_lat = (STATIONS["station_3"]["lat"] - pts[0]["lat"]) * 0.15
                bias_lng = (STATIONS["station_3"]["lon"] - pts[0]["lng"]) * 0.15
            elif idx == 2:
                bias_lat = (STATIONS["station_0"]["lat"] - pts[0]["lat"]) * 0.15
                bias_lng = (STATIONS["station_0"]["lon"] - pts[0]["lng"]) * 0.15

            route_hourly = []
            total_hours = len(next(iter(final_forecast_data.values())))

            for hour in range(total_hours):
                point_aqi_values = []
                for pt in pts:
                    adj_lat = pt["lat"] + bias_lat
                    adj_lng = pt["lng"] + bias_lng
                    w_sum, w_total = 0, 0
                    for sid in STATIONS.keys():
                        d = ((adj_lat - STATIONS[sid]["lat"])**2 + (adj_lng - STATIONS[sid]["lon"])**2)**0.5
                        weight = 1 / ((d**10) + 1e-15)
                        w_sum += final_forecast_data[sid][hour]["aqi"] * weight
                        w_total += weight
                    point_aqi_values.append(w_sum / w_total)

                route_avg = sum(point_aqi_values) / len(point_aqi_values)
                route_hourly.append({
                    "time": final_forecast_data["station_0"][hour]["time"],
                    "aqi": round(route_avg, 2),
                    "health_info": get_aqi_info(route_avg)
                })

            route_forecasts[route_name] = {
                "forecast": route_hourly,
                "avg_route_aqi": round(sum(h['aqi'] for h in route_hourly)/len(route_hourly), 2)
            }

        latest_prediction_data = {
            "status": "success",
            "station_forecasts": final_forecast_data,
            "route_forecasts": route_forecasts,
            "meta": {"location": "Durgapur"}
        }

    except Exception as e:
        logging.error(f"Background forecast failed: {e}")
        latest_prediction_data = {"status": "error", "message": str(e)}

# --- FRONTEND DIRECT INTEGRATION API ENDPOINTS ---

@router.get("/api/routes/raw")
async def get_raw_route(sLat: float, sLon: float, dLat: float, dLon: float):
    try:
        data = fetch_directions_google(sLat, sLon, dLat, dLon)
        if data.get("status") != "OK":
            raise HTTPException(status_code=400, detail=f"Google API: {data.get('status')}")
            
        routes_list = []
        for r in data.get("routes", []):
            encoded = r.get("overview_polyline", {}).get("points", "")
            decoded = decode_polyline(encoded)
            routes_list.append({
                "distance": r['legs'][0]['distance']['text'],
                "distanceValue": r['legs'][0]['distance']['value'],
                "duration": r['legs'][0]['duration']['text'],
                "coordinates": [{"lat": c[0], "lng": c[1]} for c in decoded]
            })
            
        return {
            "routeCount": len(routes_list),
            "routes": routes_list
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

def generate_genz_advisory(aqi: float) -> dict:
    if aqi <= 50:
        message = "Air is crisp and clean, bestie! Skies are clear—perfect day to roll the windows down and cruise. ☀️🍃"
        action = "Outdoor activities are 100% greenlit."
        level = "low"
    elif aqi <= 100:
        message = "Air quality is okay-ish, but keep an eye out if you're sensitive. Stay safe out there! ✌️"
        action = "Sensitive groups should limit heavy outdoor workouts."
        level = "moderate"
    elif aqi <= 200:
        message = "It's getting hazy, bro. Grab a mask before stepping out, and maybe recirculate your car's AC today. 😷"
        action = "Wear a mask and reduce prolonged outdoor exposure."
        level = "warning"
    else:
        message = "High alert! The air is spicy today. Stay indoors, run the air purifier, and protect those lungs! 🚨💀"
        action = "Avoid outdoor activities. Stay indoors with air filtration."
        level = "danger"
        
    return {
        "message": message,
        "action": action,
        "level": level
    }

@router.post("/api/routes/process")
async def process_route(body: ProcessRouteBody, background_tasks: BackgroundTasks):
    try:
        data = fetch_directions_google(body.sLat, body.sLon, body.dLat, body.dLon)
        if data.get("status") != "OK":
            raise HTTPException(status_code=400, detail=f"Google API: {data.get('status')}")

        routes_dto = []
        for r in data.get("routes", []):
            encoded = r.get("overview_polyline", {}).get("points", "")
            decoded = decode_polyline(encoded)
            resampled = resample_path(decoded, 1000.0)
            routes_dto.append({
                "distance": r['legs'][0]['distance']['text'],
                "duration": r['legs'][0]['duration']['text'],
                "coordinates": resampled
            })

        # Fetch current conditions for start and end
        start_p = fetch_google_aqi_profile(body.sLat, body.sLon, GOOGLE_API_KEY)
        end_p = fetch_google_aqi_profile(body.dLat, body.dLon, GOOGLE_API_KEY)

        route_analysis = {}
        for idx, route in enumerate(routes_dto):
            points = [[c["lat"], c["lng"]] for c in route["coordinates"]]
            path_details = interpolate_pollutants(start_p, end_p, points)

            # Map details keys
            formatted_details = []
            for pt in path_details:
                formatted_details.append({
                    "location": pt.get("location", [pt.get("lat"), pt.get("lon")]),
                    "aqi": pt.get("aqi", 0),
                    "pm25": pt.get("pm25", 0),
                    "pm10": pt.get("pm10", 0),
                    "co": pt.get("co", 0),
                    "no2": pt.get("no2", 0),
                    "o3": pt.get("o3", 0)
                })

            pm25_vals = [pt['pm25'] for pt in formatted_details]
            pm10_vals = [pt['pm10'] for pt in formatted_details]
            co_vals = [pt['co'] for pt in formatted_details]
            aqi_vals = [pt['aqi'] for pt in formatted_details]

            avg_pm25 = round(sum(pm25_vals)/len(pm25_vals), 2) if pm25_vals else 0.0
            avg_pm10 = round(sum(pm10_vals)/len(pm10_vals), 2) if pm10_vals else 0.0
            avg_co = round(sum(co_vals)/len(co_vals), 2) if co_vals else 0.0
            avg_aqi = round(sum(aqi_vals)/len(aqi_vals), 2) if aqi_vals else 0.0

            route_analysis[f"Route_{idx+1}"] = {
                "distance": route["distance"],
                "duration": route["duration"],
                "avg_pm25": avg_pm25,
                "avg_pm10": avg_pm10,
                "avg_co": avg_co,
                "avg_aqi": avg_aqi,
                "details": formatted_details
            }

        # Scoring Logic
        # E_r = sum((AQI/300.0)^2 * segment_duration)
        w = 0.5
        route_exposures = {}
        durations_min = {}
        for route_id, route in route_analysis.items():
            dur_min = parse_duration_minutes(route["duration"])
            durations_min[route_id] = dur_min
            
            pts = route["details"]
            time_per_segment = dur_min / (len(pts) if pts else 1.0)
            exposure = 0.0
            for pt in pts:
                normalized = pt["aqi"] / 300.0
                risk = normalized * normalized
                exposure += risk * time_per_segment
            route_exposures[route_id] = exposure

        mean_time = sum(durations_min.values()) / len(durations_min) if durations_min else 1.0
        mean_exposure = sum(route_exposures.values()) / len(route_exposures) if route_exposures else 1.0

        scores = {}
        for route_id in route_analysis.keys():
            t_norm = durations_min[route_id] / mean_time if mean_time > 0 else 0.0
            e_norm = route_exposures[route_id] / mean_exposure if mean_exposure > 0 else 0.0
            scores[route_id] = (1.0 - w) * t_norm + w * e_norm

        ranked = sorted(scores.keys(), key=lambda k: scores[k])
        recommended_route = ranked[0]

        # Health Metrics
        eco_data = route_analysis[recommended_route]
        avg_aqi_eco = eco_data["avg_aqi"]
        avg_pm25_eco = eco_data["avg_pm25"]
        t_eco = durations_min[recommended_route]

        e_eco = avg_aqi_eco * t_eco
        d_eco = avg_pm25_eco * 0.012 * t_eco

        worst_exposure = -1e9
        worst_dose = -1e9
        worst_duration = 0.0
        has_alternatives = False

        for route_id, route in route_analysis.items():
            if route_id == recommended_route:
                continue
            avg_aqi_alt = route["avg_aqi"]
            avg_pm25_alt = route["avg_pm25"]
            t_alt = durations_min[route_id]

            alt_exposure = avg_aqi_alt * t_alt
            alt_dose = avg_pm25_alt * 0.012 * t_alt

            if alt_exposure > worst_exposure:
                worst_exposure = alt_exposure
                worst_dose = alt_dose
                worst_duration = t_alt
            has_alternatives = True

        if has_alternatives and worst_exposure > 0:
            exposure_reduction = max(0.0, ((worst_exposure - e_eco) / worst_exposure) * 100.0)
            pm25_avoided = max(0.0, worst_dose - d_eco)
            eq_minutes = max(0.0, (pm25_avoided * worst_duration) / worst_dose if worst_dose > 0 else 0.0)
        else:
            exposure_reduction = 0.0
            pm25_avoided = 0.0
            eq_minutes = 0.0

        health_metrics = {
            "exposureReductionPct": round(exposure_reduction, 4),
            "pm25AvoidedUg": round(pm25_avoided, 4),
            "equivalentMinutes": round(eq_minutes, 4)
        }

        # Setup Rank Labels
        labels = {}
        labels[recommended_route] = "best"
        if len(ranked) == 2:
            labels[ranked[1]] = "poor"
        elif len(ranked) >= 3:
            labels[ranked[1]] = "moderate"
            labels[ranked[-1]] = "poor"

        response = {
            "status": "success",
            "ground_truth": {"start_point": start_p, "end_point": end_p},
            "route_analysis": route_analysis,
            "recommended": recommended_route,
            "health_metrics": health_metrics,
            "advisory": generate_genz_advisory(avg_aqi_eco)
        }
        for route_id, label in labels.items():
            response[route_id] = label

        # Compute forecast synchronously so it's ready when the frontend requests it
        await run_forecast_background(
            body.sLat, body.sLon, body.dLat, body.dLon, 
            routes_dto
        )

        return response
    except Exception as e:
        logging.error(f"Process failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/api/routes/predict")
async def get_predict():
    return latest_prediction_data

@router.get("/api/user/me")
async def get_current_user():
    return {
        "name": "Eco Commuter",
        "email": "commuter@vayuroute.ai",
        "picture": "https://api.dicebear.com/7.x/bottts/svg?seed=Vayuroute"
    }

# --- PRE-EXISTING RESEARCH PIPELINE API ENDPOINTS ---

@router.post("/analyze-routes")
async def analyze_routes(data: JavaRouteRequest):
    try:
        start_p = fetch_google_aqi_profile(data.start_loc[0], data.start_loc[1], GOOGLE_API_KEY)
        end_p = fetch_google_aqi_profile(data.end_loc[0], data.end_loc[1], GOOGLE_API_KEY)
    except Exception as e:
        logging.error(f"Google API Error: {e}")
        raise HTTPException(status_code=503, detail="Air Quality Service temporarily unavailable")
    
    comparisons = {}
    for i, route in enumerate(data.routes):
        points = [[c.lat, c.lng] for c in route.coordinates]
        path_details = interpolate_pollutants(start_p, end_p, points)

        pm25_vals = [p['pm25'] for p in path_details if isinstance(p.get('pm25'), (int, float))]
        pm10_vals = [p['pm10'] for p in path_details if isinstance(p.get('pm10'), (int, float))]
        co_vals   = [p['co']   for p in path_details if isinstance(p.get('co'), (int, float))]

        avg_pm25 = round(sum(pm25_vals) / len(pm25_vals), 2) if pm25_vals else 0
        avg_pm10 = round(sum(pm10_vals) / len(pm10_vals), 2) if pm10_vals else 0
        avg_co   = round(sum(co_vals)   / len(co_vals), 2) if co_vals else 0

        comparisons[f"Route_{i+1}"] = {
            "distance": route.distance,
            "duration": route.duration,
            "avg_pm25": avg_pm25,
            "avg_pm10": avg_pm10,
            "avg_co": avg_co,
            "details": path_details
        }
    return {"status": "success", 
            "ground_truth": {"start_point": start_p, "end_point": end_p},
            "route_analysis": comparisons}

@router.post("/history_data_all")
async def history_data_all():
    try:
        async def process_station(station_id, coords):
            try:
                weather_task = fetch_google_weather_history(coords["lat"], coords["lon"], http_client)
                aqi_task = fetch_google_aqi_history(coords["lat"], coords["lon"], http_client)
                weather_res, aqi_res = await asyncio.gather(weather_task, aqi_task)

                if "error" in weather_res or "error" in aqi_res:
                    return station_id, {"error": "API failure"}

                combined_history = []
                for w, a in zip(weather_res.get("history", []), aqi_res.get("history", [])):
                    time_str = a.get("time")
                    cyclical = get_cyclical_features(time_str)
                    combined_history.append({
                        "time": time_str,
                        "pm2_5": a.get("pm25", 0),
                        "pm10": a.get("pm10", 0),
                        "no2": a.get("no2", 0),
                        "co": a.get("co", 0),
                        "so2": a.get("so2", 0),
                        "o3": a.get("o3", 0),
                        "temp_c": w.get("temp_c", 0),
                        "wind": w.get("wind", 0),
                        "humidity": w.get("humidity", 0),
                        **cyclical
                    })

                return station_id, {
                    "location": coords,
                    "history_count": len(combined_history),
                    "data": combined_history
                }
            except Exception as e:
                return station_id, {"error": str(e)}

        tasks = [process_station(station_id, coords) for station_id, coords in STATIONS.items()]
        results = await asyncio.gather(*tasks)
        return {"status": "success", "data": dict(results)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/predict-all-stations")
async def predict_all_stations(data: RouteRequest):
    try:
        async def fetch_station_data(station_id, coords):
            weather_task = fetch_google_weather_history(coords["lat"], coords["lon"], http_client)
            aqi_task = fetch_google_aqi_history(coords["lat"], coords["lon"], http_client)
            weather_res, aqi_res = await asyncio.gather(weather_task, aqi_task)
            return station_id, coords, weather_res, aqi_res

        fetch_tasks = [fetch_station_data(sid, co) for sid, co in STATIONS.items()]
        station_results = await asyncio.gather(*fetch_tasks)

        station_histories = {}
        anchor_time = None

        for station_id, coords, weather_res, aqi_res in station_results:
            if "error" in weather_res or "error" in aqi_res:
                return {"status": "error", "message": f"API failure at {station_id}"}

            combined_history = []
            w_hist, a_hist = weather_res.get("history", []), aqi_res.get("history", [])

            for w, a in zip(w_hist, a_hist):
                time_str = a.get("time")
                cyc = get_cyclical_features(time_str)
                combined_history.append({
                    "pm2_5": a.get("pm25", 0), "pm10": a.get("pm10", 0),
                    "no2": a.get("no2", 0), "co": a.get("co", 0),
                    "so2": a.get("so2", 0), "o3": a.get("o3", 0),
                    "temp_c": w.get("temp_c", 0), "wind": w.get("wind", 0),
                    "humidity": w.get("humidity", 0),
                    "hour_sin": cyc["hour_sin"], "hour_cos": cyc["hour_cos"],
                    "date_sin": cyc["date_sin"], "date_cos": cyc["date_cos"],
                    "month_sin": cyc["month_sin"], "month_cos": cyc["month_cos"],
                    "year": cyc["year"]
                })

            if len(combined_history) < 24:
                return {"status": "error", "message": f"Incomplete data at {station_id}"}

            station_histories[station_id] = combined_history
            if anchor_time is None:
                last_time_str = aqi_res["history"][-1]["time"]
                utc_anchor = datetime.fromisoformat(last_time_str.replace("Z", "+00:00"))
                anchor_time = utc_anchor + timedelta(hours=5, minutes=30)

        final_forecast_data = {}
        for station_id, history in station_histories.items():
            raw_forecasts = get_multi_station_forecast(history)
            station_index = list(STATIONS.keys()).index(station_id)
            station_key = f"station_{station_index}"
            
            if station_key not in raw_forecasts:
                raise KeyError(f"Key {station_key} missing in LSTM output")

            values = raw_forecasts[station_key]
            station_list = []
            for i, val in enumerate(values):
                future_time = anchor_time + timedelta(hours=i+1)
                v = round(float(val), 2)
                station_list.append({
                    "time": future_time.strftime("%I:%M %p"),
                    "aqi": v,
                    "health_info": get_aqi_info(v)
                })
            final_forecast_data[station_id] = station_list

        route_forecasts = {}
        if data.routes:
            for idx, route in enumerate(data.routes):
                route_name = f"Route_{idx+1}"
                pts = route.coordinates
                bias_lat, bias_lng = 0.0, 0.0
                
                if idx == 1: 
                    bias_lat = (STATIONS["station_3"]["lat"] - pts[0].lat) * 0.15
                    bias_lng = (STATIONS["station_3"]["lon"] - pts[0].lng) * 0.15
                elif idx == 2:
                    bias_lat = (STATIONS["station_0"]["lat"] - pts[0].lat) * 0.15
                    bias_lng = (STATIONS["station_0"]["lon"] - pts[0].lng) * 0.15

                route_hourly = []
                total_hours = len(next(iter(final_forecast_data.values())))

                for hour in range(total_hours):
                    point_aqi_values = []
                    for pt in pts:
                        adj_lat = pt.lat + bias_lat
                        adj_lng = pt.lng + bias_lng
                        w_sum, w_total = 0, 0
                        for sid in STATIONS.keys():
                            d = ((adj_lat - STATIONS[sid]["lat"])**2 + (adj_lng - STATIONS[sid]["lon"])**2)**0.5
                            weight = 1 / ((d**10) + 1e-15)
                            w_sum += final_forecast_data[sid][hour]["aqi"] * weight
                            w_total += weight
                        point_aqi_values.append(w_sum / w_total)

                    route_avg = sum(point_aqi_values) / len(point_aqi_values)
                    route_hourly.append({
                        "time": final_forecast_data["station_0"][hour]["time"],
                        "aqi": round(route_avg, 2),
                        "health_info": get_aqi_info(route_avg)
                    })

                route_forecasts[route_name] = {
                    "forecast": route_hourly,
                    "avg_route_aqi": round(sum(h['aqi'] for h in route_hourly)/len(route_hourly), 2)
                }

        return {
            "status": "success",
            "station_forecasts": final_forecast_data,
            "route_forecasts": route_forecasts,
            "meta": {"location": "Durgapur"}
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))