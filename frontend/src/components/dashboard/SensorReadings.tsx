import React from 'react';
import { SensorData } from './dashboardData';

interface SensorReadingsProps {
  isDarkMode: boolean;
  data?: (SensorData & { co?: number }) | null;
}

const SensorReadings: React.FC<SensorReadingsProps> = ({ data, isDarkMode }) => {
  return (
    <section className="sensor-section w-full">
      {/* PREMIUM STYLED HEADER */}
      <div className="flex items-center gap-3 mb-6">
        <div className={`h-[1px] flex-1 bg-gradient-to-r from-transparent via-accent-green/40 ${isDarkMode ? 'to-accent-green/10' : 'to-accent-green/20'}`} />
        <p className="text-[10px] font-bold tracking-[0.25em] text-accent-green uppercase whitespace-nowrap">
          Live Data
        </p>
        <div className="h-[2px] w-[2px] rounded-full bg-accent-green animate-pulse shadow-[0_0_8px_#00F0FF]" />
        <div className={`h-[1px] flex-1 bg-gradient-to-l from-transparent via-accent-green/40 ${isDarkMode ? 'to-accent-green/10' : 'to-accent-green/20'}`} />
      </div>

      {/* SENSOR LIST */}
      <ul className="grid grid-cols-1 gap-3">
        {[
          { 
            label: 'PM2.5', 
            value: data?.pm25, 
            unit: 'µg/m³', 
            color: 'bg-orange-500', 
            glow: 'shadow-[0_0_12px_rgba(249,115,22,0.3)]' 
          },
          { 
            label: 'PM10', 
            value: data?.pm10, 
            unit: 'µg/m³', 
            color: 'bg-blue-500 dark:bg-accent-green-soft', 
            glow: 'shadow-[0_0_12px_rgba(0,163,255,0.3)]' 
          },
          { 
            label: 'CO', 
            value: data?.co, 
            unit: 'µg/m³', 
            color: 'bg-accent-blue', 
            glow: 'shadow-[0_0_12px_rgba(157,92,255,0.3)]' 
          },
        ].map((item, idx) => (
          <li 
            key={idx} 
            className={`
              group relative flex items-center justify-between p-4 rounded-xl border transition-all duration-300 backdrop-blur-md hover:scale-[1.01]
              ${isDarkMode 
                ? 'bg-white/[0.03] border-white/5 hover:bg-white/[0.07] hover:border-white/10' 
                : 'bg-slate-900/[0.03] border-slate-900/5 hover:bg-slate-900/[0.06] hover:border-slate-900/10'}
            `}
          >
            {/* Left Side: Status Dot & Label */}
            <div className="flex items-center gap-4">
              <div className={`h-2.5 w-2.5 rounded-full ${item.color} ${item.glow} group-hover:scale-110 transition-transform duration-300`} />
              <span className={`text-[12px] font-bold tracking-[0.15em] uppercase ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>
                {item.label}
              </span>
            </div>

            {/* Right Side: Scientific Value & Unit Logic */}
            <div className="flex items-baseline gap-2">
              <span className={`text-lg font-mono font-bold tabular-nums tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                {item.value != null ? item.value : '—'}
              </span>
              
              {item.value != null && (
                <span className={`text-[10px] font-semibold tracking-tighter normal-case ${isDarkMode ? 'text-white/20' : 'text-slate-400'}`}>
                  {item.unit}
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>

      {/* POLLUTANT DECODER CHEAT SHEET (GenZ styled explanation box) */}
      <div className={`mt-6 rounded-2xl border p-4 backdrop-blur-md ${isDarkMode ? 'bg-white/[0.02] border-white/5' : 'bg-slate-900/[0.02] border-slate-900/5'}`}>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-sm">💡</span>
          <p className="text-[10px] font-black uppercase tracking-[0.15em] text-white">
            Cheat Sheet: What are these?
          </p>
        </div>
        
        <div className="space-y-3 text-[11px] leading-relaxed text-muted-text">
          <div>
            <p className="font-bold text-white mb-0.5">⚠️ PM2.5 & PM10 (Particulate Matter)</p>
            <p className="pl-4">
              Microscopic particles suspended in the air. PM2.5 is super fine and enters deep into your lungs. 
              <br />
              <span className="text-accent-green font-bold">⚡ Pro Tip: Lower is better. Stay below 50.</span>
            </p>
          </div>
          
          <div className="border-t border-white/5 pt-2">
            <p className="font-bold text-white mb-0.5">🚗 CO (Carbon Monoxide)</p>
            <p className="pl-4">
              Odorless, invisible toxic gas produced by vehicles. High exposure can reduce oxygen transport in your body.
              <br />
              <span className="text-accent-green font-bold">⚡ Pro Tip: Lower is better. Stay below 2.0.</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SensorReadings;