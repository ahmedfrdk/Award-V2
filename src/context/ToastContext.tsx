import React, { createContext, useCallback, useContext, useRef, useState } from 'react';

interface ToastData {
  id: number;
  message: string;
  isError?: boolean;
}

interface ToastContextValue {
  showToast: (message: string, isError?: boolean) => void;
  showNoInternetToast: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<ToastData | null>(null);
  const timerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, isError = false) => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    const id = Date.now();
    setToast({ id, message, isError });
    timerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 2500);
  }, []);

  const showNoInternetToast = useCallback(() => {
    showToast('لا يوجد اتصال بالإنترنت، يرجى التحقق من الشبكة', true);
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, showNoInternetToast }}>
      {children}
      {toast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[100] max-w-[90vw] pointer-events-none">
          <div
            className={`px-5 py-3 rounded-2xl shadow-xl text-white font-tajawal text-sm font-bold text-center transition-all ${
              toast.isError ? 'bg-red-600' : 'bg-[#00695C]'
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
