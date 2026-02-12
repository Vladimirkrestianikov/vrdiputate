'use client';

import { useEffect, useState, useCallback } from 'react';

export function useTts() {
  // Инициализируем из localStorage на клиенте; на сервере всегда false, избегаем гидрации.
  const [enabled, setEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('ttsEnabled') === '1';
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('ttsEnabled', enabled ? '1' : '0');
    window.dispatchEvent(new CustomEvent('tts-change', { detail: enabled }));
  }, [enabled]);

  const toggle = useCallback(() => setEnabled((v) => !v), []);

  return { enabled, toggle, setEnabled } as const;
}
