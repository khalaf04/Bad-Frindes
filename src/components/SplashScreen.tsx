import React, { useEffect } from 'react';
import { BookOpen, Play } from 'lucide-react';
import { BOARD_ASSETS } from '../game/characters';

interface SplashScreenProps {
  onStart: () => void;
  onOpenRules: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onStart,
  onOpenRules,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"]')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onStart]);

  return (
    <main className="relative min-h-screen w-full flex flex-col items-center justify-between overflow-hidden bg-[#0e0e10]">
      {/* Tabletop Board Backdrop */}
      <img
        src={BOARD_ASSETS.background}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none select-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/45 to-[#0e0e10]/95 pointer-events-none"
      />

      {/* Top safe spacer */}
      <div className="relative z-10 w-full max-w-4xl px-6 pt-8 flex items-center justify-end">
        <button
          type="button"
          onClick={onOpenRules}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#141416]/90 border border-white/15 text-zinc-200 hover:text-white hover:border-white/30 font-display font-bold text-sm flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-4 h-4 text-[#ED2939]" />
          <span>قواعد اللعبة</span>
        </button>
      </div>

      {/* Centerpiece Logo & CTA */}
      <section className="relative z-10 flex flex-col items-center text-center px-6 py-8 max-w-xl w-full">
        <div className="w-56 sm:w-72 mb-6 drop-shadow-[0_18px_40px_rgba(237,41,57,0.35)]">
          <img
            src={BOARD_ASSETS.logo}
            alt="شعار أصدقاء السوء"
            referrerPolicy="no-referrer"
            className="w-full h-auto object-contain select-none"
          />
        </div>

        <h1 className="font-display font-black text-3xl sm:text-5xl text-white tracking-tight mb-3 text-balance">
          أصدقاء السوء
        </h1>
        <p className="text-zinc-300 text-base sm:text-lg max-w-md mb-8 leading-relaxed">
          لعبة الخداع وكشف الحقائق — مرّر الورقة، اخدع أصدقاءك، ولا تجعل ساحتك تمتلئ قبلهم!
        </p>

        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="w-full sm:w-auto min-w-[260px] min-h-[56px] px-10 py-3.5 rounded-2xl btn-arcade-crimson text-white font-display font-black text-xl flex items-center justify-center gap-3"
        >
          <Play className="w-6 h-6 fill-current" />
          <span>ابدأ اللعب</span>
        </button>
      </section>

      {/* Bottom concise control hint */}
      <footer className="relative z-10 pb-8 px-6 text-center text-xs sm:text-sm text-zinc-400">
        3 إلى 8 لاعبين · تمرير الجهاز أو ضد الذكاء الاصطناعي · اضغط Enter للبدء
      </footer>
    </main>
  );
};
