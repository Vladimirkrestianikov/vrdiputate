'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';

export default function ResetPage() {
  const search = useSearchParams();
  const tokenFromUrl = search.get('token') || '';
  const [email, setEmail] = useState('');
  const [token, setToken] = useState(tokenFromUrl);
  const [password, setPassword] = useState('');
  const [step, setStep] = useState(tokenFromUrl ? 'confirm' : 'request');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const requestReset = async () => {
    setLoading(true);
    setMessage('');
    try {
      const res = await fetch('/api/reset/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не удалось отправить токен');
      if (data.token) {
        setToken(data.token);
        setStep('confirm');
        setMessage('Токен сгенерирован (для демо показан ниже). Скопируйте и вставьте.');
      } else {
        setMessage('Если email существует, ссылка отправлена.');
      }
    } catch (e: any) {
      setMessage(e.message);
    } finally {
      setLoading(false);
    }
  };

  const confirmReset = async () => {
    setLoading(true);
    setMessage('');
    try {
      const res = await fetch('/api/reset/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Не удалось обновить пароль');
      setMessage('Пароль обновлён. Теперь можно войти.');
    } catch (e: any) {
      setMessage(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex-1 flex items-center justify-center px-4 py-12">
      <div className="card w-full max-w-md p-6 space-y-4">
        <h1 className="text-xl font-bold">Восстановление пароля</h1>
        {step === 'request' ? (
          <>
            <input className="input" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <button className="btn btn-primary w-full" onClick={requestReset} disabled={!email || loading}>
              {loading ? '...' : 'Получить ссылку'}
            </button>
          </>
        ) : (
          <>
            <textarea
              className="input h-24"
              placeholder="Вставьте токен"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
            <input
              className="input"
              type="password"
              placeholder="Новый пароль (мин. 6)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button className="btn btn-primary w-full" onClick={confirmReset} disabled={!token || password.length < 6 || loading}>
              {loading ? '...' : 'Обновить пароль'}
            </button>
            {token && (
              <div className="text-xs text-slate-500 break-all">Токен: {token}</div>
            )}
          </>
        )}
        {message && <p className="text-sm text-slate-600 dark:text-slate-200">{message}</p>}
      </div>
    </main>
  );
}
