import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full border border-[var(--brass)]/40 bg-[var(--surface)]/95 px-4 py-1.5 text-xs font-bold text-[var(--ink)] shadow-lg backdrop-blur-md whitespace-nowrap">
      <WifiOff className="w-3.5 h-3.5 text-[var(--brass)]" />
      <span>وضع عدم الاتصال — يتم استخدام المحتوى المحفوظ</span>
    </div>
  );
};
