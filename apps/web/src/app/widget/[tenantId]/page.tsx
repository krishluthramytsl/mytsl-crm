'use client';

import { useState, useRef, useEffect } from 'react';
import { useParams } from 'next/navigation';

interface Message {
  role: 'user' | 'bot';
  content: string;
}

const API_URL = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:4000';

export default function WidgetPage() {
  const { tenantId } = useParams<{ tenantId: string }>();
  const [messages, setMessages] = useState<Message[]>([
    { role: 'bot', content: "Hi there! 👋 I'm here to help. What brings you by today?" },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [visitorData, setVisitorData] = useState<Record<string, string>>({});
  const [leadCreated, setLeadCreated] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  async function handleSend() {
    const msg = input.trim();
    if (!msg || loading) return;

    setMessages((p) => [...p, { role: 'user', content: msg }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/widget/${tenantId}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: msg,
          history: messages.map((m) => ({ role: m.role === 'user' ? 'Visitor' : 'Bot', content: m.content })),
          visitorData,
        }),
      });
      const data = await res.json();
      setMessages((p) => [...p, { role: 'bot', content: data.reply }]);
      if (data.visitorData) setVisitorData(data.visitorData);
      if (data.leadCreated) setLeadCreated(true);
    } catch {
      setMessages((p) => [...p, { role: 'bot', content: "I'm having a moment — please try again!" }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-screen bg-white font-sans">
      {/* Header */}
      <div style={{ background: '#6366f1' }} className="px-4 py-3 flex items-center gap-3">
        <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center text-white font-bold text-sm">AI</div>
        <div>
          <p className="text-white font-semibold text-sm">Sales Assistant</p>
          <p className="text-white/70 text-xs">Typically replies instantly</p>
        </div>
        <div className="ml-auto flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-green-400"></span>
          <span className="text-white/70 text-xs">Online</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'bot' && (
              <div className="h-7 w-7 rounded-full mr-2 flex-shrink-0 mt-1" style={{ background: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span className="text-white text-xs font-bold">AI</span>
              </div>
            )}
            <div
              className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'text-white rounded-br-sm'
                  : 'bg-white text-gray-800 rounded-bl-sm shadow-sm border border-gray-100'
              }`}
              style={msg.role === 'user' ? { background: '#6366f1' } : {}}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="h-7 w-7 rounded-full mr-2" style={{ background: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span className="text-white text-xs font-bold">AI</span>
            </div>
            <div className="bg-white rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm border border-gray-100">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="h-1.5 w-1.5 rounded-full bg-gray-400" style={{ animation: `bounce 1s infinite ${i * 0.2}s` }} />
                ))}
              </div>
            </div>
          </div>
        )}

        {leadCreated && (
          <div className="rounded-xl bg-green-50 border border-green-200 px-3 py-2 text-xs text-green-700 text-center">
            ✅ Thanks! Our team will be in touch soon.
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-gray-200 bg-white">
        <div className="flex items-center gap-2 rounded-full border border-gray-300 bg-gray-50 px-3 py-1.5 focus-within:border-indigo-400 focus-within:bg-white transition-colors">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleSend(); }}
            placeholder="Type a message..."
            className="flex-1 bg-transparent text-sm outline-none text-gray-800 placeholder:text-gray-400"
            disabled={loading}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="h-7 w-7 rounded-full flex items-center justify-center disabled:opacity-40 transition-opacity"
            style={{ background: '#6366f1' }}
          >
            <svg className="h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
        <p className="text-center text-[10px] text-gray-400 mt-2">Powered by My-TSL CRM</p>
      </div>

      <style>{`
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-4px); }
        }
      `}</style>
    </div>
  );
}
