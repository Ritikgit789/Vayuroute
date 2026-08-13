import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Topbar from '../components/dashboard/Topbar';
import NavigationMap from '../components/dashboard/NavigationMap';
import AlternativeRoutes from '../components/dashboard/AlternativeRoutes';
import AirQualityCard, { type Metrics } from '../components/dashboard/AirQualityCard';
import { ForecastChartInteractive } from '../components/dashboard/ForecastChart';
import SensorReadings from '../components/dashboard/SensorReadings';
// import EcoProCard from '../components/dashboard/EcoProCard';
import type { ForecastBar, RouteOption, SensorData } from '../components/dashboard/dashboardData';
import '../styles/dashboard.css';
import { supabase } from '../utils/supabaseClient';


/**
 * Dashboard main component for EcoRoute.ai
 * Handles route search, backend sync, and dashboard widget state.
 */

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [routeInfo, setRouteInfo] = useState<{ distance: string; duration: string } | null>(null);
  const [userName, setUserName] = useState<string>('Guest');
  const [selectedRoute, setSelectedRoute] = useState<number | null>(null);
  const [originCoords, setOriginCoords] = useState<google.maps.LatLngLiteral | null>(null);
  const [destinationCoords, setDestinationCoords] = useState<google.maps.LatLngLiteral | null>(null);
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [airQualityMetrics, setAirQualityMetrics] = useState<Metrics | null>(null);
  const [routeSensorData, setRouteSensorData] = useState<any[]>([]);
  const [aqiMarkers, setAqiMarkers] = useState<{ location: [number, number]; aqi: number }[]>([]);
  const [recommendedRouteName, setRecommendedRouteName] = useState<string | null>(null);
  const [allRouteForecasts, setAllRouteForecasts] = useState<any>({});
  const [forecastLoading, setForecastLoading] = useState(false);
  const [routeQualities, setRouteQualities] = useState<Record<string, 'best' | 'moderate' | 'poor'>>({});
  const [advisory, setAdvisory] = useState<{ message: string; action: string; level: string } | null>(null);
  const [groundTruth, setGroundTruth] = useState<any>(null);

  // --- OVERLAY MODERNIZATION STATES ---
  const [originQuery, setOriginQuery] = useState("");
  const [originSuggestions, setOriginSuggestions] = useState<google.maps.places.AutocompletePrediction[]>([]);
  const [isOriginActive, setIsOriginActive] = useState(false);
  const [destQuery, setDestQuery] = useState("");
  const [destSuggestions, setDestSuggestions] = useState<google.maps.places.AutocompletePrediction[]>([]);
  const [isDestActive, setIsDestActive] = useState(false);
  const [departureTime, setDepartureTime] = useState<"now" | "scheduled">("now");
  const [activeTab, setActiveTab] = useState<"map" | "analytics" | "forecast" | "chatbot">("map");

  // Origin Autocomplete predictions
  useEffect(() => {
    if (!isOriginActive || !originQuery || !window.google?.maps?.places) {
      setOriginSuggestions([]);
      return;
    }
    const service = new window.google.maps.places.AutocompleteService();
    service.getPlacePredictions(
      { input: originQuery, componentRestrictions: { country: "in" } },
      (predictions) => setOriginSuggestions(predictions || [])
    );
  }, [originQuery, isOriginActive]);

  // Destination Autocomplete predictions
  useEffect(() => {
    if (!isDestActive || !destQuery || !window.google?.maps?.places) {
      setDestSuggestions([]);
      return;
    }
    const service = new window.google.maps.places.AutocompleteService();
    service.getPlacePredictions(
      { input: destQuery, componentRestrictions: { country: "in" } },
      (predictions) => setDestSuggestions(predictions || [])
    );
  }, [destQuery, isDestActive]);


  /**
   * Loads user name from localStorage on mount.
   */
  useEffect(() => {
    window.scrollTo(0, 0);
    const storedName = window.localStorage.getItem('userName');
    if (storedName?.trim()) {
      setUserName(storedName);
    }

    // Load preselected city coords from landing page card click
    const preselected = localStorage.getItem('preselected_destination');
    if (preselected) {
      try {
        const parsed = JSON.parse(preselected);
        if (parsed.lat && parsed.lng) {
          setDestinationCoords({ lat: parsed.lat, lng: parsed.lng });
          if (parsed.name) setDestQuery(parsed.name);
        }
      } catch (e) {
        console.error("Failed to parse preselected destination:", e);
      } finally {
        localStorage.removeItem('preselected_destination');
      }
    }
  }, []);

  // --- REAL-TIME BACKEND SYNC ---
  // This triggers every time the origin (user moving) OR destination (user searching) changes
  // const fetchEcoData = useCallback(async (origin: google.maps.LatLngLiteral, dest: google.maps.LatLngLiteral) => { ... }, []);


  /**
   * Fetches route geometry and pollution data, then triggers forecast fetch.
   * @param origin - Origin coordinates
   * @param dest - Destination coordinates
   */
  const fetchRawRouteMarkers = useCallback(async (origin: google.maps.LatLngLiteral, dest: google.maps.LatLngLiteral) => {
    try {
      setForecastLoading(true); // Start loading forecast
      setAllRouteForecasts({}); // Clear previous forecast
      setAdvisory(null); // Clear previous advisory
      setGroundTruth(null); // Clear previous ground truth
      const params = new URLSearchParams({
        sLat: origin.lat.toString(),
        sLon: origin.lng.toString(),
        dLat: dest.lat.toString(),
        dLon: dest.lng.toString(),
      });
      // Fetch route coordinates for display
      const response = await fetch(`/api/routes/raw?${params.toString()}`, {
        method: 'GET',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error('Failed to fetch route geometry');
      const data = await response.json();
      let backendRoutes: any[] = [];
      if (Array.isArray(data.routes)) {
        backendRoutes = data.routes.map((route: any, idx: number) => ({
          id: `Route_${idx + 1}`,
          name: `Route_${idx + 1}`,
          duration: route.duration,
          distance: route.distance,
          pollutionLevel: 'medium',
          label: `Route_${idx + 1}`,
          path: route.coordinates,
          avgExposureAqi: null,
        }));
      }
      setRoutes(backendRoutes);
      // Always deselect route after new destination so user must select
      setSelectedRoute(null);
      setRecommendedRouteName(null);
      setRouteQualities({}); // Reset route qualities so cards show UNKNOWN until backend responds
 
      // Fetch pollution/process data
      const processResp = await fetch('/api/routes/process', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sLat: origin.lat,
          sLon: origin.lng,
          dLat: dest.lat,
          dLon: dest.lng,
        }),
      });
      if (processResp.ok) {
        const processData = await processResp.json();
        if (processData.recommended) {
          setRecommendedRouteName(processData.recommended);
        }
        if (processData.advisory) {
          setAdvisory(processData.advisory);
        }
        if (processData.ground_truth) {
          setGroundTruth(processData.ground_truth);
        }
        // Extract route qualities (best/moderate/poor) from processData
        const qualities: Record<string, 'best' | 'moderate' | 'poor'> = {};
        Object.entries(processData).forEach(([key, value]) => {
          if (/^Route_\d+$/.test(key) && (value === 'best' || value === 'moderate' || value === 'poor')) {
            qualities[key] = value;
          }
        });
        setRouteQualities(qualities);
        if (processData.route_analysis && typeof processData.route_analysis === 'object') {
          const sensorsArr = Object.keys(processData.route_analysis).map((key) => processData.route_analysis[key]);
          setRouteSensorData(sensorsArr);
          const allMarkers: { location: [number, number]; aqi: number }[] = [];
          Object.values(processData.route_analysis).forEach((route: any) => {
            if (Array.isArray(route.details)) {
              route.details.forEach((d: any) => {
                if (Array.isArray(d.location) && typeof d.aqi === 'number') {
                  allMarkers.push({ location: d.location, aqi: d.aqi });
                }
              });
            }
          });
          setAqiMarkers(allMarkers);
        } else {
          setRouteSensorData([]);
          setAqiMarkers([]);
        }
        // Set health_metrics for AirQualityCard
        if (processData.health_metrics && typeof processData.health_metrics === 'object') {
          setAirQualityMetrics(processData.health_metrics);
        } else {
          setAirQualityMetrics(null);
        }
        // Fetch forecast after process
        try {
          const predictResp = await fetch('/api/routes/predict', { credentials: 'include' });
          if (predictResp.ok) {
            const predictData = await predictResp.json();
            setAllRouteForecasts(predictData.route_forecasts || {});
          } else {
            setAllRouteForecasts({});
          }
        } catch (e) {
          setAllRouteForecasts({});
        }
        setForecastLoading(false); // Stop loading forecast

        // Persist search history to Supabase (Postgres) / LocalStorage
        try {
          const { data: { user: currentUser } } = await supabase.auth.getUser();
          if (currentUser) {
            await supabase.from('user_searches').insert([
              {
                user_id: currentUser.id,
                search_data: processData,
              }
            ]);
          }
        } catch (dbErr) {
          console.warn("Database storage skipped:", dbErr);
        }

        try {
          const historyStr = localStorage.getItem('vayuroute_history');
          const history = historyStr ? JSON.parse(historyStr) : [];
          history.unshift(processData);
          if (history.length > 5) history.pop();
          localStorage.setItem('vayuroute_history', JSON.stringify(history));
        } catch (localErr) {
          console.warn("LocalStorage storage failed:", localErr);
        }
      } else {
        setRouteSensorData([]);
        setAqiMarkers([]);
        setAllRouteForecasts({});
      }
    } catch (error) {
      console.error('Error fetching raw route/process data:', error);
      setRouteSensorData([]);
    }
  }, []);


  /**
   * Triggers backend sync when origin or destination changes.
   */
  useEffect(() => {
    if (!destinationCoords || !originCoords) return;
    // Only re-fetch when destination changes.
    // originCoords is read from state at call time, not watched.
    const capturedOrigin = originCoords;
    const timeout = setTimeout(() => {
      fetchRawRouteMarkers(capturedOrigin, destinationCoords);
    }, 800);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destinationCoords]); // <-- intentionally omit originCoords


  /**
   * Handles logo click to redirect to landing page.
   */
  const handleLogoClick = useCallback(() => {
    navigate('/');
  }, [navigate]);


  /**
   * Handles destination search and sets destination coordinates.
   * @param placeIdOrQuery - Place ID or address string
   * @param description - Optional description
   */
  const handleSearchDestination = useCallback(async (
    placeIdOrQuery: string,
    description?: string
  ) => {
    if (!window.google?.maps) return;

    if (description) setDestQuery(description);

    // Clear old data when new search begins
    setRoutes([]);
    setRouteInfo(null);
    setAirQualityMetrics({
      exposure_reduction_pct: 0,
      pm25_avoided_ug: 0,
      equivalent_minutes_avoided: 0
    });

    // If it looks like a place_id, use PlacesService
    if (placeIdOrQuery.startsWith("ChIJ") && window.google.maps.places) {
      const service = new window.google.maps.places.PlacesService(
        document.createElement("div")
      );
      service.getDetails(
        { placeId: placeIdOrQuery },
        (place, status) => {
          if (
            status === window.google.maps.places.PlacesServiceStatus.OK &&
            place?.geometry?.location
          ) {
            const loc = place.geometry.location;
            setDestinationCoords({
              lat: loc.lat(),
              lng: loc.lng(),
            });
          } else {
            console.error("Place details failed:", status);
          }
        }
      );
      return;
    }

    // Otherwise fallback to normal address search
    const geocoder = new window.google.maps.Geocoder();
    geocoder.geocode({ address: placeIdOrQuery }, (results, status) => {
      if (status === "OK" && results?.[0]?.geometry?.location) {
        const loc = results[0].geometry.location;
        setDestinationCoords({
          lat: loc.lat(),
          lng: loc.lng(),
        });
      } else {
        console.error("Failed to geocode destination", status);
      }
    });
  }, []);

  /**
   * Handles origin search and sets origin coordinates.
   */
  const handleSearchOrigin = useCallback(async (
    placeIdOrQuery: string,
    description?: string
  ) => {
    if (!window.google?.maps) return;

    if (description) setOriginQuery(description);

    if (placeIdOrQuery.startsWith("ChIJ") && window.google.maps.places) {
      const service = new window.google.maps.places.PlacesService(
        document.createElement("div")
      );
      service.getDetails(
        { placeId: placeIdOrQuery },
        (place, status) => {
          if (
            status === window.google.maps.places.PlacesServiceStatus.OK &&
            place?.geometry?.location
          ) {
            const loc = place.geometry.location;
            setOriginCoords({
              lat: loc.lat(),
              lng: loc.lng(),
            });
          } else {
            console.error("Origin Place details failed:", status);
          }
        }
      );
      return;
    }

    const geocoder = new window.google.maps.Geocoder();
    geocoder.geocode({ address: placeIdOrQuery }, (results, status) => {
      if (status === "OK" && results?.[0]?.geometry?.location) {
        const loc = results[0].geometry.location;
        setOriginCoords({
          lat: loc.lat(),
          lng: loc.lng(),
        });
      } else {
        console.error("Failed to geocode origin", status);
      }
    });
  }, []);


  return (
    <div className={`dashboard ${isDarkMode ? 'dark' : 'light'} relative h-screen w-screen overflow-hidden`}>
      
      {/* 1. Header Topbar (Floating Glass) */}
      <Topbar
        isDarkMode={isDarkMode}
        onToggleTheme={() => setIsDarkMode((prev) => !prev)}
        userName={userName}
        onSearchDestination={handleSearchDestination}
        onLogoClick={handleLogoClick}
      />

      {/* 2. Full-Screen Background Map */}
      <NavigationMap
        isDarkMode={isDarkMode}
        onRouteCalculated={setRouteInfo}
        destinationOverride={destinationCoords}
        onOriginChange={setOriginCoords} // Map updates Dashboard's originCoords in real-time
        backendRoutes={routes}
        selectedRouteIndex={selectedRoute}
        onRouteSelect={setSelectedRoute}
        aqiMarkers={(() => {
          // Only show AQI markers for the selected route
          if (selectedRoute != null && Array.isArray(routeSensorData) && routeSensorData[selectedRoute] && Array.isArray(routeSensorData[selectedRoute].details)) {
            return routeSensorData[selectedRoute].details
              .filter((d: any) => Array.isArray(d.location) && typeof d.aqi === 'number')
              .map((d: any) => ({
                location: d.location,
                aqi: d.aqi
              }));
          }
          // If no route is selected, show no AQI markers
          return [];
        })()}
      />

      {/* 3. Floating Trip Planner Card (Top-Left overlay) */}
      <div className="trip-planner-card">
        <h2>📍 Trip Planner</h2>
        
        {/* Origin Autocomplete */}
        <div className="trip-planner-input-group relative">
          <label className="trip-planner-label">Origin</label>
          <input
            type="text"
            placeholder="Starting Point (e.g. Durgapur)"
            className="trip-planner-input"
            value={originQuery}
            onChange={(e) => setOriginQuery(e.target.value)}
            onFocus={() => setIsOriginActive(true)}
            onBlur={() => setTimeout(() => setIsOriginActive(false), 200)}
          />
          {isOriginActive && originSuggestions.length > 0 && (
            <div className="absolute top-[100%] left-0 right-0 bg-[#050b1f] border border-white/10 rounded-lg shadow-2xl max-h-40 overflow-y-auto z-50 no-scrollbar">
              {originSuggestions.map((place) => (
                <div
                  key={place.place_id}
                  onMouseDown={() => {
                    handleSearchOrigin(place.place_id, place.description);
                    setOriginSuggestions([]);
                    setIsOriginActive(false);
                  }}
                  className="p-2 text-[10px] cursor-pointer hover:bg-accent/25 text-white"
                >
                  {place.description}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Destination Autocomplete */}
        <div className="trip-planner-input-group relative">
          <label className="trip-planner-label">Destination</label>
          <input
            type="text"
            placeholder="Search destination..."
            className="trip-planner-input"
            value={destQuery}
            onChange={(e) => setDestQuery(e.target.value)}
            onFocus={() => setIsDestActive(true)}
            onBlur={() => setTimeout(() => setIsDestActive(false), 200)}
          />
          {isDestActive && destSuggestions.length > 0 && (
            <div className="absolute top-[100%] left-0 right-0 bg-[#050b1f] border border-white/10 rounded-lg shadow-2xl max-h-40 overflow-y-auto z-50 no-scrollbar">
              {destSuggestions.map((place) => (
                <div
                  key={place.place_id}
                  onMouseDown={() => {
                    handleSearchDestination(place.place_id, place.description);
                    setDestSuggestions([]);
                    setIsDestActive(false);
                  }}
                  className="p-2 text-[10px] cursor-pointer hover:bg-accent/25 text-white"
                >
                  {place.description}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Departure Time picker */}
        <div className="departure-picker">
          <span className="trip-planner-label">Departure</span>
          <div className="flex gap-2">
            <button
              onClick={() => setDepartureTime("now")}
              className={`departure-picker-toggle ${departureTime === 'now' ? 'active' : ''}`}
            >
              Depart Now
            </button>
            <button
              onClick={() => setDepartureTime("scheduled")}
              className={`departure-picker-toggle ${departureTime === 'scheduled' ? 'active' : ''}`}
            >
              Schedule
            </button>
          </div>
        </div>

        {departureTime === "scheduled" && (
          <div className="mt-3">
            <input 
              type="time" 
              className="trip-planner-input text-center" 
              defaultValue="18:00"
            />
          </div>
        )}

        <button 
          onClick={() => {
            if (originCoords && destinationCoords) {
              fetchRawRouteMarkers(originCoords, destinationCoords);
            }
          }}
          className="find-route-btn"
        >
          Find Cleanest Route
        </button>
      </div>

      {/* 4. Floating Overlay Panels (Right-side slide-outs) */}
      
      {/* Route Analytics (Drawer overlay) */}
      <div className={`overlay-panel ${activeTab === 'analytics' ? '' : 'collapsed'}`}>
        <AlternativeRoutes
          isDarkMode={isDarkMode}
          routeInfo={routeInfo}
          routes={routes}
          selectedRouteIndex={selectedRoute}
          onRouteSelect={setSelectedRoute}
          recommendedRouteName={recommendedRouteName}
          routeQualities={routeQualities}
        />
        {selectedRoute != null && routeSensorData[selectedRoute] && (
          <div className="mt-4">
            <SensorReadings
              isDarkMode={isDarkMode}
              data={{
                pm25: routeSensorData[selectedRoute]?.avg_pm25 ?? null,
                pm10: routeSensorData[selectedRoute]?.avg_pm10 ?? null,
                co: routeSensorData[selectedRoute]?.avg_co ?? null,
                humidity: 0,
                temperature: 0,
                windSpeed: 0,
              }}
            />
          </div>
        )}
      </div>

      {/* AQI Forecast Timeline overlay */}
      <div className={`overlay-panel ${activeTab === 'forecast' ? '' : 'collapsed'}`}>
        <AirQualityCard isDarkMode={isDarkMode} metrics={airQualityMetrics ?? undefined} groundTruth={groundTruth} />
        
        {advisory && (
          <div className={`advisory-card mt-4 level-${advisory.level}`}>
            <div className="advisory-header">
              <span className="advisory-title">⚡ Vayu Advisor</span>
              <span className="advisory-level-badge">{advisory.level}</span>
            </div>
            <p className="advisory-message">"{advisory.message}"</p>
            <div className="advisory-action">&gt; {advisory.action}</div>
          </div>
        )}

        <div className="mt-4">
          <ForecastChartInteractive
            isDarkMode={isDarkMode}
            loading={forecastLoading}
            forecastData={(() => {
              if (
                selectedRoute != null &&
                Array.isArray(routes) &&
                routes[selectedRoute] &&
                allRouteForecasts &&
                allRouteForecasts[routes[selectedRoute].name] &&
                Array.isArray(allRouteForecasts[routes[selectedRoute].name].forecast)
              ) {
                return allRouteForecasts[routes[selectedRoute].name].forecast.map((f: any) => ({
                  time: f.time,
                  value: f.aqi,
                  level: f.health_info.category === 'Satisfactory' ? 'low' : f.health_info.category === 'Moderate' ? 'medium' : 'high',
                  color: f.health_info.color,
                }));
              }
              return [];
            })()}
          />
        </div>
      </div>

      {/* 5. Automatic Route Summary Card overlay (Bottom-Right) */}
      {routeInfo && routes.length > 0 && (
        <div className="route-summary-card">
          <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-2">
            <span className="text-[10px] font-black uppercase text-accent-green">Route Summary</span>
            {selectedRoute !== null && (
              <span className="text-[9px] font-black uppercase bg-[#00F0FF]/15 text-[#00F0FF] px-2 py-0.5 rounded-full border border-[#00F0FF]/20">
                {routeQualities[`Route_${selectedRoute + 1}`] || 'moderate'} Route
              </span>
            )}
          </div>
          <div className="space-y-1.5 text-xs">
            <p className="font-extrabold text-white flex justify-between">
              <span>Distance:</span> <span>{routeInfo.distance}</span>
            </p>
            <p className="font-extrabold text-white flex justify-between">
              <span>Time:</span> <span>{routeInfo.duration}</span>
            </p>
            {airQualityMetrics && (
              <>
                <p className="text-accent-green font-bold flex justify-between">
                  <span>Exposure Reduced:</span> <span>{airQualityMetrics.exposure_reduction_pct}%</span>
                </p>
                <div className="mt-3 pt-2 border-t border-white/5 flex justify-between items-center bg-white/[0.02] p-2 rounded-xl">
                  <span className="text-[10px] text-muted-text font-semibold">⚡ Eco Savings:</span>
                  <span className="text-[10px] font-black text-[#00F0FF]">
                    ${(parseFloat(routeInfo.distance) * 0.12).toFixed(2)} Saved • -{(parseFloat(routeInfo.distance) * 0.08).toFixed(1)}kg CO₂
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 6. Floating Bottom Navigation Dock */}
      <div className="bottom-nav-dock">
        <button
          onClick={() => setActiveTab("map")}
          className={`bottom-nav-tab ${activeTab === 'map' ? 'active' : ''}`}
        >
          🗺️ Map View
        </button>
        <button
          onClick={() => setActiveTab("analytics")}
          className={`bottom-nav-tab ${activeTab === 'analytics' ? 'active' : ''}`}
        >
          📊 Route Analytics
        </button>
        <button
          onClick={() => setActiveTab("forecast")}
          className={`bottom-nav-tab ${activeTab === 'forecast' ? 'active' : ''}`}
        >
          🌿 AQI Forecast
        </button>
        <button
          onClick={() => navigate('/chat')}
          className={`bottom-nav-tab`}
        >
          💬 AI Assistant
        </button>
      </div>

    </div>
  );
};

export default Dashboard;