import React from 'react';

const AqiCard: React.FC = () => {
  return (
    <div className="relative w-full max-w-sm rounded-[30px] border border-white/10 bg-slate-950/70 p-6 shadow-[0_0_50px_-12px_rgba(0,240,255,0.3)] backdrop-blur-xl transition-all duration-300 hover:border-accent-green/30 hover:shadow-[0_0_60px_-10px_rgba(0,240,255,0.5)]">
      {/* Top ambient glow inside the card */}
      <div className="absolute -top-10 -left-10 h-32 w-32 rounded-full bg-accent-green/10 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-10 -right-10 h-32 w-32 rounded-full bg-accent-blue/15 blur-3xl pointer-events-none" />

      <div className="relative z-10 mb-6 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-muted-blue">
            Current Route AQI
          </p>
          <div className="mt-2 flex items-center gap-3">
            <span className="text-6xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-accent-green via-accent-green-soft to-accent-blue drop-shadow-[0_4px_12px_rgba(0,240,255,0.2)]">
              78
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-green-soft/30 bg-accent-green-soft/10 px-3 py-1 text-[11px] font-semibold text-accent-green">
              <span className="h-2 w-2 rounded-full bg-accent-green animate-pulse" />
              Moderate
            </span>
          </div>
        </div>
        
        <div className="relative overflow-hidden rounded-2xl border border-white/5 bg-white/5 p-3 backdrop-blur-md">
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-bold uppercase tracking-wider text-muted-blue">Saved</span>
            <span className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-accent-green to-white">
              32%
            </span>
          </div>
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-accent-green/5 to-transparent" />
        </div>
      </div>

      <div className="relative z-10 mb-5 flex items-center justify-between text-xs">
        <span className="font-medium text-muted-text">Cleaner than 68% of nearby routes</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-blue/10 border border-accent-blue/20 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-accent-blue">
          Live
          <span className="h-1.5 w-1.5 rounded-full bg-accent-blue animate-ping" />
        </span>
      </div>

      <div className="relative z-10 mt-4 overflow-hidden rounded-2xl border border-white/5 bg-slate-900/50 p-4">
        <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted-blue">
          <span>Next 12 hours</span>
          <span className="text-accent-green">Exposure vs Typical</span>
        </div>
        <div className="relative mt-2 h-16 overflow-hidden rounded-xl bg-slate-950/80 border border-white/5">
          {/* Futuristic moving wave orbs */}
          <div className="absolute left-6 bottom-3 h-8 w-8 rounded-full bg-accent-green/30 blur-[6px] animate-pulse" />
          <div className="absolute right-12 top-2 h-6 w-6 rounded-full bg-accent-blue/25 blur-[8px] animate-pulse" />
          
          <div className="absolute inset-0 flex items-end justify-between px-4 pb-2.5">
            {Array.from({ length: 7 }).map((_, idx) => {
              const heights = [45, 65, 80, 50, 75, 90, 60];
              return (
                <div
                  key={idx}
                  className="w-2.5 rounded-full transition-all duration-500 hover:bg-accent-green"
                  style={{ 
                    height: `${heights[idx]}%`,
                    background: idx === 2 || idx === 5 
                      ? 'linear-gradient(to top, #9D5CFF, #00F0FF)' 
                      : 'linear-gradient(to top, rgba(0,240,255,0.2), #00F0FF)'
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>

      <div className="relative z-10 mt-5 flex items-center justify-between text-xs">
        <span className="text-muted-text">
          <span className="font-extrabold text-white">2.4kg</span> avoided this month
        </span>
        <button
          type="button"
          className="text-xs font-bold text-accent-green hover:text-accent-blue transition-colors duration-200 underline decoration-accent-green/30 underline-offset-4"
        >
          View history
        </button>
      </div>
    </div>
  );
};

export default AqiCard;
