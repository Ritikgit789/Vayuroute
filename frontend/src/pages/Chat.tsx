import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../utils/supabaseClient';
import '../../src/styles/dashboard.css';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const Chat: React.FC = () => {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchHistory, setSearchHistory] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  useEffect(() => {
    const fetchUserAndHistory = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        setUser(user);

        if (user) {
          const { data, error } = await supabase
            .from('user_searches')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

          if (!error && data) {
            setSearchHistory(data);
          }
        } else {
          const localHistoryStr = localStorage.getItem('vayuroute_history');
          if (localHistoryStr) {
            try {
              const parsed = JSON.parse(localHistoryStr);
              setSearchHistory(Array.isArray(parsed) ? parsed : []);
            } catch (e) {
              console.error("Failed to parse local history:", e);
            }
          }
        }
      } catch (err) {
        console.error('Failed to load user session/history:', err);
      } finally {
        setHistoryLoading(false);
      }
    };

    fetchUserAndHistory();
  }, []);

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || inputText;
    if (!text.trim() || loading) return;

    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    if (!textToSend) setInputText('');
    setLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          chat_history: messages,
          search_history: searchHistory,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setMessages((prev) => [...prev, { role: 'assistant', content: data.response }]);
      } else {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: "Sorry, I ran into an issue giving you the response. Please try again in a few minutes, still then use our dashboard and do a happy journey!" },
        ]);
      }
    } catch (e) {
      console.error(e);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: "Network error. Please make sure uvicorn is running on port 8000." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestClick = (suggestion: string) => {
    handleSendMessage(suggestion);
  };

  const displayName = (user?.user_metadata?.full_name || localStorage.getItem('userName') || 'Guest').split(' ')[0];

  return (
    <div className="dashboard dark min-h-screen flex flex-col bg-[#030712] text-[#f8fafc] font-sans relative overflow-hidden">
      {/* Dynamic Background Ambient Glowing Orbs */}
      <div className="absolute top-10 left-10 w-[500px] h-[500px] rounded-full bg-accent-green/5 blur-[150px] pointer-events-none z-0" />
      <div className="absolute bottom-10 right-10 w-[600px] h-[600px] rounded-full bg-accent-blue/10 blur-[180px] pointer-events-none z-0" />

      {/* Header Topbar */}
      <header className="relative z-10 flex items-center justify-between border-b border-white/5 px-6 py-4 bg-[#050b1f]/40 backdrop-blur-xl sticky top-0">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/dashboard')}>
          <div className="h-8 w-8 rounded-full bg-accent-green/15 flex items-center justify-center text-sm shadow-[0_0_15px_rgba(0,240,255,0.15)] border border-accent-green/30">
            🍃
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-extrabold text-base tracking-tight text-white">Vayuroute</span>
            <span className="text-[9px] bg-accent-green-soft/10 text-accent-green-soft px-2 py-0.5 rounded-full border border-accent-green-soft/20 uppercase font-black tracking-wider">
              AI VayuBot
            </span>
          </div>
        </div>
        <button
          onClick={() => navigate('/dashboard')}
          className="px-4 py-1.5 rounded-full border border-white/10 hover:border-accent-green/30 bg-white/5 hover:bg-accent-green/5 text-xs font-bold transition-all duration-300"
        >
          ← Back to Dashboard
        </button>
      </header>

      {/* Main chat interface split layout */}
      <div className="relative z-10 flex-1 max-w-6xl w-full mx-auto grid grid-cols-1 md:grid-cols-[280px_1fr] gap-6 p-4 md:p-6 overflow-hidden h-[calc(100vh-68px)]">
        
        {/* Left column: Commute Context */}
        <aside className="rounded-[30px] border border-white/10 bg-[#050b1f]/35 p-5 flex flex-col overflow-hidden max-h-[250px] md:max-h-none shadow-[0_10px_30px_rgba(0,0,0,0.5)] backdrop-blur-2xl">
          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-accent-green mb-4 border-b border-white/5 pb-2">
            Commute Context
          </p>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1 no-scrollbar">
            {historyLoading ? (
              <p className="text-xs text-[#94a3b8]/50 italic">Syncing with database...</p>
            ) : searchHistory.length === 0 ? (
              <p className="text-xs text-[#94a3b8]/50 italic">No recent searches found. Try routing on the map first!</p>
            ) : (
              searchHistory.map((search, idx) => {
                const data = search.search_data || search;
                const rec = data.recommended || 'Route_1';
                const recRoute = data.route_analysis?.[rec];
                const dest = data.ground_truth?.end_point;
                return (
                  <div
                    key={idx}
                    onClick={() => handleSuggestClick(`Summarize the air quality and routes for search #${idx + 1}`)}
                    className="p-3.5 rounded-2xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.07] hover:border-accent-green/30 cursor-pointer transition-all duration-300 hover:scale-[1.02] shadow-sm"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[9px] font-black tracking-wider text-accent-green uppercase">Search #{idx + 1}</span>
                      {dest && (
                        <span className="text-[9px] text-[#00F0FF] font-black bg-accent-green/10 px-2 py-0.5 rounded-full border border-accent-green/10">
                          AQI {Math.round(dest.aqi)}
                        </span>
                      )}
                    </div>
                    {recRoute && (
                      <p className="text-[11px] font-extrabold text-white truncate">
                        Recommended: {recRoute.distance} • {recRoute.duration}
                      </p>
                    )}
                    <p className="text-[9px] text-muted-text mt-1 italic truncate">
                      Click to ask about this search
                    </p>
                  </div>
                );
              })
            )}
          </div>

          <div className="mt-4 border-t border-white/5 pt-4">
            <span className="text-[9px] font-black uppercase tracking-wider text-accent-blue block mb-1">
              Active Session Status
            </span>
            <div className="flex items-center gap-2 text-[10px] text-muted-text">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-green animate-pulse" />
              <span className="truncate">{user ? `${user.email}` : "Guest User (Local Cache)"}</span>
            </div>
          </div>
        </aside>

        {/* Right column: Conversational Chat Panel */}
        <main className="rounded-[30px] border border-white/10 bg-[#050b1f]/35 flex flex-col overflow-hidden h-full shadow-[0_10px_30px_rgba(0,0,0,0.5)] backdrop-blur-2xl">
          
          {/* Scrollable messages area */}
          <div className="flex-1 p-5 overflow-y-auto space-y-4 pr-2 no-scrollbar">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-10 px-4">
                <div className="h-20 w-20 rounded-full bg-[#050b1f]/80 flex items-center justify-center text-3xl shadow-[0_0_30px_rgba(0,240,255,0.2)] border border-accent-green/20 mb-4 animate-bounce" style={{ animationDuration: '4s' }}>
                  🍃
                </div>
                <h1 className="text-4xl font-black bg-gradient-to-r from-accent-green to-accent-blue bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(0,240,255,0.15)]">
                  VayuBot
                </h1>
                <p className="text-sm font-semibold text-muted-blue mt-2 tracking-wide">
                  Hey <span className="font-black italic text-accent-green">{displayName}</span>, how can I help you today?
                </p>
                <div className="max-w-md mt-6 text-[11px] text-muted-text leading-relaxed bg-[#050b1f]/60 border border-white/10 rounded-2xl p-5 shadow-inner">
                  Ask me about your searched routes, compare pollution statistics, or request safety tips. Select a search card on the left or click a quick suggestion bubble below to begin!
                </div>
              </div>
            ) : (
              messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[75%] p-4 rounded-[22px] text-xs leading-relaxed transition-all shadow-md border
                      ${msg.role === 'user'
                        ? 'bg-gradient-to-r from-accent-blue to-[#8b5cf6] border-accent-blue/30 text-white rounded-tr-none'
                        : 'bg-[#050b1f]/60 border-white/5 text-[#cbd5e1] rounded-tl-none hover:border-accent-green/20'
                      }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              ))
            )}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-[#050b1f]/60 border border-white/5 p-4 rounded-[22px] rounded-tl-none max-w-[75%] flex items-center gap-1.5 text-xs text-muted-text">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent-green animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="h-1.5 w-1.5 rounded-full bg-accent-green animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="h-1.5 w-1.5 rounded-full bg-accent-green animate-bounce" style={{ animationDelay: '300ms' }} />
                  <span className="ml-1 text-[10px] font-bold uppercase tracking-wider text-accent-green">VayuBot is typing...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Chat Quick Action Suggestions */}
          <div className="px-5 py-3 border-t border-white/5 flex gap-2.5 overflow-x-auto whitespace-nowrap bg-black/20 select-none no-scrollbar">
            {[
              "Compare the AQIs of my searches",
              "Which route is cleanest?",
              "Witty tips for PM2.5 protection",
              "What does CO pollution do to lungs?"
            ].map((sug, i) => (
              <button
                key={i}
                onClick={() => handleSuggestClick(sug)}
                className="px-4 py-2 rounded-full bg-[#050b1f]/80 border border-white/10 hover:border-accent-green/40 hover:bg-accent-green/5 text-[10px] font-extrabold text-[#9CA3C7] hover:text-accent-green transition-all duration-300 hover:-translate-y-0.5 shadow-sm"
              >
                {sug}
              </button>
            ))}
          </div>

          {/* Chat Input form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-4 border-t border-white/5 flex gap-3 bg-[#050b1f]/60"
          >
            <input
              type="text"
              placeholder="Ask VayuBot anything about your routes..."
              className="flex-1 bg-slate-950/70 border border-white/10 rounded-full px-5 py-3.5 text-xs text-white focus:outline-none focus:border-accent-green/30 focus:shadow-[0_0_20px_rgba(0,240,255,0.15)] transition-all duration-300 placeholder-[#94a3b8]/40"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />
            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              className="px-6 rounded-full bg-accent-green hover:bg-accent-green-soft text-black font-black text-xs tracking-wider transition-all duration-300 disabled:opacity-40 shadow-[0_0_15px_rgba(0,240,255,0.2)]"
            >
              Send
            </button>
          </form>
        </main>
      </div>
    </div>
  );
};

export default Chat;
