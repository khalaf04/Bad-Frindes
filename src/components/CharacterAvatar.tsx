import React from 'react';
import { CHARACTER_MAP } from '../game/characters';
import { CharacterId } from '../game/types';

interface CharacterAvatarProps {
  characterId: CharacterId;
  size?: 'xs' | 'sm' | 'md';
  isBot?: boolean;
  className?: string;
}

const AVATAR_SIZES = {
  xs: 'w-6 h-6',
  sm: 'w-8 h-8 sm:w-9 sm:h-9',
  md: 'w-11 h-11',
};

export const CharacterAvatar: React.FC<CharacterAvatarProps> = ({
  characterId,
  size = 'sm',
  isBot = false,
  className = '',
}) => {
  const char = CHARACTER_MAP[characterId];
  const src = char.imagePath || char.customArtPath;

  return (
    <div
      className={`relative rounded-lg overflow-hidden border border-white/25 bg-[#1e1e22] shrink-0 shadow-inner ${AVATAR_SIZES[size]} ${className}`}
      style={{ backgroundColor: char.accentColor }}
    >
      {src && (
        <img
          src={src}
          alt={char.name}
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover pointer-events-none select-none ${
            char.imagePath ? 'scale-[1.45] object-[50%_30%]' : 'object-top scale-110'
          }`}
          draggable={false}
        />
      )}
      {isBot && (
        <span
          aria-label="بوت"
          className="absolute bottom-0 left-0 px-0.5 bg-black/85 text-[7px] font-black text-amber-300 leading-tight rounded-tr"
        >
          AI
        </span>
      )}
    </div>
  );
};
