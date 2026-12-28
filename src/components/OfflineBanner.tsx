import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export const OfflineBanner: React.FC = () => {
  const [online, setOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (online) return null;

  return (
    <div className="fixed bottom-16 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-[#e0a448] bg-[#4c300f] px-4 py-2 text-xs font-semibold text-[#fff1cf] shadow-xl lg:bottom-4">
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>Brak połączenia z internetem — czekam na powrót sieci...</span>
    </div>
  );
};
