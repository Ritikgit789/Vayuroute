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

  const displayName = (user?.user_metadata?.full_name || localStorage.getItem('userName') || 'Ranjan').split(' ')[0];

  return (
    <div className="h-screen w-screen bg-[#06080f] text-[#f3f4f6] font-sans flex overflow-hidden">
      
      {/* 1. Sidebar (Axora style) */}
      <aside className="w-[280px] bg-[#02040a]/80 border-r border-white/5 flex flex-col justify-between p-5 z-20 shrink-0 hidden md:flex">
        <div className="space-y-6">
          
          {/* Header Logo */}
          <div className="flex items-center gap-3.5 cursor-pointer" onClick={() => navigate('/dashboard')}>
            <span className="text-xl">🍃</span>
            <span className="font-black text-lg tracking-tight text-white font-tech">Vayuroute</span>
          </div>

          {/* Search Chats Input */}
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs opacity-40">🔍</span>
            <input
              type="text"
              placeholder="Search chats"
              className="w-full bg-[#0d111d] border border-white/5 rounded-xl py-2 pl-9 pr-8 text-xs text-white placeholder-white/30 focus:outline-none focus:border-accent-green/30"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] font-black opacity-30 border border-white/20 px-1 rounded">⌘K</span>
          </div>

          {/* Core Navigation Links */}
          <nav className="space-y-1">
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-all duration-300 bg-white/[0.04] text-white border border-white/5 font-tech">
              <span className="text-sm opacity-80">💬</span>
              <span>CHAT</span>
            </div>
          </nav>

          {/* History Lists */}
          <div className="space-y-4 pt-4 border-t border-white/5">
            <div>
              <p className="text-[10px] font-black text-muted-text/40 uppercase tracking-wider mb-2 font-tech">Recent Travels</p>
              <div className="max-h-56 overflow-y-auto space-y-1.5 no-scrollbar">
                {searchHistory.slice(0, 4).map((search, idx) => {
                  const data = search.search_data || search;
                  const end = data.ground_truth?.end_point;
                  const destName = end?.name || `Search #${idx + 1}`;
                  return (
                    <div
                      key={idx}
                      onClick={() => handleSuggestClick(`Summarize the air quality and routes for search #${idx + 1}`)}
                      className="px-3.5 py-2.5 rounded-xl hover:bg-white/[0.03] text-[11px] text-[#cbd5e1] truncate cursor-pointer transition-all duration-300"
                    >
                      {destName}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

        </div>

        {/* User profile section bottom left */}
        <div className="flex items-center justify-between pt-4 border-t border-white/5">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-accent-green to-accent-blue flex items-center justify-center font-black text-black text-sm uppercase">
              {displayName.slice(0, 2)}
            </div>
            <div>
              <p className="text-xs font-extrabold text-white">{displayName}</p>
              <p className="text-[9px] text-muted-text font-semibold uppercase">Free Plan</p>
            </div>
          </div>
          <span className="text-[10px] opacity-40 cursor-pointer">⏷</span>
        </div>
      </aside>

      {/* 2. Chat Pane (Right, main container) */}
      <main className="flex-1 flex flex-col justify-between overflow-hidden relative">
        
        {/* Dynamic Glowing background orbs */}
        <div className="absolute top-10 left-[20%] w-[500px] h-[500px] rounded-full bg-accent-green/5 blur-[160px] pointer-events-none z-0" />
        <div className="absolute bottom-10 right-10 w-[600px] h-[600px] rounded-full bg-accent-blue/10 blur-[180px] pointer-events-none z-0" />

        {/* Top Header navbar */}
        <header className="relative z-10 flex items-center justify-between px-6 py-4 bg-[#06080f]/40 backdrop-blur-xl border-b border-white/5 shrink-0">
          <div className="flex items-center gap-2" />
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/dashboard')}
              className="px-4 py-1.5 rounded-full border border-white/10 hover:border-accent-green/30 bg-white/5 hover:bg-accent-green/5 text-xs font-bold transition-all duration-300"
            >
              ← Back to Map
            </button>
            <button className="h-8 w-8 rounded-xl bg-white/[0.04] border border-white/5 flex items-center justify-center text-sm">···</button>
          </div>
        </header>

        {/* Messaging area */}
        <div className="flex-1 overflow-y-auto p-6 md:p-10 z-10 no-scrollbar">
          {messages.length === 0 ? (
            
            /* Claude/Axora central setup */
            <div className="h-full max-w-2xl mx-auto flex flex-col justify-center items-center py-6">
              
              {/* Spherical Glowing 3D Orb */}
              <div className="relative h-24 w-24 mb-8">
                <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#00F0FF] via-[#9D5CFF] to-[#FF8A00] opacity-70 blur-md animate-pulse" />
                <div 
                  className="absolute inset-1.5 rounded-full bg-[#06080f] flex items-center justify-center overflow-hidden border border-white/10 shadow-[inner_0_0_15px_rgba(255,255,255,0.1)]"
                  style={{
                    backgroundImage: 'radial-gradient(circle at 30% 35%, rgba(255,255,255,0.15) 0%, transparent 60%), radial-gradient(circle at 75% 75%, rgba(0,240,255,0.1) 0%, transparent 50%)'
                  }}
                >
                  <div className="h-full w-full bg-gradient-to-br from-cyan-400/20 via-purple-500/20 to-orange-500/20 mix-blend-screen animate-spin" style={{ animationDuration: '10s' }} />
                </div>
              </div>

              {/* Greeting text */}
              <h1 className="text-3xl md:text-4xl font-medium tracking-tight text-center text-white/95 leading-snug font-crazy">
                Hey, <i>{displayName}</i>.
                <br />
                <span className="opacity-80 text-xl md:text-2xl mt-2 block font-crazy">Can I help you with anything?</span>
              </h1>

              {/* Central Input Box */}
              <div className="w-full max-w-xl mt-10 rounded-2xl border border-white/10 bg-[#0d111d]/90 p-3 shadow-2xl backdrop-blur-xl">
                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Message VayuBot..."
                  rows={3}
                  className="w-full bg-transparent resize-none focus:outline-none text-sm text-white placeholder-white/30 p-2 font-tech"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                />
                
                <div className="flex items-center justify-between border-t border-white/5 pt-3 mt-2 px-1">
                  <div className="flex items-center gap-2">
                    <button className="h-7 w-7 rounded-lg hover:bg-white/5 flex items-center justify-center opacity-60 hover:opacity-100 transition-opacity">📎</button>
                    <button 
                      onClick={() => handleSuggestClick("Which route is cleanest?")}
                      className="px-3 py-1 bg-white/[0.04] hover:bg-white/[0.08] border border-white/5 rounded-lg text-[10px] font-bold text-white transition-all flex items-center gap-1.5"
                    >
                      🧭 Search the web
                    </button>
                    <button 
                      onClick={() => handleSuggestClick("Witty tips for PM2.5 protection")}
                      className="px-3 py-1 bg-white/[0.04] hover:bg-white/[0.08] border border-white/5 rounded-lg text-[10px] font-bold text-white transition-all flex items-center gap-1.5"
                    >
                      🛡️ Clean Tips
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="h-7 w-7 rounded-lg hover:bg-white/5 flex items-center justify-center opacity-60 hover:opacity-100 transition-opacity">🎤</button>
                    <button className="h-7 w-7 rounded-lg hover:bg-white/5 flex items-center justify-center opacity-60 hover:opacity-100 transition-opacity">🔊</button>
                    <button
                      onClick={() => handleSendMessage()}
                      disabled={loading || !inputText.trim()}
                      className="h-7 px-4 rounded-lg bg-accent-green hover:bg-accent-green-soft text-black font-extrabold text-[10px] transition-all disabled:opacity-40"
                    >
                      Send ➔
                    </button>
                  </div>
                </div>
              </div>

              {/* Starter Grid Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-xl mt-8">
                {[
                  { title: 'Cleanest Route', desc: 'Find the optimal path with lowest air pollution exposure.', action: 'Which route is cleanest?' },
                  { title: 'AQI Forecast', desc: 'Get 12-hour predictive indicators for your travels.', action: 'Compare the AQIs of my searches' },
                  { title: 'Vayu Advice', desc: 'Retrieve custom medical precautions for daily commutes.', action: 'Witty tips for PM2.5 protection' }
                ].map((card, idx) => (
                  <div
                    key={idx}
                    onClick={() => handleSuggestClick(card.action)}
                    className="p-4 rounded-xl border border-white/5 bg-white/[0.01] hover:bg-white/[0.04] hover:border-white/10 cursor-pointer transition-all duration-300 text-left"
                  >
                    <h3 className="font-extrabold text-white text-xs mb-1 font-tech">{card.title}</h3>
                    <p className="text-[10px] text-muted-text leading-relaxed">{card.desc}</p>
                  </div>
                ))}
              </div>

            </div>
          ) : (
            
            /* Message Logs layout */
            <div className="max-w-2xl mx-auto space-y-6">
              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] p-4 rounded-2xl text-sm md:text-base leading-relaxed border shadow-md font-mono-tech
                      ${msg.role === 'user'
                        ? 'bg-[#0d111d] border-white/5 text-white rounded-tr-none'
                        : 'bg-white/[0.01] border-white/5 text-white/95 rounded-tl-none'
                      }`}
                  >
                    <div className="flex items-center gap-2 mb-1.5 opacity-40 text-[10px] font-black uppercase">
                      <span>{msg.role === 'user' ? displayName : 'VayuBot'}</span>
                    </div>
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-white/[0.01] border border-white/5 p-4 rounded-2xl rounded-tl-none max-w-[85%] flex items-center gap-1.5 text-xs text-muted-text">
                    <span className="h-1.5 w-1.5 rounded-full bg-accent-green animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="h-1.5 w-1.5 rounded-full bg-accent-green animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="h-1.5 w-1.5 rounded-full bg-accent-green animate-bounce" style={{ animationDelay: '300ms' }} />
                    <span className="ml-1 text-[10px] font-black uppercase text-accent-green">VayuBot is thinking...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Bottom Input form (Fixed when chat has content) */}
        {messages.length > 0 && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-4 border-t border-white/5 bg-[#06080f]/80 relative z-10 flex gap-3 max-w-2xl w-full mx-auto"
          >
            <input
              type="text"
              placeholder="Ask VayuBot anything..."
              className="flex-1 bg-[#0d111d] border border-white/5 rounded-xl px-5 py-3 text-sm text-white focus:outline-none focus:border-accent-green/30 font-mono-tech"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />
            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              className="px-6 rounded-xl bg-accent-green hover:bg-accent-green-soft text-black font-extrabold text-sm tracking-wider transition-all disabled:opacity-40"
            >
              Send
            </button>
          </form>
        )}

      </main>
    </div>
  );
};

export default Chat;
