import React from 'react';
import { useNavigate } from 'react-router-dom';

interface CityData {
  name: string;
  stateName: string;
  aqi: number;
  temp: string;
  humidity: string;
  lat: number;
  lng: number;
  mapSvg: React.ReactNode;
}

const cities: CityData[] = [
  {
    name: 'Ahmedabad',
    stateName: 'Gujarat',
    aqi: 107,
    temp: '28°C',
    humidity: '76%',
    lat: 23.0225,
    lng: 72.5714,
    mapSvg: (
      <div className="relative w-16 h-16 flex items-center justify-center">
        <svg className="w-full h-full opacity-60 stroke-current text-[#ffe600]" viewBox="0 0 120 100" fill="none">
          <path d="M20 20 L40 15 L60 25 L85 30 L95 45 L78 65 L60 55 L45 68 L25 58 L15 35 Z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="68" cy="38" r="4" fill="#ffe600" className="animate-ping" />
          <circle cx="68" cy="38" r="3" fill="#ffe600" />
        </svg>
        <span className="absolute bottom-0 left-0 text-[7px] text-[#ffe600] font-black uppercase tracking-wider">GJ Map</span>
      </div>
    )
  },
  {
    name: 'Bangalore',
    stateName: 'Karnataka',
    aqi: 71,
    temp: '25°C',
    humidity: '63%',
    lat: 12.9716,
    lng: 77.5946,
    mapSvg: (
      <div className="relative w-16 h-16 flex items-center justify-center">
        <svg className="w-full h-full opacity-60 stroke-current text-[#7ed957]" viewBox="0 0 100 120" fill="none">
          <path d="M35 15 L50 22 L55 35 L48 55 L58 75 L62 95 L50 110 L32 105 L22 85 L28 65 L22 45 L28 30 Z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="52" cy="98" r="4" fill="#7ed957" className="animate-ping" />
          <circle cx="52" cy="98" r="3" fill="#7ed957" />
        </svg>
        <span className="absolute bottom-0 left-0 text-[7px] text-[#7ed957] font-black uppercase tracking-wider">KA Map</span>
      </div>
    )
  },
  {
    name: 'Chennai',
    stateName: 'Tamil Nadu',
    aqi: 83,
    temp: '30°C',
    humidity: '67%',
    lat: 13.0827,
    lng: 80.2707,
    mapSvg: (
      <div className="relative w-16 h-16 flex items-center justify-center">
        <svg className="w-full h-full opacity-60 stroke-current text-[#ffe600]" viewBox="0 0 100 120" fill="none">
          <path d="M35 20 L58 25 L62 45 L50 75 L45 95 L40 105 L28 95 L22 75 L30 55 L28 35 Z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="58" cy="30" r="4" fill="#ffe600" className="animate-ping" />
          <circle cx="58" cy="30" r="3" fill="#ffe600" />
        </svg>
        <span className="absolute bottom-0 left-0 text-[7px] text-[#ffe600] font-black uppercase tracking-wider">TN Map</span>
      </div>
    )
  },
  {
    name: 'Hyderabad',
    stateName: 'Telangana',
    aqi: 72,
    temp: '26°C',
    humidity: '67%',
    lat: 17.3850,
    lng: 78.4867,
    mapSvg: (
      <div className="relative w-16 h-16 flex items-center justify-center">
        <svg className="w-full h-full opacity-60 stroke-current text-[#7ed957]" viewBox="0 0 110 110" fill="none">
          <path d="M30 25 L60 20 L85 35 L80 65 L65 85 L45 85 L25 65 L20 45 Z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="52" cy="55" r="4" fill="#7ed957" className="animate-ping" />
          <circle cx="52" cy="55" r="3" fill="#7ed957" />
        </svg>
        <span className="absolute bottom-0 left-0 text-[7px] text-[#7ed957] font-black uppercase tracking-wider">TS Map</span>
      </div>
    )
  },
  {
    name: 'Kolkata',
    stateName: 'West Bengal',
    aqi: 80,
    temp: '28°C',
    humidity: '85%',
    lat: 22.5726,
    lng: 88.3639,
    mapSvg: (
      <div className="relative w-16 h-16 flex items-center justify-center">
        <svg className="w-full h-full opacity-60 stroke-current text-[#7ed957]" viewBox="0 0 100 120" fill="none">
          <path d="M45 10 L50 25 L40 40 L45 55 L35 70 L30 85 L42 105 L55 100 L58 85 L52 75 L62 65 L50 50 L52 35 L58 20 Z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="48" cy="95" r="4" fill="#7ed957" className="animate-ping" />
          <circle cx="48" cy="95" r="3" fill="#7ed957" />
        </svg>
        <span className="absolute bottom-0 left-0 text-[7px] text-[#7ed957] font-black uppercase tracking-wider">WB Map</span>
      </div>
    )
  },
  {
    name: 'Mumbai',
    stateName: 'Maharashtra',
    aqi: 82,
    temp: '28°C',
    humidity: '79%',
    lat: 19.0760,
    lng: 72.8777,
    mapSvg: (
      <div className="relative w-16 h-16 flex items-center justify-center">
        <svg className="w-full h-full opacity-60 stroke-current text-[#ffe600]" viewBox="0 0 120 100" fill="none">
          <path d="M15 45 L35 25 L65 20 L95 30 L105 45 L95 65 L75 75 L55 70 L25 80 L18 65 Z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="19" cy="52" r="4" fill="#ffe600" className="animate-ping" />
          <circle cx="19" cy="52" r="3" fill="#ffe600" />
        </svg>
        <span className="absolute bottom-0 left-0 text-[7px] text-[#ffe600] font-black uppercase tracking-wider">MH Map</span>
      </div>
    )
  },
  {
    name: 'New Delhi',
    stateName: 'Delhi',
    aqi: 160,
    temp: '35°C',
    humidity: '47%',
    lat: 28.6139,
    lng: 77.2090,
    mapSvg: (
      <div className="relative w-16 h-16 flex items-center justify-center">
        <svg className="w-full h-full opacity-60 stroke-current text-[#ff4a4a]" viewBox="0 0 100 100" fill="none">
          <path d="M25 25 L45 15 L75 30 L75 60 L60 85 L35 85 L20 60 Z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="50" cy="50" r="4" fill="#ff4a4a" className="animate-ping" />
          <circle cx="50" cy="50" r="3" fill="#ff4a4a" />
        </svg>
        <span className="absolute bottom-0 left-0 text-[7px] text-[#ff4a4a] font-black uppercase tracking-wider">DL Map</span>
      </div>
    )
  },
  {
    name: 'Pune',
    stateName: 'Maharashtra',
    aqi: 61,
    temp: '23°C',
    humidity: '86%',
    lat: 18.5204,
    lng: 73.8567,
    mapSvg: (
      <div className="relative w-16 h-16 flex items-center justify-center">
        <svg className="w-full h-full opacity-60 stroke-current text-[#7ed957]" viewBox="0 0 120 100" fill="none">
          <path d="M15 45 L35 25 L65 20 L95 30 L105 45 L95 65 L75 75 L55 70 L25 80 L18 65 Z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="28" cy="58" r="4" fill="#7ed957" className="animate-ping" />
          <circle cx="28" cy="58" r="3" fill="#7ed957" />
        </svg>
        <span className="absolute bottom-0 left-0 text-[7px] text-[#7ed957] font-black uppercase tracking-wider">MH Map</span>
      </div>
    )
  }
];

const getAqiColor = (aqi: number) => {
  if (aqi <= 50) return 'text-[#00F0FF]';
  if (aqi <= 100) return 'text-[#7ed957]';
  if (aqi <= 200) return 'text-[#ffe600]';
  return 'text-[#ff4a4a]';
};

const MetroCitiesAqi: React.FC = () => {
  const navigate = useNavigate();

  const handleCityClick = (city: CityData) => {
    localStorage.setItem(
      'preselected_destination',
      JSON.stringify({
        lat: city.lat,
        lng: city.lng,
        name: `${city.name}, India`
      })
    );
    navigate('/dashboard');
  };

  return (
    <section className="mx-auto mb-24 max-w-6xl px-4 mt-12">
      <div className="mb-10 text-left">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00F0FF]/10 border border-[#00F0FF]/25 px-3.5 py-1 text-[11px] font-black uppercase tracking-[0.2em] text-[#00F0FF] mb-3">
          🍃 Live AQI Monitor
        </span>
        <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-white">
          India's Metro Cities
        </h2>
        <p className="mt-2 text-xs font-semibold text-muted-text uppercase tracking-wider">
          Real-time Air Quality Indexes with State Map Indicators
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {cities.map((city) => (
          <div
            key={city.name}
            onClick={() => handleCityClick(city)}
            className="group relative rounded-[22px] border border-white/5 bg-[#081027]/40 p-5 shadow-lg backdrop-blur-md cursor-pointer transition-all duration-300 hover:scale-[1.03] hover:border-[#00A3FF]/30 hover:shadow-[0_10px_30px_rgba(0,163,255,0.08)] flex items-center justify-between"
          >
            {/* Custom State Map with Marker */}
            <div className="transition-transform duration-300 group-hover:scale-105">
              {city.mapSvg}
            </div>

            {/* City details */}
            <div className="text-right space-y-1">
              <div className="flex items-center justify-end gap-1.5">
                <h3 className="font-extrabold text-white text-sm group-hover:text-[#00F0FF] transition-colors">{city.name}</h3>
                <span className="text-[9px] opacity-0 group-hover:opacity-100 text-[#00F0FF] transition-all">➔</span>
              </div>
              <p className="text-[9px] text-muted-text font-black uppercase tracking-wider">{city.stateName}</p>
              
              <div className="text-2xl font-black tracking-tight mt-1">
                <span className={getAqiColor(city.aqi)}>{city.aqi}</span>
              </div>

              <div className="flex items-center justify-end gap-3 text-[10px] text-muted-text font-bold mt-1">
                <span>Temp <strong className="text-white/80">{city.temp}</strong></span>
                <span className="text-white/10">|</span>
                <span>Hum <strong className="text-white/80">{city.humidity}</strong></span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default MetroCitiesAqi;
