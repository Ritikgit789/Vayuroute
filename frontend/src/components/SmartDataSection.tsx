import React from 'react';

const SmartDataSection: React.FC = () => {
  return (
    <section id="Features" className="mx-auto mb-20 max-w-6xl scroll-mt-24 px-4">
      {/* Background abstract element to add depth */}
      <div className="relative grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        {/* Left column: Text Content (moved to the left, styled differently) */}
        <div className="space-y-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-green/10 border border-accent-green/20 px-3.5 py-1 text-[11px] font-black uppercase tracking-[0.2em] text-accent-green">
            ⚡ Premium Engine Insights
          </span>
          
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl text-transparent bg-clip-text bg-gradient-to-r from-white via-white to-muted-blue">
            See the impact of every commute.
          </h2>
          
          <p className="text-sm leading-relaxed text-muted-text">
            Don&apos;t just see the AQI. Our models predict how pollution will move and shift
            throughout the day so you can consistently make healthier choices, not just lucky ones.
          </p>

          <div className="mt-8 space-y-4">
            {/* GenZ Style Floating Glass Pills for Features */}
            {[
              {
                emoji: "📊",
                title: "12-Hour AQI Prediction",
                desc: "Understand how air quality will change during the day for the routes you take most.",
                color: "from-accent-green/20 to-transparent",
                borderColor: "border-accent-green/30"
              },
              {
                emoji: "🛡️",
                title: "Personal Exposure Tracking",
                desc: "See how route choices affect your monthly exposure with clean, human-friendly reports.",
                color: "from-accent-blue/20 to-transparent",
                borderColor: "border-accent-blue/30"
              },
              {
                emoji: "🔥",
                title: "Smart Alerts",
                desc: "Get notified when air quality on your usual routes changes unexpectedly so you can adapt in seconds.",
                color: "from-purple-500/20 to-transparent",
                borderColor: "border-purple-500/30"
              }
            ].map((f, i) => (
              <div 
                key={i} 
                className={`flex gap-4 p-4 rounded-2xl border ${f.borderColor} bg-gradient-to-r ${f.color} backdrop-blur-md transition-all duration-300 hover:scale-[1.02]`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950/80 text-xl border border-white/10 shadow-md">
                  {f.emoji}
                </span>
                <div>
                  <p className="font-extrabold text-white text-sm">{f.title}</p>
                  <p className="mt-1 text-[11px] text-muted-text/90 leading-relaxed">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right column: Holographic Dashboard Widget (totally redesigned from progress bar to circular chart) */}
        <div className="relative flex items-center justify-center lg:justify-end">
          {/* Neon background aura */}
          <div className="absolute -inset-1 rounded-[40px] bg-gradient-to-r from-accent-green to-accent-blue opacity-20 blur-2xl" />
          
          <div className="relative w-full max-w-md rounded-[35px] border border-white/10 bg-slate-950/85 p-6 shadow-2xl backdrop-blur-xl">
            {/* Header info */}
            <div className="mb-6 flex items-center justify-between border-b border-white/5 pb-4">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-accent-green">
                Air Quality Avoided
              </span>
              <span className="rounded-full bg-accent-green/10 border border-accent-green-soft/20 px-2 py-0.5 text-[9px] font-bold text-accent-green-soft">
                Active Stats
              </span>
            </div>

            {/* Asymmetrical Stats Display with Circular Ring */}
            <div className="grid gap-6 sm:grid-cols-[1fr_auto] items-center">
              <div className="space-y-3">
                <div>
                  <span className="text-5xl font-black tracking-tighter text-white drop-shadow-[0_2px_8px_rgba(255,255,255,0.15)]">
                    2.4kg
                  </span>
                  <p className="mt-1 text-xs font-semibold text-muted-blue">
                    Reduced inhalation of pollutants
                  </p>
                </div>
                
                {/* Monospace Quotes Terminal Log */}
                <div className="rounded-xl border border-accent-green-soft/20 bg-accent-green-soft/5 p-3 text-[11px] font-mono text-accent-green leading-normal">
                  &gt; "By choosing cleaner routes, you avoided significant pollution this month."
                </div>
              </div>

              {/* Holographic Circular Progress Ring */}
              <div className="flex flex-col items-center justify-center p-2">
                <div className="relative h-28 w-28">
                  <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36">
                    {/* Background track */}
                    <path
                      className="text-slate-800"
                      strokeWidth="3.5"
                      stroke="currentColor"
                      fill="transparent"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    {/* Glowing progress ring */}
                    <path
                      className="text-accent-green"
                      strokeDasharray="85, 100"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="transparent"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      style={{
                        filter: 'drop-shadow(0 0 4px rgba(0, 240, 255, 0.8))'
                      }}
                    />
                  </svg>
                  {/* Text inside the ring */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-black text-white">85%</span>
                    <span className="text-[9px] font-bold text-muted-blue tracking-tighter uppercase">Goal</span>
                  </div>
                </div>
                <span className="mt-2 text-[10px] font-bold uppercase text-accent-green-soft tracking-wider">
                  Weekly Progress
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SmartDataSection;
