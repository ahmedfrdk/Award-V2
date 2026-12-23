import React, { useEffect, useRef, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { storageService } from '../services/storageService';

interface PrayerAlarmScreenProps {
  prayerName: string;
  onStop: () => void;
}

function formatLiveClock(): string {
  return new Intl.DateTimeFormat('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date());
}

export const PrayerAlarmScreen: React.FC<PrayerAlarmScreenProps> = ({ prayerName, onStop }) => {
  const [currentTime, setCurrentTime] = useState<string>(() => formatLiveClock());
  const [audioBlocked, setAudioBlocked] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(formatLiveClock()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const sound = storageService.getSelectedAdhanSound() || 'adhan_1';
    const src = sound.includes('/') ? sound : `/alert_sounds/${sound}.mp3`;
    const audio = new Audio(src);
    audio.loop = true;
    audioRef.current = audio;

    audio
      .play()
      .then(() => setAudioBlocked(false))
      .catch(() => setAudioBlocked(true));

    return () => {
      audio.pause();
      audio.currentTime = 0;
      audioRef.current = null;
    };
  }, []);

  const handlePlayAudio = () => {
    if (!audioRef.current) return;
    audioRef.current
      .play()
      .then(() => setAudioBlocked(false))
      .catch(() => undefined);
  };

  const handleStop = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    onStop();
  };

  return (
    <div className="min-h-screen bg-[#0D1A17] flex flex-col items-center justify-center px-6 py-10 text-center select-none text-[#FAF6EE]">
      <div className="text-xl font-medium text-[#D9B96D] mb-12 tabular-nums">
        {currentTime}
      </div>

      <div className="text-xl sm:text-2xl text-white/80 mb-3">حان الآن موعد صلاة</div>

      <div className="font-amiri font-bold text-6xl sm:text-7xl text-white mb-16 leading-tight">
        {prayerName}
      </div>

      {audioBlocked && (
        <button
          type="button"
          onClick={handlePlayAudio}
          className="mb-8 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-white/25 bg-white/10 hover:bg-white/15 text-sm font-medium cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
          <span>اضغط لتشغيل صوت الأذان</span>
        </button>
      )}

      <button
        type="button"
        onClick={handleStop}
        aria-label="إيقاف الأذان"
        className="w-24 h-24 rounded-full bg-[#FAF6EE] text-[#0B4F43] hover:bg-white active:scale-95 transition-all flex items-center justify-center cursor-pointer shadow-xl"
      >
        <Square className="w-8 h-8 fill-current" />
      </button>

      <div className="text-base font-medium text-white/85 mt-5">إيقاف التنبيه</div>
    </div>
  );
};
