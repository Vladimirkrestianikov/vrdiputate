'use client';

import { useEffect, useState } from 'react';

export function useTts() {
  // Стартуем с false, чтобы избежать гидрационных рассинхронов, а реальное значение читаем на клиенте.
  const [enabled, setEnabled] = useState<boolean>(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const stored = localStorage.getItem('ttsEnabled');
    setEnabled(stored === '1');
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || typeof window === 'undefined') return;
    localStorage.setItem('ttsEnabled', enabled ? '1' : '0');
    window.dispatchEvent(new CustomEvent('tts-change', { detail: enabled }));
  }, [enabled, ready]);

  return { enabled, toggle: () => setEnabled((v) => !v), setEnabled, ready } as const;
}
