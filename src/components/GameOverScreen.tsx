import React from 'react';
import { Crown, RotateCcw, Settings2, Skull } from 'lucide-react';
import { BOARD_ASSETS, CHARACTERS, CHARACTER_MAP } from '../game/characters';
import { GameOverSummary, Player } from '../game/types';
import { CharacterAvatar } from './CharacterAvatar';

interface GameOverScreenProps {
  summary: GameOverSummary;
  players: Player[];
  onPlayAgain: () => void;
  onBackToSetup: () => void;
}

export const GameOverScreen: React.FC<GameOverScreenProps> = ({
  summary,
  players,
  onPlayAgain,
  onBackToSetup,
}) => {
  const triggerPlayer = players.find((p) => p.id === summary.triggerPlayerId);
  const loserNames = summary.breakdown
    .filter((b) => b.isLoser)
    .map((b) => b.playerName)
    .join(' و ');

  const reasonText =
    summary.reason === 'FOUR_MATCHING_IN_FIELD' && summary.triggerCharacterId
      ? `جمع ${triggerPlayer?.name ?? ''} 4 نسخ متطابقة من «${
          CHARACTER_MAP[summary.triggerCharacterId].name
        }» في ساحته.`
      : `بدأ ${triggerPlayer?.name ?? ''} دوره ويده فارغة تماماً (0 أوراق).`;

  return (
    <main className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 bg-[#0e0e10]">
      <img
        src={BOARD_ASSETS.background}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="fixed inset-0 w-full h-full object-cover opacity-35 pointer-events-none select-none"
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-gradient-to-b from-black/80 via-[#0e0e10]/80 to-black/95 pointer-events-none"
      />

      <section className="relative z-10 w-full max-w-2xl rounded-3xl bg-[#141416] border border-[#ED2939]/40 shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden">
        {/* Loser Crown Banner */}
        <div className="px-6 py-6 bg-gradient-to-b from-[#ED2939]/25 to-transparent border-b border-white/10 text-center">
          <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-[#ED2939]/20 border border-[#ED2939]/50 flex items-center justify-center text-[#ED2939]">
            <Skull className="w-9 h-9" />
          </div>
          <p className="font-display font-bold text-sm text-[#ED2939] mb-1">
            الخاسر في أصدقاء السوء
          </p>
          <h1 className="font-display font-black text-3xl sm:text-4xl text-white mb-2">
            {loserNames}
          </h1>
          <p className="text-sm text-zinc-300 max-w-md mx-auto">{reasonText}</p>
        </div>

        {/* Breakdown Table */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-white">
              تفاصيل الساحات النهائية
            </h2>
            <span className="text-xs text-zinc-400">
              صاحب أكبر عدد بطاقات في الساحة هو الخاسر
            </span>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#101012]">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-white/10 text-zinc-400 text-xs">
                  <th className="py-3 px-4 font-bold">اللاعب</th>
                  <th className="py-3 px-3 font-bold text-center">في الساحة</th>
                  <th className="py-3 px-3 font-bold text-center">في اليد</th>
                  <th className="py-3 px-4 font-bold">توزيع البطاقات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                {summary.breakdown.map((row) => {
                  const collected = CHARACTERS.filter(
                    (c) => row.countsByCharacter[c.id] > 0
                  );
                  const playerObj = players.find((p) => p.id === row.playerId);
                  return (
                    <tr
                      key={row.playerId}
                      className={row.isLoser ? 'bg-[#ED2939]/12' : ''}
                    >
                      <td className="py-3 px-4 font-display font-bold text-white whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {row.isLoser ? (
                            <Crown className="w-4 h-4 text-[#ED2939] shrink-0" />
                          ) : (
                            <span className="w-4 shrink-0" aria-hidden="true" />
                          )}
                          {playerObj && (
                            <CharacterAvatar
                              characterId={playerObj.avatarCharacterId}
                              size="xs"
                              isBot={row.isBot}
                            />
                          )}
                          <span>{row.playerName}</span>
                          {row.isLoser && (
                            <span className="text-[11px] font-black text-[#ED2939]">
                              (الخاسر)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <div className="inline-flex flex-col items-center gap-1 min-w-[44px]">
                          <span className="font-display font-black text-base tabular-nums text-white leading-none">
                            {row.fieldTotal}
                          </span>
                          <div className="w-10 h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                row.isLoser ? 'bg-[#ED2939]' : 'bg-emerald-400/75'
                              }`}
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.round(
                                    (row.fieldTotal /
                                      Math.max(1, summary.breakdown[0]?.fieldTotal || 1)) *
                                      100
                                  )
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center tabular-nums text-zinc-400">
                        {row.handRemaining}
                      </td>
                      <td className="py-3 px-4 text-xs text-zinc-300">
                        {collected.length === 0 ? (
                          <span className="text-zinc-500">ساحة نظيفة (0)</span>
                        ) : (
                          <div className="flex flex-wrap gap-x-2 gap-y-1">
                            {collected.map((c) => (
                              <span key={c.id} className="whitespace-nowrap">
                                {c.name}{' '}
                                <strong className="tabular-nums text-white">
                                  ×{row.countsByCharacter[c.id]}
                                </strong>
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              data-start="true"
              onClick={onPlayAgain}
              className="flex-1 min-h-[52px] rounded-2xl btn-arcade-crimson text-white font-display font-black text-base flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-5 h-5" />
              <span>لعب مرة أخرى</span>
            </button>
            <button
              type="button"
              onClick={onBackToSetup}
              className="min-h-[52px] px-6 rounded-2xl bg-[#1c1c20] hover:bg-[#242429] border border-white/15 text-zinc-200 font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Settings2 className="w-4 h-4" />
              <span>تغيير اللاعبين</span>
            </button>
          </div>
        </div>
      </section>
    </main>
  );
};
