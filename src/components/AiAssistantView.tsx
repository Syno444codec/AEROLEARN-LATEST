import React, { useState } from 'react';
import {
  Send,
  Sparkles,
  BookOpen,
  Calculator,
  HelpCircle,
  ShieldAlert,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { Chapter } from '../types/aerolearn';
import { getCurrentIdToken } from '../lib/firebase';
import {
  isPreviewCookieVerificationError,
  parseApiJsonResponse,
} from '../lib/apiResponse';
import { useFeedback } from '../lib/feedbackSystem';

interface AiAssistantViewProps {
  chapters: Chapter[];
  isDemoMode?: boolean;
  onGetAuthToken?: () => Promise<string | null>;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  level?: string;
}

export const AiAssistantView: React.FC<AiAssistantViewProps> = ({
  chapters,
  isDemoMode = false,
  onGetAuthToken = getCurrentIdToken,
}) => {
  const { playSound } = useFeedback();
  const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [mode, setMode] = useState<'explain' | 'formula' | 'revision_questions' | 'summarize'>(
    'explain'
  );
  const [contextChapterId, setContextChapterId] = useState<string>('');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsCookieVerification, setNeedsCookieVerification] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Welcome to the AEROLEARN AI Study Assistant. Ask me about jet propulsion, compressor stall, Brayton cycle formulas, aircraft electrical buses, or select a chapter below to summarize or generate revision questions.',
    },
  ]);

  const sendPrompt = async (promptText: string) => {
    if (!promptText.trim() || loading) return;

    if (isDemoMode) {
      setError('AI Study Assistant requires a signed-in Google account. Demo Mode cannot call protected AI APIs.');
      return;
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: promptText.trim(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setError(null);
    setNeedsCookieVerification(false);

    const selectedChapter = chapters.find((c) => c.id === contextChapterId);
    const contextText = selectedChapter
      ? `${selectedChapter.number} - ${selectedChapter.title}\nSummary: ${selectedChapter.summary}\nSubchapters:\n${selectedChapter.subchapters
          .map((s) => `${s.title}: ${s.explanation} ${s.formula ? `Formula: ${s.formula}` : ''}`)
          .join('\n')}`
      : '';

    try {
      const token = await onGetAuthToken();
      if (!token) {
        throw new Error('Authentication session expired. Please sign in again with Google.');
      }

      const res = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          question: promptText.trim(),
          level,
          mode,
          contextText,
        }),
      });
      const data = await parseApiJsonResponse<{ answer?: string }>(
        res,
        'Failed to get AI response.'
      );
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          text: data.answer || 'No response generated.',
          level,
        },
      ]);
    } catch (err) {
      setNeedsCookieVerification(isPreviewCookieVerificationError(err));
      setError(err instanceof Error ? err.message : 'Unable to connect to AI Study Assistant.');
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    { label: 'Explain Compressor Surge vs Stall', prompt: 'Explain the aerodynamic difference between compressor stall and compressor surge, and how VSVs prevent them.' },
    { label: 'Walk Through Thrust Formula', prompt: 'Explain the net jet thrust equation F = m_dot * (Vj - V0) step by step with a numerical example.' },
    { label: 'Generate 3 Revision Questions', prompt: 'Generate 3 AME-level revision questions with answers on High-Pressure Turbine cooling.' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-900 tracking-tight">
            AI Aircraft Engineering Study Assistant
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Step-by-step explanations, formula breakdowns, chapter summaries, and custom revision practice.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/80 rounded-xl w-fit">
          {(['Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => {
                playSound('click');
                setLevel(lvl);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                level === lvl ? 'bg-[#071529] text-cyan-200 shadow-sm' : 'text-slate-600'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'explain', label: 'Explain Concept', icon: <Sparkles className="w-3.5 h-3.5" /> },
            { id: 'formula', label: 'Formula Guide', icon: <Calculator className="w-3.5 h-3.5" /> },
            { id: 'revision_questions', label: 'Revision Quiz', icon: <HelpCircle className="w-3.5 h-3.5" /> },
            { id: 'summarize', label: 'Summarize Note', icon: <BookOpen className="w-3.5 h-3.5" /> },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                playSound('click');
                setMode(m.id as typeof mode);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border cursor-pointer transition-colors ${
                mode === m.id
                  ? 'bg-[#071529] text-cyan-200 border-cyan-500/40'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-cyan-300'
              }`}
            >
              {m.icon}
              {m.label}
            </button>
          ))}
        </div>

        <select
          value={contextChapterId}
          onChange={(e) => setContextChapterId(e.target.value)}
          className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 text-slate-700 max-w-xs"
        >
          <option value="">General Aviation Engineering Context</option>
          {chapters.map((ch) => (
            <option key={ch.id} value={ch.id}>
              Attach {ch.number}: {ch.title}
            </option>
          ))}
        </select>
      </div>

      {/* Chat Viewport */}
      <div className="bg-white border border-slate-200 rounded-2xl flex flex-col h-[520px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-2xl rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-[#0B192C] text-white'
                    : 'bg-slate-50 border border-slate-200 text-slate-800'
                }`}
              >
                {msg.level && (
                  <div className="text-[11px] font-medium text-sky-700 mb-1">
                    {msg.level} Explanation
                  </div>
                )}
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="text-xs text-slate-500 px-2">Generating technical explanation...</div>
          )}
        </div>

        {/* Quick Prompts + Input */}
        <div className="border-t border-slate-200 p-4 space-y-3 bg-slate-50/70 rounded-b-2xl">
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((qp) => (
              <button
                key={qp.label}
                type="button"
                onClick={() => sendPrompt(qp.prompt)}
                className="px-2.5 py-1 text-[11px] font-medium bg-white border border-slate-200 rounded-lg text-slate-700 hover:border-sky-400 cursor-pointer"
              >
                {qp.label}
              </button>
            ))}
          </div>

          {isDemoMode && (
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              Sample Demo Mode: Live AI Tutor API calls are disabled for unauthenticated demo accounts. Sign in with Google to use AI Study Assistant.
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-2">
              <div>{error}</div>
              {needsCookieVerification && (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <a
                    href={typeof window !== 'undefined' ? window.location.href : '/'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B192C] text-white text-xs font-medium hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open Preview in New Tab
                  </a>
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-rose-300 text-rose-900 text-xs font-medium hover:bg-rose-100 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Refresh Page
                  </button>
                </div>
              )}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about turbofan cycles, borescope indicators, Ohm's law, or attach a chapter..."
              className="flex-1 px-4 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-sky-600"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-4 py-2.5 bg-gradient-to-r from-[#2563EB] to-[#06B6D4] hover:opacity-95 disabled:opacity-50 text-white rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Ask AI
            </button>
          </form>

          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>
              AI educational guidance only. Distinguish generated explanations from approved AMMs and training syllabi.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
