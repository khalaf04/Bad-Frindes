import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#141416] border border-white/15 shadow-2xl overflow-hidden max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h2 id="rules-title" className="font-display font-black text-xl text-white">
            قوانين أصدقاء السوء (الطور السهل)
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق القوانين"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-zinc-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto text-sm sm:text-base leading-relaxed text-zinc-200">
          <div className="space-y-1">
            <h3 className="font-display font-bold text-[#ED2939]">1. المجموعة والتوزيع</h3>
            <p className="text-zinc-300">
              تتكون اللعبة من 64 ورقة (8 شخصيات × 8 نسخ لكل شخصية). تُوزّع الأوراق بالتساوي على 3 إلى 8 لاعبين، وتبدأ ساحة كل لاعب فارغة تماماً.
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="font-display font-bold text-[#ED2939]">2. الخطوة الأولى: اللعب والادعاء</h3>
            <p className="text-zinc-300">
              يختار اللاعب النشط ورقة من يده، يمرّرها مقلوبة إلى أحد الخصوم، ويُعلن اسماً من الشخصيات الثماني — سواء كان صادقاً أو مخادعاً!
            </p>
          </div>

          <div className="space-y-1">
            <h3 className="font-display font-bold text-[#ED2939]">3. الخطوة الثانية: قرار المستلم</h3>
            <ul className="list-disc list-inside space-y-1 text-zinc-300">
              <li>
                <strong className="text-white">كشف الحقيقة:</strong> اختر «صادق» أو «كذاب» لتُقلب الورقة فوراً.
              </li>
              <li>
                <strong className="text-emerald-400">بصّ ومرّر:</strong> اختلس النظر إلى الورقة سراً ومرّرها إلى لاعب آخر لم يرها بعد مع ادعاء جديد.
              </li>
            </ul>
          </div>

          <div className="space-y-1">
            <h3 className="font-display font-bold text-[#ED2939]">4. العقوبة والخسارة</h3>
            <p className="text-zinc-300">
              إذا أصاب المتحدّي، تعود الورقة إلى ساحة المُرسِل. وإذا أخطأ، يأخذها هو في ساحته! من يأخذ ورقة العقوبة يبدأ الدور التالي. تنتهي اللعبة إذا بدأ لاعب دوره ويده فارغة (0 أوراق) أو جمع أحد اللاعبين 4 نسخ متطابقة في ساحته — ويُتوّج صاحب أكبر عدد أوراق في الساحة <strong className="text-[#ED2939]">«الخاسر في أصدقاء السوء»</strong>!
            </p>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-white/10 bg-[#101012]">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[46px] rounded-xl bg-[#ED2939] hover:bg-[#d92231] text-white font-display font-bold text-base transition-colors"
          >
            فهمت، لنلعب!
          </button>
        </div>
      </div>
    </div>
  );
};
