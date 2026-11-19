import React from 'react';
import { motion } from 'motion/react';
import { BOARD_ASSETS, CHARACTER_MAP } from '../game/characters';
import { CharacterId } from '../game/types';

interface GameCardProps {
  characterId?: CharacterId;
  faceDown?: boolean;
  flipped?: boolean; // when true in flip3D mode, runs the two-stage 3D reveal flip
  flip3D?: boolean;
  size?: 'micro' | 'xs' | 'sm' | 'hand' | 'md' | 'lg';
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
  style?: React.CSSProperties;
  label?: string;
}

const SIZE_CLASSES: Record<NonNullable<GameCardProps['size']>, string> = {
  micro: 'w-7 h-[42px] sm:w-9 sm:h-[54px]',
  xs: 'w-11 h-[66px] sm:w-12 sm:h-[72px]',
  sm: 'w-16 h-[96px] sm:w-20 sm:h-[120px]',
  hand: 'w-[54px] h-[81px] sm:w-20 sm:h-[120px] lg:w-24 lg:h-[144px]',
  md: 'w-20 h-[120px] sm:w-24 sm:h-[144px]',
  lg: 'w-32 h-[192px] sm:w-40 sm:h-[240px]',
};

function CharacterCardFace({
  characterId,
  size = 'md',
}: {
  characterId: CharacterId;
  size?: GameCardProps['size'];
}) {
  const char = CHARACTER_MAP[characterId];

  if (char.imagePath) {
    return (
      <div className="relative w-full h-full rounded-lg sm:rounded-xl overflow-hidden bg-[#242426] border border-white/20 shadow-[0_10px_22px_rgba(0,0,0,0.75)]">
        <img
          src={char.imagePath}
          alt={char.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover select-none pointer-events-none"
          draggable={false}
        />
        {/* Subtle specular edge gloss */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-white/12 via-transparent to-black/20 pointer-events-none"
        />
      </div>
    );
  }

  // Pixel-matched custom card frame for 05_al_fursa_al_daia ("الفرصة الضائعة")
  const isMini = size === 'micro' || size === 'xs';
  const isCompact = isMini || size === 'sm' || size === 'hand';
  return (
    <div
      className={`relative w-full h-full rounded-lg sm:rounded-xl overflow-hidden bg-[#262628] border border-white/25 flex flex-col justify-between shadow-[0_10px_22px_rgba(0,0,0,0.75)] select-none ${
        isMini ? 'p-0.5' : 'p-1.5'
      }`}
    >
      {/* Top Header Row */}
      <div className="relative flex items-center justify-between gap-0.5 z-10">
        <div className="bg-[#18181b] border border-white/90 px-1 py-0.5 rounded-[2px] shadow-sm min-w-0">
          <span
            className={`font-display font-extrabold text-white block leading-none truncate ${
              size === 'micro'
                ? 'text-[5px]'
                : size === 'xs'
                  ? 'text-[6px]'
                  : isCompact
                    ? 'text-[8px]'
                    : 'text-[10px] sm:text-xs'
            }`}
          >
            {char.name}
          </span>
        </div>
        <svg
          viewBox="0 0 24 24"
          className={`${
            isMini
              ? 'w-2 h-2'
              : isCompact
                ? 'w-3 h-3'
                : 'w-4 h-4 sm:w-5 sm:h-5'
          } text-[#ED2939] shrink-0`}
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M5 4l4 3 3-3 3 3 4-3-1.5 6.5L20 15l-4-1-4 5-4-5-4 1 2.5-4.5L5 4z" />
        </svg>
      </div>

      {/* Central Artwork Frame */}
      <div
        className={`relative flex-1 rounded-[3px] border border-white/90 overflow-hidden ${
          isMini ? 'mt-0.5' : 'my-1'
        }`}
        style={{ backgroundColor: char.accentColor }}
      >
        {char.customArtPath && (
          <img
            src={char.customArtPath}
            alt={char.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top pointer-events-none"
            draggable={false}
          />
        )}
      </div>

      {/* Bottom Quote Box */}
      {!isCompact && (
        <div className="relative bg-[#18181b] border border-white/90 rounded-[3px] px-1.5 py-1 text-center">
          <span className="absolute -top-2.5 right-1 bg-zinc-200 text-zinc-900 font-bold text-[7px] px-1 rounded-[2px]">
            من الدور التالي
          </span>
          <p className="font-display font-bold text-white text-[9px] sm:text-[10px] leading-tight truncate">
            "{char.quote}"
          </p>
        </div>
      )}
    </div>
  );
}

export const GameCard: React.FC<GameCardProps> = ({
  characterId,
  faceDown = false,
  flipped = true,
  flip3D = false,
  size = 'md',
  selected = false,
  disabled = false,
  onClick,
  className = '',
  style,
  label,
}) => {
  const sizeClass = SIZE_CLASSES[size];
  const interactiveClasses = onClick
    ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ED2939]'
    : '';
  const selectedClasses = selected
    ? 'ring-2 ring-amber-400 shadow-[0_18px_36px_rgba(237,41,57,0.65)]'
    : '';

  const content = flip3D && characterId ? (
    <div className="perspective-1000 w-full h-full relative">
      {/* Mid-flip golden edge flash burst at 90 degrees */}
      {flipped && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.75 }}
          animate={{ opacity: [0, 0.95, 0], scale: [0.75, 1.35, 1.5] }}
          transition={{ duration: 0.65, times: [0, 0.48, 1], ease: 'easeOut' }}
          className="absolute inset-0 rounded-xl bg-[radial-gradient(circle,rgba(251,191,36,0.75)_0%,rgba(237,41,57,0.35)_55%,transparent_75%)] pointer-events-none z-20"
        />
      )}

      <motion.div
        className="relative w-full h-full preserve-3d"
        initial={{ rotateY: 0, scale: 1 }}
        animate={
          flipped
            ? {
                rotateY: [0, 90, 90, 180],
                scale: [1, 1.14, 1.16, 1],
              }
            : { rotateY: 0, scale: 1 }
        }
        transition={{
          duration: 0.68,
          times: [0, 0.38, 0.58, 1],
          ease: 'easeInOut',
        }}
      >
        {/* Back face */}
        <div className="absolute inset-0 backface-hidden rounded-lg sm:rounded-xl overflow-hidden border border-white/20 bg-[#1a1a1d] shadow-[0_12px_26px_rgba(0,0,0,0.85)]">
          <img
            src={BOARD_ASSETS.cardBack}
            alt="ظهر البطاقة"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover select-none pointer-events-none"
            draggable={false}
          />
        </div>
        {/* Front face */}
        <div className="absolute inset-0 backface-hidden rotate-y-180">
          <CharacterCardFace characterId={characterId} size={size} />
        </div>
      </motion.div>
    </div>
  ) : faceDown || !characterId ? (
    <div className="w-full h-full rounded-lg sm:rounded-xl overflow-hidden border border-white/20 bg-[#1a1a1d] shadow-[0_10px_22px_rgba(0,0,0,0.8)]">
      <img
        src={BOARD_ASSETS.cardBack}
        alt="بطاقة مقلوبة"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover select-none pointer-events-none"
        draggable={false}
      />
    </div>
  ) : (
    <CharacterCardFace characterId={characterId} size={size} />
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        style={style}
        aria-label={
          label ||
          (faceDown || !characterId
            ? 'بطاقة مقلوبة'
            : CHARACTER_MAP[characterId].name)
        }
        aria-pressed={selected}
        className={`relative shrink-0 rounded-lg sm:rounded-xl transition-all duration-200 ${sizeClass} ${interactiveClasses} ${selectedClasses} ${
          disabled ? 'opacity-55 cursor-not-allowed' : ''
        } ${className}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      style={style}
      className={`relative shrink-0 rounded-lg sm:rounded-xl transition-all duration-200 ${sizeClass} ${selectedClasses} ${className}`}
    >
      {content}
    </div>
  );
};
