import React from 'react';
import { motion } from 'motion/react';
import { Bot, User } from 'lucide-react';
import { BOARD_ASSETS, CHARACTERS } from '../game/characters';
import { countFieldCharacters } from '../game/engine';
import { Player } from '../game/types';
import { GameCard } from './GameCard';

interface PlayerSeatProps {
  player: Player;
  isActiveTurn: boolean;
  isPendingSender?: boolean;
  isPendingReceiver?: boolean;
  isSelectableTarget?: boolean;
  isSelectedTarget?: boolean;
  isDisabledTarget?: boolean;
  disabledReason?: string;
  onSelectTarget?: () => void;
  onInactiveTap?: () => void;
  layout?: 'top' | 'side';
  dense?: boolean;
}

export const PlayerSeat: React.FC<PlayerSeatProps> = ({
  player,
  isActiveTurn,
  isPendingSender = false,
  isPendingReceiver = false,
  isSelectableTarget = false,
  isSelectedTarget = false,
  isDisabledTarget = false,
  disabledReason,
  onSelectTarget,
  onInactiveTap,
  layout = 'top',
  dense = false,
}) => {
  const fieldCounts = countFieldCharacters(player.field);
  const groupedField = CHARACTERS.filter((c) => fieldCounts[c.id] > 0);

  const ringClass = isSelectedTarget
    ? 'border-[#ED2939] ring-2 ring-[#ED2939] bg-[#1f1215]/95 shadow-[0_14px_30px_rgba(237,41,57,0.45)]'
    : isActiveTurn
      ? 'border-amber-400 bg-[#181412]/95 animate-active-rim'
      : isPendingReceiver
        ? 'border-amber-400 ring-2 ring-amber-400/60 bg-[#1a1710]/95 shadow-[0_10px_24px_rgba(245,158,11,0.3)]'
        : isSelectableTarget && !isDisabledTarget
          ? 'border-[#ED2939]/80 hover:border-[#ED2939] bg-[#181214]/95 shadow-[0_0_20px_rgba(237,41,57,0.38)]'
          : 'border-white/15 bg-[#121215]/90 shadow-[0_10px_24px_rgba(0,0,0,0.72)]';

  const isSide = layout === 'side';

  const inner = (
    <div
      className={`w-full rounded-xl border transition-all ${
        dense ? 'p-1 sm:p-1.5' : 'p-1.5 sm:p-2'
      } ${ringClass} ${isDisabledTarget ? 'opacity-45' : ''}`}
    >
      {/* Compact Avatar + Name + Hand Count */}
      <div
        className={`flex items-center justify-between gap-1.5 ${
          isSide ? 'mb-1.5' : 'mb-1'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <div
            className={`w-6 h-6 sm:w-7 sm:h-7 rounded-md border items-center justify-center shrink-0 shadow-inner ${
              dense ? 'hidden sm:flex' : 'flex'
            } ${
              isActiveTurn
                ? 'border-amber-400 bg-gradient-to-b from-amber-500/25 to-[#ED2939]/25 text-amber-300'
                : player.isBot
                  ? 'border-white/20 bg-zinc-800 text-zinc-200'
                  : 'border-[#ED2939]/60 bg-[#ED2939]/15 text-[#ED2939]'
            }`}
          >
            {player.isBot ? (
              <Bot className="w-3.5 h-3.5" />
            ) : (
              <User className="w-3.5 h-3.5" />
            )}
          </div>
          <div className="min-w-0 flex-1 text-right">
            <span className="block font-display font-extrabold text-[11px] sm:text-xs text-white truncate leading-tight">
              {player.name}
            </span>
            <span className="block text-[9px] sm:text-[10px] font-bold leading-none mt-0.5">
              {isPendingReceiver ? (
                <span className="text-amber-300">المستلم</span>
              ) : isActiveTurn ? (
                <span className="text-amber-300">دوره الآن</span>
              ) : isPendingSender ? (
                <span className="text-zinc-400">أرسل</span>
              ) : (
                <span className="text-zinc-400 tabular-nums">
                  ساحة {player.field.length}
                </span>
              )}
            </span>
          </div>
        </div>

        {/* Mini Hand Stack + Numeric Counter Badge */}
        <div
          className="flex items-center gap-1 shrink-0"
          title={`أوراق اليد: ${player.hand.length}`}
        >
          <div className="relative w-4 h-6 hidden sm:block drop-shadow">
            <img
              src={BOARD_ASSETS.cardBack}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover rounded-[2px] border border-white/25"
            />
          </div>
          <span className="px-1.5 py-0.5 rounded bg-black/70 border border-white/15 font-display font-black text-[10px] sm:text-xs text-white tabular-nums shadow-inner">
            {player.hand.length}
          </span>
        </div>
      </div>

      {/* Dynamic Field Area ("ساحة"): Empty at start, offset-stacked duplicate cards on penalty */}
      <div
        data-testid={`field-${player.id}`}
        className={`relative rounded-lg border border-dashed border-white/15 bg-black/50 px-1.5 py-0.5 flex items-center gap-2 overflow-x-auto shadow-[inset_0_2px_8px_rgba(0,0,0,0.85)] ${
          dense ? 'min-h-[34px] sm:min-h-[52px]' : 'min-h-[48px] sm:min-h-[62px] py-1'
        }`}
      >
        {groupedField.length === 0 ? (
          <div className="w-full flex items-center justify-center text-[9px] sm:text-[10px] text-zinc-500 font-bold select-none">
            <span>{disabledReason || 'ساحة'}</span>
          </div>
        ) : (
          groupedField.map((char) => {
            const count = fieldCounts[char.id];
            const danger = count >= 3;
            const offsetLayers = Math.min(count - 1, 3);
            return (
              <motion.div
                key={`${char.id}-${count}`}
                initial={{ scale: 1.35, y: -12, opacity: 0.7 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 380, damping: 22 }}
                className="relative shrink-0 flex flex-col items-center pt-0.5"
                title={`${char.name} (×${count})`}
              >
                <div
                  className="relative"
                  style={{
                    paddingLeft: `${offsetLayers * 3}px`,
                    paddingTop: `${offsetLayers * 1.5}px`,
                  }}
                >
                  {/* Offset stacked duplicate layers underneath */}
                  {Array.from({ length: offsetLayers }).map((_, layerIdx) => (
                    <div
                      key={layerIdx}
                      aria-hidden="true"
                      style={{
                        transform: `translate(${-(layerIdx + 1) * 3}px, ${-(layerIdx + 1) * 1.5}px)`,
                      }}
                      className="absolute inset-0 w-7 h-[42px] sm:w-9 sm:h-[54px] rounded-md bg-[#26262a] border border-white/30 shadow"
                    />
                  ))}
                  <div className="relative z-10">
                    <GameCard characterId={char.id} size="micro" />
                  </div>
                </div>
                <span
                  className={`mt-0.5 px-1 rounded text-[9px] font-display font-black tabular-nums leading-tight ${
                    danger
                      ? 'bg-[#ED2939] text-white shadow-[0_0_8px_rgba(237,41,57,0.75)]'
                      : 'bg-black/75 text-zinc-200 border border-white/15'
                  }`}
                >
                  ×{count}
                </span>
              </motion.div>
            );
          })
        )}
      </div>

      {isSelectableTarget && !isDisabledTarget && (
        <div className="mt-1 text-[10px] font-display font-black text-[#ff4d5d] text-center leading-none">
          اختر للتمرير
        </div>
      )}
    </div>
  );

  if (onSelectTarget && isSelectableTarget && !isDisabledTarget) {
    return (
      <button
        type="button"
        onClick={onSelectTarget}
        aria-label={`اختر ${player.name} لتمرير الورقة`}
        className="w-full text-right rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ED2939] active:scale-[0.96] transition-transform"
      >
        {inner}
      </button>
    );
  }

  if (onInactiveTap) {
    return (
      <button
        type="button"
        onClick={onInactiveTap}
        aria-label={`مقعد ${player.name}`}
        className="w-full text-right rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
      >
        {inner}
      </button>
    );
  }

  return inner;
};
