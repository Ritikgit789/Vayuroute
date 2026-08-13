import React from 'react';

export type Metrics = {
  exposure_reduction_pct: number;
  pm25_avoided_ug: number;
  equivalent_minutes_avoided: number;
};

interface AirQualityCardProps {
  isDarkMode: boolean;
  metrics?: Metrics;
  groundTruth?: any;
}

const AirQualityCard: React.FC<AirQualityCardProps> = ({ isDarkMode, groundTruth }) => {
  const endPoint = groundTruth?.end_point;
  const startPoint = groundTruth?.start_point;

  // Determine AQI category level
  const getCategory = (aqi: number) => {
    if (aqi <= 50) return { label: 'Good', color: 'text-accent-green border-accent-green/30 bg-accent-green/10' };
    if (aqi <= 100) return { label: 'Moderate', color: 'text-yellow-500 border-yellow-500/30 bg-yellow-500/10' };
    return { label: 'Poor', color: 'text-red-500 border-red-500/30 bg-red-500/10' };
  };

  const aqiVal = endPoint?.aqi;
  const category = aqiVal != null ? getCategory(aqiVal) : null;

  return (
    <section className="dashboard-card aq-card transition-all duration-300 hover:border-accent-green/20">
      {/* LEFT SIDE: REAL-TIME DESTINATION AQI OR WAITING STATE */}
      <div className="aq-left">
        {endPoint ? (
          <div className="aq-main">
            <div className="flex items-baseline gap-2">
              <span className="text-6xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-accent-green to-accent-blue drop-shadow-[0_2px_8px_rgba(0,240,255,0.2)]">
                {Math.round(aqiVal)}
              </span>
              {category && (
                <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${category.color}`}>
                  {category.label}
                </span>
              )}
            </div>
            
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white mt-3">
              Destination AQI
            </p>
            
            {startPoint && (
              <p className="text-[10px] text-muted-text mt-1.5 font-medium">
                Starting point origin AQI: <span className="font-bold text-white">{Math.round(startPoint.aqi)}</span>
              </p>
            )}
          </div>
        ) : (
          <div className="aq-main py-4">
            <div className="text-4xl font-extrabold text-muted-text/30 tracking-tight">
              --
            </div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-text mt-3">
              Awaiting destination
            </p>
            <p className="text-[10px] text-muted-text/60 mt-1 leading-relaxed">
              Enter origin and destination to retrieve real-time air quality metrics.
            </p>
          </div>
        )}
      </div>

      {/* RIGHT SIDE: POLLUTANT READINGS AT DESTINATION */}
      <div className="aq-right flex flex-col justify-center">
        {endPoint ? (
          <div className="space-y-3.5 w-full">
            <p className="text-[9px] font-black uppercase tracking-[0.25em] text-muted-blue border-b border-white/5 pb-2">
              Destination Pollutants
            </p>
            
            {/* PM2.5 */}
            <div>
              <div className="flex justify-between text-[10px] font-bold mb-1">
                <span className="text-muted-text">PM2.5</span>
                <span className="text-white">{endPoint.pm25?.toFixed(2)} µg/m³</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-950/80 overflow-hidden border border-white/5">
                <div 
                  className="h-full rounded-full bg-accent-green"
                  style={{ width: `${Math.min(100, (endPoint.pm25 / 75) * 100)}%` }}
                />
              </div>
            </div>

            {/* PM10 */}
            <div>
              <div className="flex justify-between text-[10px] font-bold mb-1">
                <span className="text-muted-text">PM10</span>
                <span className="text-white">{endPoint.pm10?.toFixed(2)} µg/m³</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-950/80 overflow-hidden border border-white/5">
                <div 
                  className="h-full rounded-full bg-accent-green-soft"
                  style={{ width: `${Math.min(100, (endPoint.pm10 / 150) * 100)}%` }}
                />
              </div>
            </div>

            {/* CO */}
            <div>
              <div className="flex justify-between text-[10px] font-bold mb-1">
                <span className="text-muted-text">CO</span>
                <span className="text-white">{endPoint.co?.toFixed(2)} µg/m³</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-950/80 overflow-hidden border border-white/5">
                <div 
                  className="h-full rounded-full bg-accent-blue"
                  style={{ width: `${Math.min(100, (endPoint.co / 5) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-4 border border-dashed border-white/5 rounded-2xl bg-white/[0.01]">
            <span className="text-lg mb-1">📡</span>
            <p className="text-[9px] font-bold uppercase tracking-wider text-muted-text/50">
              Live Connection Ready
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default AirQualityCard;
