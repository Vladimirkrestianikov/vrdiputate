'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useLang } from '@/lib/useLang';
import { useTheme } from '@/lib/useTheme';
import { useSession } from '@/lib/useSession';
import { useTts } from '@/lib/useTts';

const labels = {
  ru: { theme: 'Тема', lang: 'Язык', login: 'Войти', register: 'Регистрация' },
  kk: { theme: 'Тақырып', lang: 'Тіл', login: 'Кіру', register: 'Тіркелу' },
  en: { theme: 'Theme', lang: 'Language', login: 'Sign in', register: 'Sign up' }
};

const order: Array<'ru' | 'kk' | 'en'> = ['ru', 'kk', 'en'];
const titles = { ru: 'Рус', kk: 'Қаз', en: 'Eng' };

export default function TopBar() {
  const { lang, setLang } = useLang();
  const { theme, setTheme } = useTheme();
  const { user, logout, reload } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const { enabled: ttsEnabled, toggle: toggleTts, ready: ttsReady } = useTts();

  const thumbLeft = useMemo(() => `${order.indexOf(lang) * 33.3333}%`, [lang]); // percent step per tab

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <header className="w-full flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-white/80 dark:bg-slate-900/80 backdrop-blur border-b border-slate-200 dark:border-slate-700 z-50 relative">
      <Link href="/" className="flex items-center gap-2 text-sm hover:opacity-80">
        <span className="font-semibold text-steppe dark:text-sky">Виртуальный депутат</span>
        <span className="text-slate-400">|</span>
        <span className="text-slate-500 dark:text-slate-300">AI Assistant</span>
      </Link>
      <div className="flex items-center gap-3">
        <div className="relative h-10 w-52 rounded-full border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800 overflow-hidden shadow-sm">
          <div
            className="absolute top-1 bottom-1 w-1/3 rounded-full bg-sky/80 dark:bg-sky/60 transition-all duration-300 ease-out"
            style={{ left: thumbLeft }}
          />
          <div className="grid grid-cols-3 h-full relative z-10 text-sm font-semibold text-slate-700 dark:text-slate-200">
            {order.map((code) => (
              <button
                key={code}
                className="w-full flex items-center justify-center"
                onClick={() => setLang(code)}
                aria-label={`${labels[lang].lang}: ${titles[code]}`}
              >
                {titles[code]}
              </button>
            ))}
          </div>
        </div>
        <button
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          className="btn btn-ghost h-10 text-sm border border-slate-200 dark:border-slate-700"
          aria-label={labels[lang].theme}
        >
          {theme === 'light' ? '🌙' : '☀️'}
        </button>
        <button
          onClick={toggleTts}
          disabled={!ttsReady}
          className="btn btn-ghost h-10 text-sm border border-slate-200 dark:border-slate-700 disabled:opacity-50"
          aria-label="Озвучка ответов"
        >
          {!ttsReady ? '…' : ttsEnabled ? '🔈' : '🔇'}
        </button>
        {!user ? (
          <>
            <Link href="/login" className="btn btn-ghost h-10 text-sm border border-slate-200 dark:border-slate-700 dark:text-slate-100">
              {labels[lang].login}
            </Link>
            <Link href="/register" className="btn btn-primary h-10 text-sm">
              {labels[lang].register}
            </Link>
          </>
        ) : (
          <div className="relative" ref={menuRef}>
            <button
              className="h-10 w-10 rounded-full bg-steppe text-white font-semibold flex items-center justify-center"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Профиль"
            >
              {user.name?.slice(0, 1).toUpperCase()}
            </button>
            {menuOpen && (
              <div className="absolute right-0 mt-2 w-40 card p-2 z-50 text-slate-800 dark:text-slate-100">
                <Link
                  className="block px-3 py-2 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100"
                  href="/profile"
                  onClick={() => setMenuOpen(false)}
                >
                  Профиль
                </Link>
                <button
                  className="block w-full text-left px-3 py-2 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100"
                  onClick={async () => {
                    setMenuOpen(false);
                    await logout();
                    reload();
                  }}
                >
                  Выйти
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
