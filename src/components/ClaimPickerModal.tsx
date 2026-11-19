import React, { useState } from 'react';
import { Send, X } from 'lucide-react';
import { CHARACTERS } from '../game/characters';
import { CharacterId } from '../game/types';
import { GameCard } from './GameCard';

interface ClaimPickerModalProps {
  open: boolean;
  targetName: string;
  actualCharacterId: CharacterId;
  title?: string;
  submitLabel?: string;
  onCancel: () => void;
  onConfirm: (claimedCharacter: CharacterId) => void;
}

export const ClaimPickerModal: React.FC<ClaimPickerModalProps> = ({
  open,
  targetName,
  actualCharacterId,
  title,
  submitLabel = 'إرسال الورقة مقلوبة',
  onCancel,
  onConfirm,
}) => {
  const [selectedClaim, setSelectedClaim] = useState<CharacterId>(actualCharacterId);

  if (!open) return null;

  const isBluff = selectedClaim !== actualCharacterId;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80"
      role="dialog"
      aria-modal="true"
      aria-labelledby="claim-modal-title"
    >
      <div className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl bg-[#141416] border border-white/15 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col pb-safe-lg">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <h2
              id="claim-modal-title"
              className="font-display font-black text-lg text-white"
            >
              {title || `ماذا تدّعي لـ ${targetName}؟`}
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              اختر شخصية من القائمة — يمكنك قول الحقيقة أو الخداع
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="إلغاء الإرسال"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto grid grid-cols-4 gap-2.5 sm:gap-3">
          {CHARACTERS.map((char) => {
            const isSelected = selectedClaim === char.id;
            const isActual = actualCharacterId === char.id;
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => setSelectedClaim(char.id)}
                className={`flex flex-col items-center p-2 rounded-2xl border transition-all min-h-[44px] ${
                  isSelected
                    ? 'bg-[#ED2939]/15 border-[#ED2939] ring-1 ring-[#ED2939]'
                    : 'bg-[#1a1a1d] border-white/10 hover:border-white/30'
                }`}
              >
                <GameCard characterId={char.id} size="xs" />
                <span className="mt-1.5 font-display font-bold text-[11px] sm:text-xs text-white text-center leading-tight">
                  {char.name}
                </span>
                {isActual && (
                  <span className="mt-0.5 text-[10px] font-bold text-emerald-400">
                    ورقتك
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="px-5 py-4 border-t border-white/10 bg-[#101012] flex items-center justify-between gap-3">
          <div className="text-xs sm:text-sm font-bold">
            {isBluff ? (
              <span className="text-[#ED2939]">خدعة (كذب)</span>
            ) : (
              <span className="text-emerald-400">قول الحقيقة (صادق)</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onConfirm(selectedClaim)}
            className="min-h-[48px] px-6 rounded-xl bg-[#ED2939] hover:bg-[#d92231] text-white font-display font-black text-sm sm:text-base flex items-center gap-2 shadow-lg transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>{submitLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
