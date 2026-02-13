'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useLang } from '@/lib/useLang';
import { useSession } from '@/lib/useSession';
import { useTts } from '@/lib/useTts';

type SpeechRecognition = any;
type SpeechRecognitionEvent = any;

type Message = { role: 'user' | 'assistant'; content: string };
type Session = { userId: number; email: string; name: string } | null;
type SavedAnswer = { id: number; question: string; answer: string; createdAt: string };

const labels = {
  ru: {
    guest: 'Гостевой режим',
    user: 'Пользователь',
    placeholderGuest: 'Задайте вопрос. История не сохраняется.',
    placeholderUser: 'Задайте вопрос, ответы сохранятся в вашем кабинете.',
    typing: 'Виртуальный депутат печатает…',
    send: 'Спросить',
    speech: 'Говорить',
    stop: 'Стоп микрофон',
    saved: 'Сохранённые ответы',
    unavailable: 'Недоступно в гостевом режиме',
    searchPlaceholder: 'Поиск по вопросам/ответам',
    empty: 'Пока нет сохранённых ответов.',
    historyHint: 'История и поиск ответов доступны после входа как пользователь.',
    samplePrompts:
      'Спросите, например: «Объясни процедуру принятия закона», «Собери аргументы для выступления о бюджете», «Какие есть инициативы по транспорту в регионе?»'
  },
  kk: {
    guest: 'Қонақ режимі',
    user: 'Пайдаланушы',
    placeholderGuest: 'Сұрағыңызды қойыңыз. Тарих сақталмайды.',
    placeholderUser: 'Сұрағыңызды қойыңыз, жауаптар кабинетте сақталады.',
    typing: 'Виртуалды депутат жауап дайындауда…',
    send: 'Жіберу',
    speech: 'Дауыспен',
    stop: 'Тоқтату',
    saved: 'Сақталған жауаптар',
    unavailable: 'Қонақ режимінде қолжетімсіз',
    searchPlaceholder: 'Сұрақ/жауап бойынша іздеу',
    empty: 'Әзірге сақталған жауаптар жоқ.',
    historyHint: 'Тарих пен іздеу тек пайдаланушы ретінде кіргенде ашылады.',
    samplePrompts:
      'Мысалы сұраңыз: «Заң қабылдау тәртібін түсіндір», «Бюджет бойынша сөзге аргументтер жина», «Аймақтағы көлік бастамалары қандай?»'
  },
  en: {
    guest: 'Guest mode',
    user: 'User',
    placeholderGuest: 'Ask a question. History is not saved.',
    placeholderUser: 'Ask a question; answers stay in your cabinet.',
    typing: 'Virtual deputy is typing…',
    send: 'Send',
    speech: 'Speak',
    stop: 'Stop mic',
    saved: 'Saved answers',
    unavailable: 'Unavailable in guest mode',
    searchPlaceholder: 'Search questions/answers',
    empty: 'No saved answers yet.',
    historyHint: 'History & search are available after signing in.',
    samplePrompts:
      'Ask: “Explain the law-making procedure”, “Collect arguments for a budget speech”, “What transport initiatives exist in the region?”'
  }
};

export default function ChatPage({ searchParams }: { searchParams: { [key: string]: string | string[] | undefined } }) {
  const { lang } = useLang();
  const t = labels[lang];
  const { user } = useSession();
  const { enabled: ttsEnabled } = useTts();

  const initialGuest = useMemo(() => searchParams?.mode !== 'user', [searchParams]);
  const [isGuest, setIsGuest] = useState(initialGuest);
  const [session, setSession] = useState<Session>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState<SavedAnswer[]>([]);
  const [search, setSearch] = useState('');
  const [searching, setSearching] = useState(false);
  const [listening, setListening] = useState(false);
  const [heardOnce, setHeardOnce] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [selected, setSelected] = useState<SavedAnswer | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const silenceTimer = useRef<NodeJS.Timeout | null>(null);
  const ttsLangRef = useRef<'ru' | 'kk' | 'en'>('ru');
  const speechBufferRef = useRef<string>('');

  const detectLang = (text: string): 'ru' | 'kk' | 'en' => {
    const lower = text.toLowerCase();
    if (/[қғүұәөңһі]/.test(lower)) return 'kk';
    if (/[a-z]/.test(lower) && !/[а-яёқғүұәөңһі]/.test(lower)) return 'en';
    if (/[а-яё]/.test(lower)) return 'ru';
    return 'en';
  };

  const handleSend = useCallback(async () => {
    if (!input.trim()) return;
    const prompt = input.trim();
    const promptLang = detectLang(prompt);
    ttsLangRef.current = promptLang;
    const userMessage: Message = { role: 'user', content: prompt };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, mode: isGuest ? 'guest' : 'user', lang: promptLang })
      });
      const data = await res.json();
      const answer: Message = { role: 'assistant', content: data.answer ?? 'Извините, не удалось получить ответ.' };
      setMessages((prev) => [...prev, answer]);
      if (typeof window !== 'undefined') {
        try {
          window.speechSynthesis.cancel();
          if (ttsEnabled && answer.content) {
            const utter = new SpeechSynthesisUtterance(answer.content);
            const l = ttsLangRef.current === 'kk' ? 'kk-KZ' : ttsLangRef.current === 'en' ? 'en-US' : 'ru-RU';
            utter.lang = l;
            window.speechSynthesis.speak(utter);
          }
        } catch (e) {
          // ignore
        }
      }
    } catch (error) {
      setMessages((prev) => [...prev, { role: 'assistant', content: 'Сервис временно недоступен.' }]);
    } finally {
      setLoading(false);
    }
  }, [input, isGuest, ttsEnabled]);

  useEffect(() => {
    const SpeechRecognitionImpl =
      (typeof window !== 'undefined' &&
        ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)) ||
      null;
    if (SpeechRecognitionImpl) {
      const rec: SpeechRecognition = new SpeechRecognitionImpl();
      rec.lang = lang === 'kk' ? 'kk-KZ' : lang === 'en' ? 'en-US' : 'ru-RU';
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (event: SpeechRecognitionEvent) => {
        const transcript = event.results[0][0].transcript;
        speechBufferRef.current = transcript;
        setInput((prev) => (prev ? prev + ' ' + transcript : transcript));
        setHeardOnce(true);
        if (silenceTimer.current) clearTimeout(silenceTimer.current);
        silenceTimer.current = setTimeout(() => {
          recognitionRef.current?.stop?.();
        }, 2500);
      };
      rec.onend = () => {
        setListening(false);
        if (silenceTimer.current) clearTimeout(silenceTimer.current);
        if (heardOnce) {
          const wordCount = speechBufferRef.current.trim().split(/\s+/).filter(Boolean).length;
          if (wordCount >= 3) {
            handleSend();
          }
        }
        speechBufferRef.current = '';
        setHeardOnce(false);
      };
      recognitionRef.current = rec;
      setSpeechSupported(true);
    }
    return () => {
      if (recognitionRef.current && (recognitionRef.current as any).abort) {
        (recognitionRef.current as any).abort();
      }
    };
  }, [lang, handleSend, heardOnce]);

  useEffect(() => {
    if (user) {
      setSession(user);
      setIsGuest(false);
    } else {
      setSession(null);
      setIsGuest(true);
      setSaved([]);
    }
  }, [user]);

  useEffect(() => {
    if (!session) return;
    fetch('/api/history')
      .then((res) => res.json())
      .then((data) => setSaved(data.items ?? []))
      .catch(() => {});
  }, [session]);

  const savePair = async (question: string, answer: string) => {
    if (isGuest) return;
    try {
      const res = await fetch('/api/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, answer })
      });
      const data = await res.json();
      if (data.record) setSaved((prev) => [data.record, ...prev].slice(0, 50));
    } catch (e) {
      // ignore
    }
  };

  const handleSearch = async (q: string) => {
    if (isGuest) return;
    setSearching(true);
    try {
      const res = await fetch(`/api/search?query=${encodeURIComponent(q)}`);
      const data = await res.json();
      setSaved(data.items ?? []);
    } finally {
      setSearching(false);
    }
  };

  return (
    <>
      <main className="flex-1 grid lg:grid-cols-[1fr_320px] min-h-screen">
        <section className="p-6 lg:p-10">
          <div className="flex items-center gap-3 mb-6" />
          <div className="card p-6 h-[62vh] lg:h-[58vh] overflow-y-auto space-y-4" role="log" aria-live="polite">
            {messages.length === 0 && (
              <div className="text-slate-500 dark:text-slate-300 text-sm">{t.samplePrompts}</div>
            )}
            {messages.map((msg, idx) => {
              const prevUser = (() => {
                for (let i = idx - 1; i >= 0; i -= 1) if (messages[i].role === 'user') return messages[i].content;
                return '';
              })();
              return (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`relative max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow ${
                      msg.role === 'user'
                        ? 'bg-steppe text-white rounded-br-sm'
                        : 'bg-white dark:bg-slate-800 dark:text-slate-100 rounded-bl-sm border border-slate-100 dark:border-slate-700'
                    }`}
                  >
                    {msg.content}
                    {msg.role === 'assistant' && !isGuest && prevUser && (
                      <button
                        className="absolute -top-3 -right-3 h-9 w-9 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow flex items-center justify-center text-amber-500 hover:shadow-lg"
                        title="Сохранить ответ"
                        onClick={() => savePair(prevUser, msg.content)}
                      >
                        ★
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {loading && <div className="text-sm text-slate-500 dark:text-slate-300">{t.typing}</div>}
          </div>
          <div className="mt-4 card p-4 flex flex-col gap-3">
            <textarea
              className="input h-28 resize-none"
              placeholder={isGuest ? t.placeholderGuest : t.placeholderUser}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
            />
            <div className="flex flex-wrap items-center gap-3 justify-between text-sm text-slate-500 dark:text-slate-300">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  title={isGuest ? 'Доступно после входа' : t.speech}
                  className={`flex items-center justify-center h-12 w-12 rounded-full border border-slate-200 dark:border-slate-700 transition ${
                    !speechSupported || isGuest ? 'opacity-50 cursor-not-allowed' : 'bg-white dark:bg-slate-800 hover:shadow'
                  }`}
                  onMouseDown={() => {
                    if (!speechSupported || !recognitionRef.current || isGuest) return;
                    setHeardOnce(false);
                    speechBufferRef.current = '';
                    setListening(true);
                    recognitionRef.current.start();
                  }}
                  onMouseUp={() => {
                    if (!speechSupported || !recognitionRef.current || isGuest) return;
                    recognitionRef.current.stop();
                  }}
                  aria-label={isGuest ? 'Доступно после входа' : t.speech}
                  disabled={!speechSupported || isGuest}
                >
                  {listening ? '■' : '🎤'}
                </button>
                {!speechSupported && <span className="text-xs text-slate-500 dark:text-slate-300">Микрофон доступен в Chrome / Edge</span>}
                {isGuest && <span className="text-xs text-slate-500 dark:text-slate-300">Войдите, чтобы диктовать</span>}
              </div>
              <button onClick={handleSend} className="btn btn-primary" disabled={loading}>
                {loading ? '...' : t.send}
              </button>
            </div>
          </div>
        </section>

        <aside className="border-l border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/60 backdrop-blur p-6 space-y-4 hidden lg:block relative z-0">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">{t.saved}</h2>
            {isGuest && <span className="text-xs text-slate-500 dark:text-slate-300">{t.unavailable}</span>}
          </div>
          {!isGuest ? (
            <>
              <div className="flex gap-2">
                <input
                  className="input"
                  placeholder={t.searchPlaceholder}
                  value={search}
                  onChange={(e) => {
                    const q = e.target.value;
                    setSearch(q);
                    handleSearch(q);
                  }}
                />
              </div>
              <div className="space-y-3 max-h-[65vh] overflow-y-auto">
                {saved.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-200">{t.empty}</p>}
                {saved.map((item) => (
                  <button
                    key={item.id}
                    className="card p-4 bg-white dark:bg-slate-800 text-left w-full"
                    onClick={() => setSelected(item)}
                  >
                    <div className="text-xs text-slate-500 dark:text-slate-200 mb-1">{new Date(item.createdAt).toLocaleString('ru-RU')}</div>
                    <p className="font-semibold text-sm mb-2 text-slate-800 dark:text-slate-100">{item.question}</p>
                    <p className="text-sm text-slate-700 dark:text-slate-100 line-clamp-3 text-left whitespace-pre-wrap">{item.answer}</p>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="text-sm text-slate-500 dark:text-slate-300">{t.historyHint}</div>
          )}
        </aside>
      </main>

      {selected && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4">
          <div className="card max-w-2xl w-full p-6 relative bg-white dark:bg-slate-900">
            <button
              aria-label="Закрыть"
              className="absolute top-3 right-3 text-slate-400 hover:text-steppe"
              onClick={() => setSelected(null)}
            >
              ✕
            </button>
            <div className="text-xs text-slate-500 dark:text-slate-300 mb-2">
              {new Date(selected.createdAt).toLocaleString('ru-RU')}
            </div>
            <h3 className="text-lg font-semibold mb-3 text-slate-900 dark:text-slate-100">{selected.question}</h3>
            <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap mb-4">{selected.answer}</p>
            <div className="flex justify-end gap-3">
              <button
                className="btn btn-primary"
                onClick={async () => {
                  if (!selected) return;
                  await fetch(`/api/save?id=${selected.id}`, { method: 'DELETE' });
                  setSaved((prev) => prev.filter((s) => s.id !== selected.id));
                  setSelected(null);
                }}
              >
                Удалить
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
