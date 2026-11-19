import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  Lock,
  Play,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { BOARD_ASSETS, CHARACTERS } from '../game/characters';
import { CharacterId, PlayerConfig } from '../game/types';
import { CharacterAvatar } from './CharacterAvatar';

interface SetupScreenProps {
  initialPlayers?: PlayerConfig[];
  onBack: () => void;
  onStartMatch: (players: PlayerConfig[]) => void;
}

const DEFAULT_BOT_PRESETS: { name: string; avatar: CharacterId }[] = [
  { name: 'الفضولي', avatar: CharacterId.AL_FUDULI },
  { name: 'أبو وجهين', avatar: CharacterId.ABU_WAJHAIN },
  { name: 'ملك التصعيد', avatar: CharacterId.MALIK_AL_TASEED },
  { name: 'الفيلسوفة', avatar: CharacterId.AL_FAYLASUFA },
  { name: 'دراما كوين', avatar: CharacterId.DRAMA_QUEEN },
  { name: 'المتفرج', avatar: CharacterId.AL_MUTAFARRIJ },
  { name: 'المتنقبة', avatar: CharacterId.AL_MUTANAQQIBA },
];

const DEFAULT_HUMAN_NAMES = [
  'سالم',
  'نورة',
  'فيصل',
  'ريم',
  'خالد',
  'مها',
  'طلال',
  'شهد',
];

export const SetupScreen: React.FC<SetupScreenProps> = ({
  initialPlayers,
  onBack,
  onStartMatch,
}) => {
  const [playStyle, setPlayStyle] = useState<'SOLO_BOTS' | 'PASS_AND_PLAY'>(() => {
    if (initialPlayers) {
      const humans = initialPlayers.filter((p) => !p.isBot).length;
      return humans > 1 ? 'PASS_AND_PLAY' : 'SOLO_BOTS';
    }
    return 'SOLO_BOTS';
  });

  const [playerCount, setPlayerCount] = useState<number>(
    initialPlayers?.length ?? 4
  );

  const [configs, setConfigs] = useState<PlayerConfig[]>(() => {
    if (initialPlayers && initialPlayers.length >= 3) {
      return initialPlayers;
    }
    return [
      { id: 'p1', name: 'أنت', isBot: false, avatarCharacterId: CharacterId.AL_MUTAFARRIJ },
      { id: 'p2', name: DEFAULT_BOT_PRESETS[0].name, isBot: true, avatarCharacterId: DEFAULT_BOT_PRESETS[0].avatar },
      { id: 'p3', name: DEFAULT_BOT_PRESETS[1].name, isBot: true, avatarCharacterId: DEFAULT_BOT_PRESETS[1].avatar },
      { id: 'p4', name: DEFAULT_BOT_PRESETS[2].name, isBot: true, avatarCharacterId: DEFAULT_BOT_PRESETS[2].avatar },
    ];
  });

  const syncCountAndStyle = (
    nextCount: number,
    nextStyle: 'SOLO_BOTS' | 'PASS_AND_PLAY'
  ) => {
    const switchedToPassAndPlay =
      nextStyle === 'PASS_AND_PLAY' && playStyle !== 'PASS_AND_PLAY';
    setPlayerCount(nextCount);
    setPlayStyle(nextStyle);
    setConfigs((prev) => {
      const list: PlayerConfig[] = [];
      for (let i = 0; i < nextCount; i++) {
        const existing = prev[i];
        if (nextStyle === 'SOLO_BOTS') {
          if (i === 0) {
            list.push({
              id: 'p1',
              name: existing && !existing.isBot ? existing.name : 'أنت',
              isBot: false,
              avatarCharacterId: existing?.avatarCharacterId ?? CharacterId.AL_MUTAFARRIJ,
            });
          } else {
            const preset = DEFAULT_BOT_PRESETS[(i - 1) % DEFAULT_BOT_PRESETS.length];
            list.push({
              id: `p${i + 1}`,
              name: existing && existing.isBot ? existing.name : preset.name,
              isBot: true,
              avatarCharacterId: preset.avatar,
            });
          }
        } else {
          const keepExistingHuman = existing && !switchedToPassAndPlay;
          list.push({
            id: `p${i + 1}`,
            name:
              existing && !existing.isBot
                ? existing.name === 'أنت'
                  ? DEFAULT_HUMAN_NAMES[0]
                  : existing.name
                : DEFAULT_HUMAN_NAMES[i % DEFAULT_HUMAN_NAMES.length],
            isBot: keepExistingHuman ? existing.isBot : false,
            avatarCharacterId:
              existing?.avatarCharacterId ?? CHARACTERS[i % CHARACTERS.length].id,
          });
        }
      }
      // Ensure at least 1 human player exists in Pass & Play
      if (nextStyle === 'PASS_AND_PLAY' && list.every((p) => p.isBot)) {
        list[0].isBot = false;
      }
      return list;
    });
  };

  const handleNameChange = (index: number, value: string) => {
    setConfigs((prev) =>
      prev.map((p, i) => (i === index ? { ...p, name: value } : p))
    );
  };

  const handleToggleBot = (index: number) => {
    if (playStyle === 'SOLO_BOTS') return;
    setConfigs((prev) => {
      const next = prev.map((p, i) =>
        i === index ? { ...p, isBot: !p.isBot } : p
      );
      // Keep at least 1 human player
      if (next.every((p) => p.isBot)) return prev;
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sanitized = configs.slice(0, playerCount).map((p, i) => ({
      ...p,
      name: p.name.trim() || `لاعب ${i + 1}`,
    }));
    onStartMatch(sanitized);
  };

  return (
    <main className="relative min-h-screen w-full flex flex-col items-center justify-center p-4 sm:p-6 bg-[#0e0e10]">
      <img
        src={BOARD_ASSETS.background}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="fixed inset-0 w-full h-full object-cover opacity-35 pointer-events-none select-none"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-gradient-to-b from-black/80 via-[#0e0e10]/70 to-black/90 pointer-events-none"
      />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-2xl rounded-3xl bg-[#141416] border border-white/12 shadow-2xl overflow-hidden"
      >
        {/* Header with Logo */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#101012]">
          <button
            type="button"
            onClick={onBack}
            aria-label="العودة للشاشة الرئيسية"
            className="min-h-[44px] px-3 rounded-xl text-zinc-300 hover:text-white hover:bg-white/10 flex items-center gap-1.5 text-sm font-bold transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>رجوع</span>
          </button>

          <div className="flex items-center gap-2.5">
            <img
              src={BOARD_ASSETS.logo}
              alt="أصدقاء السوء"
              referrerPolicy="no-referrer"
              className="h-9 w-auto object-contain"
            />
            <h1 className="font-display font-black text-lg sm:text-xl text-white">
              إعداد المباراة
            </h1>
          </div>

          <div className="w-16" aria-hidden="true" />
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* Mode Selector: Easy vs Pro (Locked) */}
          <section className="space-y-2.5">
            <h2 className="font-display font-bold text-sm text-zinc-300">
              اختر طور اللعب
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed="true"
                className="text-right p-4 rounded-2xl bg-[#1c1c20] border-2 border-[#ED2939] shadow-[0_0_20px_rgba(237,41,57,0.18)] transition-all"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-display font-black text-base text-white">
                    الطور السهل (Easy Mode)
                  </span>
                  <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  القوانين الكلاسيكية: خداع، كشف الحقيقة، وبصّ ومرّر بدون قدرات خاصة.
                </p>
              </button>

              <div
                aria-disabled="true"
                className="text-right p-4 rounded-2xl bg-[#111113] border border-white/10 opacity-65 select-none cursor-not-allowed"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-display font-bold text-base text-zinc-300">
                    الطور الاحترافي (Pro Mode)
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 text-amber-300 text-xs font-bold">
                    <Lock className="w-3.5 h-3.5" />
                    قريباً
                  </span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  تفعيل قدرات الشخصيات الخاصة والتأثيرات التكتيكية في التحديث القادم.
                </p>
              </div>
            </div>
          </section>

          {/* Play Style & Player Count */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <span className="block font-display font-bold text-sm text-zinc-300">
                نمط اللاعبين
              </span>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0e0e10] border border-white/10">
                <button
                  type="button"
                  onClick={() => syncCountAndStyle(playerCount, 'SOLO_BOTS')}
                  className={`min-h-[44px] px-3 py-2 rounded-lg font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    playStyle === 'SOLO_BOTS'
                      ? 'bg-[#ED2939] text-white shadow'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Bot className="w-4 h-4 shrink-0" />
                  <span>ضد البوتات</span>
                </button>
                <button
                  type="button"
                  onClick={() => syncCountAndStyle(playerCount, 'PASS_AND_PLAY')}
                  className={`min-h-[44px] px-3 py-2 rounded-lg font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    playStyle === 'PASS_AND_PLAY'
                      ? 'bg-[#ED2939] text-white shadow'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Users className="w-4 h-4 shrink-0" />
                  <span>تمرير الجهاز</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <span className="block font-display font-bold text-sm text-zinc-300">
                عدد اللاعبين (3 إلى 8)
              </span>
              <div className="grid grid-cols-6 gap-1.5">
                {[3, 4, 5, 6, 7, 8].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => syncCountAndStyle(num, playStyle)}
                    className={`min-h-[44px] rounded-xl font-display font-black text-base tabular-nums border transition-colors ${
                      playerCount === num
                        ? 'bg-[#ED2939] border-[#ED2939] text-white'
                        : 'bg-[#1a1a1d] border-white/10 text-zinc-300 hover:border-white/25'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Players List */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-sm text-zinc-300">
                قائمة المقاعد ({playerCount})
              </h2>
              <span className="text-xs text-zinc-400">
                {playStyle === 'PASS_AND_PLAY'
                  ? 'شاشة خصوصية تلقائية بين أدوار البشر'
                  : 'أنت ضد ذكاء اصطناعي يتجنب الأوراق المكشوفة'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-0.5">
              {configs.slice(0, playerCount).map((player, idx) => (
                <div
                  key={player.id}
                  className="flex items-center gap-2 p-2 rounded-xl bg-[#1a1a1d] border border-white/10"
                >
                  <CharacterAvatar
                    characterId={
                      player.avatarCharacterId ?? CHARACTERS[idx % CHARACTERS.length].id
                    }
                    size="xs"
                    isBot={player.isBot}
                  />
                  <label className="sr-only" htmlFor={`player-name-${player.id}`}>
                    اسم اللاعب {idx + 1}
                  </label>
                  <input
                    id={`player-name-${player.id}`}
                    type="text"
                    maxLength={18}
                    value={player.name}
                    onChange={(e) => handleNameChange(idx, e.target.value)}
                    className="flex-1 min-w-0 bg-transparent px-2.5 py-1.5 text-sm font-bold text-white focus:outline-none focus:ring-1 focus:ring-[#ED2939] rounded-lg"
                    placeholder={`لاعب ${idx + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() => handleToggleBot(idx)}
                    disabled={playStyle === 'SOLO_BOTS'}
                    aria-label={
                      player.isBot
                        ? `تحويل ${player.name} إلى لاعب بشري`
                        : `تحويل ${player.name} إلى بوت`
                    }
                    className={`min-h-[38px] px-2.5 rounded-lg text-xs font-bold flex items-center gap-1 shrink-0 transition-colors ${
                      player.isBot
                        ? 'bg-zinc-800 text-zinc-300'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    } ${playStyle === 'SOLO_BOTS' ? 'opacity-80 cursor-default' : 'hover:brightness-110'}`}
                  >
                    {player.isBot ? (
                      <>
                        <Bot className="w-3.5 h-3.5" />
                        <span>بوت</span>
                      </>
                    ) : (
                      <>
                        <User className="w-3.5 h-3.5" />
                        <span>بشري</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </section>

          <button
            type="submit"
            data-start="true"
            className="w-full min-h-[54px] rounded-2xl btn-arcade-crimson text-white font-display font-black text-lg flex items-center justify-center gap-2.5"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>بدء المباراة</span>
          </button>
        </div>
      </form>
    </main>
  );
};
