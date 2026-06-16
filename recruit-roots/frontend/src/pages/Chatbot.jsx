import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Send, Bot, User, Trash2, Sparkles } from 'lucide-react';
import { chatAPI } from '../services/api';

const SUGGESTIONS = [
  'What skills are needed for Data Engineer?',
  'How to improve my resume?',
  'How do I prepare for technical interviews?',
  'Career path for software engineer',
];

export default function Chatbot() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    chatAPI.history().then(({ data }) => setMessages(data)).catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (text) => {
    const msg = text || input;
    if (!msg.trim() || loading) return;
    setInput('');
    setMessages((m) => [...m, { role: 'user', content: msg, _temp: true }]);
    setLoading(true);
    try {
      const { data } = await chatAPI.send(msg);
      setMessages((m) => [
        ...m.filter((x) => !x._temp),
        { role: 'user', content: msg },
        { role: 'assistant', content: data.reply, source: data.source },
      ]);
    } catch {
      setMessages((m) => [
        ...m.filter((x) => !x._temp),
        { role: 'assistant', content: 'Sorry, something went wrong. Please try again.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = async () => {
    await chatAPI.clear();
    setMessages([]);
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold flex items-center gap-2">
            <Sparkles className="text-brand-gold" /> AI Career Guidance
          </h1>
          <p className="mt-1 text-brand-muted">Skill roadmaps, resources, and career suggestions</p>
        </div>
        <button type="button" onClick={clearChat} className="btn-outline text-sm py-2">
          <Trash2 size={16} /> Clear chat
        </button>
      </div>

      <div className="card-glass flex flex-1 flex-col overflow-hidden min-h-0">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="text-center py-12">
              <Bot className="mx-auto text-brand-gold mb-4" size={48} />
              <p className="text-brand-muted">Ask me anything about your career</p>
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => send(s)}
                    className="rounded-sm border border-brand-border px-3 py-2 text-xs hover:border-brand-gold hover:text-brand-gold transition"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : ''}`}
            >
              {m.role === 'assistant' && (
                <div className="shrink-0 h-8 w-8 rounded-sm bg-brand-gold/20 flex items-center justify-center">
                  <Bot size={18} className="text-brand-gold" />
                </div>
              )}
              <div
                className={`max-w-[85%] rounded-lg px-4 py-3 text-sm ${
                  m.role === 'user'
                    ? 'bg-brand-gold text-brand-dark font-medium'
                    : 'bg-white/5 border border-brand-border prose prose-invert prose-sm max-w-none'
                }`}
              >
                {m.role === 'assistant' ? (
                  <ReactMarkdown>{m.content}</ReactMarkdown>
                ) : (
                  m.content
                )}
                {m.source && (
                  <p className="mt-2 text-[10px] opacity-60">via {m.source}</p>
                )}
              </div>
              {m.role === 'user' && (
                <div className="shrink-0 h-8 w-8 rounded-sm bg-white/10 flex items-center justify-center">
                  <User size={18} />
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex gap-2 text-brand-muted text-sm">
              <span className="animate-pulse">●</span>
              <span className="animate-pulse delay-75">●</span>
              <span className="animate-pulse delay-150">●</span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="border-t border-brand-border p-4 flex gap-2"
        >
          <input
            className="input-field flex-1"
            placeholder="Ask about skills, resume, interviews..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
          />
          <button type="submit" disabled={loading} className="btn-gold px-4">
            <Send size={20} />
          </button>
        </form>
      </div>
    </div>
  );
}
