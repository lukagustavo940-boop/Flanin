import React, { useEffect, useState } from 'react';

const LOADING_STEPS = [12, 57, 78, 98, 100] as const;

const LOADING_SUBTITLES = [
  'Me siga @flanin0',
  'beta versao',
  'jesus e o caminho',
] as const;

interface LoadingScreenProps {
  onComplete: () => void;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState<number>(LOADING_STEPS[0]);
  const [subtitle] = useState<string>(
    () => LOADING_SUBTITLES[Math.floor(Math.random() * LOADING_SUBTITLES.length)],
  );

  useEffect(() => {
    const timers: number[] = [];
    const schedule = [
      { delay: 420, value: LOADING_STEPS[1] },
      { delay: 850, value: LOADING_STEPS[2] },
      { delay: 1300, value: LOADING_STEPS[3] },
      { delay: 1720, value: LOADING_STEPS[4] },
    ];

    schedule.forEach(({ delay, value }) => {
      timers.push(window.setTimeout(() => setProgress(value), delay));
    });
    timers.push(window.setTimeout(onComplete, 2020));

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [onComplete]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center p-6 select-none"
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-sm flex flex-col items-center gap-5 text-center">
        <h1 className="font-display text-4xl sm:text-5xl tracking-wider text-white">
          FLANIN RUN
        </h1>

        {/* White Download Progress Bar (12% -> 57% -> 78% -> 98% -> 100%) */}
        <div className="w-full space-y-2">
          <div className="w-full h-3.5 rounded-full bg-neutral-900 border border-white/40 overflow-hidden p-0.5">
            <div
              className="h-full rounded-full bg-white transition-[width] duration-200 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="font-mono-num text-sm font-bold text-white tracking-wider">
            {progress}%
          </div>
        </div>

        {/* Randomized Subtitle */}
        <p className="text-sm text-white/80 font-semibold tracking-wide">
          {subtitle}
        </p>
      </div>
    </div>
  );
};
