import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Eye,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  chooseBotDecision,
  chooseBotPeekPass,
  chooseBotPlay,
} from '../game/botAi';
import { BOARD_ASSETS, CHARACTER_MAP } from '../game/characters';
import {
  callOutClaim,
  completePeekAndPass,
  dismissPrivacyShield,
  getEligiblePassTargets,
  getHumanCount,
  getPlayerById,
  playCardToTarget,
  resolveRevealAndAdvanceTurn,
  startPeekAndPass,
} from '../game/engine';
import { soundFx } from '../game/sound';
import { CharacterId, GameState, Player } from '../game/types';
import { ClaimPickerModal } from './ClaimPickerModal';
import { GameCard } from './GameCard';
import { PlayerSeat } from './PlayerSeat';

interface GameBoardProps {
  state: GameState;
  onUpdateState: React.Dispatch<React.SetStateAction<GameState | null>>;
  onExitToMenu: () => void;
  onOpenRules: () => void;
}

const AMBIENT_EMBERS = [
  { left: '12%', bottom: '18%', size: 4, dur: '6.8s', delay: '0s', dx: '12px', color: 'bg-amber-400/60' },
  { left: '24%', bottom: '12%', size: 3, dur: '8.2s', delay: '1.2s', dx: '-16px', color: 'bg-[#ED2939]/60' },
  { left: '38%', bottom: '22%', size: 5, dur: '7.4s', delay: '2.5s', dx: '18px', color: 'bg-amber-300/50' },
  { left: '52%', bottom: '14%', size: 3, dur: '6.5s', delay: '0.6s', dx: '-10px', color: 'bg-[#ED2939]/55' },
  { left: '66%', bottom: '20%', size: 4, dur: '7.9s', delay: '1.9s', dx: '14px', color: 'bg-amber-400/55' },
  { left: '78%', bottom: '15%', size: 3, dur: '8.8s', delay: '3.1s', dx: '-14px', color: 'bg-[#ED2939]/60' },
  { left: '88%', bottom: '24%', size: 4, dur: '7.1s', delay: '0.9s', dx: '-12px', color: 'bg-amber-300/50' },
  { left: '45%', bottom: '30%', size: 3, dur: '9.2s', delay: '4.0s', dx: '10px', color: 'bg-amber-200/45' },
];

export const GameBoard: React.FC<GameBoardProps> = ({
  state,
  onUpdateState,
  onExitToMenu,
  onOpenRules,
}) => {
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [claimModalOpen, setClaimModalOpen] = useState(false);
  const [callOutChoiceOpen, setCallOutChoiceOpen] = useState(false);
  const [revealCardFlipped, setRevealCardFlipped] = useState(false);
  const [isBoardShaking, setIsBoardShaking] = useState(false);
  const [showImpactFlash, setShowImpactFlash] = useState(false);
  const [seatHint, setSeatHint] = useState<string | null>(null);
  const [muted, setMuted] = useState(soundFx.muted);

  const humanCount = useMemo(() => getHumanCount(state.players), [state.players]);
  const primaryHuman = useMemo(
    () => state.players.find((p) => !p.isBot) ?? state.players[0],
    [state.players]
  );

  // Determine which human's perspective is shown in the bottom Hand fan
  const viewingPlayer: Player | null = useMemo(() => {
    if (humanCount === 1) {
      return primaryHuman;
    }
    if (state.privacyShieldForPlayerId) return null;
    if (state.phase === 'PLAY_AND_CLAIM') {
      const active = getPlayerById(state, state.activePlayerId);
      return active.isBot ? null : active;
    }
    if (
      (state.phase === 'TARGET_DECISION' || state.phase === 'PEEK_AND_PASS') &&
      state.pending
    ) {
      const receiver = getPlayerById(state, state.pending.receiverId);
      return receiver.isBot ? null : receiver;
    }
    return null;
  }, [humanCount, primaryHuman, state]);

  const activePlayer = getPlayerById(state, state.activePlayerId);
  const pendingSender = state.pending
    ? getPlayerById(state, state.pending.senderId)
    : null;
  const pendingReceiver = state.pending
    ? getPlayerById(state, state.pending.receiverId)
    : null;

  const eligiblePassTargets = useMemo(
    () => getEligiblePassTargets(state),
    [state]
  );
  const eligibleTargetIds = useMemo(
    () => new Set(eligiblePassTargets.map((p) => p.id)),
    [eligiblePassTargets]
  );

  // Seat ordering relative to bottom player
  const bottomPlayer = viewingPlayer ?? primaryHuman;
  const otherPlayers = useMemo(() => {
    const idx = state.players.findIndex((p) => p.id === bottomPlayer.id);
    if (idx === -1) return state.players;
    return [
      ...state.players.slice(idx + 1),
      ...state.players.slice(0, idx),
    ];
  }, [state.players, bottomPlayer.id]);

  // Split opponents into Left / Top / Right on desktop (`md:`)
  const { leftOpponents, topOpponents, rightOpponents } = useMemo(() => {
    if (otherPlayers.length <= 3) {
      return {
        leftOpponents: [] as Player[],
        topOpponents: otherPlayers,
        rightOpponents: [] as Player[],
      };
    }
    if (otherPlayers.length === 4) {
      return {
        leftOpponents: [otherPlayers[0]],
        topOpponents: [otherPlayers[1], otherPlayers[2]],
        rightOpponents: [otherPlayers[3]],
      };
    }
    return {
      leftOpponents: [otherPlayers[0]],
      topOpponents: otherPlayers.slice(1, otherPlayers.length - 1),
      rightOpponents: [otherPlayers[otherPlayers.length - 1]],
    };
  }, [otherPlayers]);

  // Reset local step selections when phase or turn changes
  useEffect(() => {
    setSelectedCardId(null);
    setSelectedTargetId(null);
    setClaimModalOpen(false);
    setCallOutChoiceOpen(false);
    setSeatHint(null);
  }, [state.phase, state.turnNumber, state.pending?.receiverId, state.pending?.passCount]);

  // Trigger dramatic two-stage 3D flip + penalty slam shake & impact flash on REVEAL_PENALTY
  useEffect(() => {
    if (state.phase === 'REVEAL_PENALTY' && state.revealOutcome) {
      setRevealCardFlipped(false);
      setIsBoardShaking(false);
      setShowImpactFlash(false);
      soundFx.playCardFlip();

      const flipTimer = window.setTimeout(() => {
        setRevealCardFlipped(true);
      }, 120);

      let clearShakeTimer: number | undefined;
      // Impact slam coincides with Stage 2 reveal snap (~620ms)
      const impactTimer = window.setTimeout(() => {
        setIsBoardShaking(true);
        setShowImpactFlash(true);
        clearShakeTimer = window.setTimeout(() => setIsBoardShaking(false), 420);
        if (state.revealOutcome?.guesserCorrect) {
          soundFx.playCorrectCall();
        } else {
          soundFx.playWrongCall();
        }
      }, 620);

      return () => {
        window.clearTimeout(flipTimer);
        window.clearTimeout(impactTimer);
        if (clearShakeTimer) window.clearTimeout(clearShakeTimer);
      };
    }
    setRevealCardFlipped(false);
    setIsBoardShaking(false);
    setShowImpactFlash(false);
  }, [state.phase, state.revealOutcome]);

  // Smart AI Bot automation loop
  useEffect(() => {
    if (state.privacyShieldForPlayerId) return;
    if (state.phase === 'GAME_OVER') return;

    let timer: number | undefined;

    if (state.phase === 'PLAY_AND_CLAIM' && activePlayer.isBot) {
      timer = window.setTimeout(() => {
        onUpdateState((prev) => {
          if (!prev || prev.phase !== 'PLAY_AND_CLAIM') return prev;
          const bot = getPlayerById(prev, prev.activePlayerId);
          if (!bot.isBot) return prev;
          const choice = chooseBotPlay(prev);
          soundFx.playCardSlide();
          return playCardToTarget(
            prev,
            choice.cardId,
            choice.targetPlayerId,
            choice.claimedCharacter
          );
        });
      }, 850);
    } else if (
      state.phase === 'TARGET_DECISION' &&
      pendingReceiver &&
      pendingReceiver.isBot
    ) {
      timer = window.setTimeout(() => {
        onUpdateState((prev) => {
          if (!prev || prev.phase !== 'TARGET_DECISION' || !prev.pending) return prev;
          const rec = getPlayerById(prev, prev.pending.receiverId);
          if (!rec.isBot) return prev;
          const decision = chooseBotDecision(prev);
          if (decision.action === 'PEEK_AND_PASS') {
            soundFx.playPeek();
            return startPeekAndPass(prev);
          }
          return callOutClaim(prev, decision.guessTrue);
        });
      }, 950);
    } else if (
      state.phase === 'PEEK_AND_PASS' &&
      pendingReceiver &&
      pendingReceiver.isBot
    ) {
      timer = window.setTimeout(() => {
        onUpdateState((prev) => {
          if (!prev || prev.phase !== 'PEEK_AND_PASS' || !prev.pending) return prev;
          const rec = getPlayerById(prev, prev.pending.receiverId);
          if (!rec.isBot) return prev;
          const passChoice = chooseBotPeekPass(prev);
          soundFx.playCardSlide();
          return completePeekAndPass(
            prev,
            passChoice.nextTargetId,
            passChoice.newClaim
          );
        });
      }, 850);
    } else if (state.phase === 'REVEAL_PENALTY' && state.revealOutcome) {
      const sender = getPlayerById(state, state.revealOutcome.senderId);
      const receiver = getPlayerById(state, state.revealOutcome.receiverId);
      // Auto-advance bot-vs-bot reveals; wait for human tap when a human participated
      if (sender.isBot && receiver.isBot) {
        timer = window.setTimeout(() => {
          onUpdateState((prev) => {
            if (!prev || prev.phase !== 'REVEAL_PENALTY') return prev;
            const next = resolveRevealAndAdvanceTurn(prev);
            if (next.phase === 'GAME_OVER') {
              soundFx.playGameOver();
            }
            return next;
          });
        }, 2000);
      }
    }

    return () => {
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, [
    state.phase,
    state.privacyShieldForPlayerId,
    state.turnNumber,
    state.pending,
    state.revealOutcome,
    activePlayer.isBot,
    pendingReceiver,
    onUpdateState,
  ]);

  const toggleMute = () => {
    soundFx.muted = !muted;
    setMuted(soundFx.muted);
  };

  const canHumanPlayStep1 =
    !state.privacyShieldForPlayerId &&
    state.phase === 'PLAY_AND_CLAIM' &&
    !activePlayer.isBot;

  const canHumanDecideStep2 =
    !state.privacyShieldForPlayerId &&
    state.phase === 'TARGET_DECISION' &&
    Boolean(pendingReceiver && !pendingReceiver.isBot);

  const canHumanPeekPass =
    !state.privacyShieldForPlayerId &&
    state.phase === 'PEEK_AND_PASS' &&
    Boolean(pendingReceiver && !pendingReceiver.isBot);

  const selectedCard = useMemo(
    () => viewingPlayer?.hand.find((c) => c.id === selectedCardId) ?? null,
    [viewingPlayer, selectedCardId]
  );

  const handleSelectCard = (cardId: string) => {
    if (!canHumanPlayStep1) return;
    soundFx.playCardSelect();
    setSeatHint(null);
    setSelectedCardId((prev) => (prev === cardId ? null : cardId));
  };

  const handleSelectTarget = (targetId: string) => {
    if (canHumanPlayStep1) {
      if (!selectedCardId) return;
      soundFx.playCardSelect();
      setSelectedTargetId(targetId);
      setClaimModalOpen(true);
    } else if (canHumanPeekPass) {
      if (!eligibleTargetIds.has(targetId)) return;
      soundFx.playCardSelect();
      setSelectedTargetId(targetId);
      setClaimModalOpen(true);
    }
  };

  const handleConfirmClaim = (claimedChar: CharacterId) => {
    if (!selectedTargetId) return;
    if (canHumanPlayStep1 && selectedCardId) {
      soundFx.playCardSlide();
      onUpdateState((prev) =>
        prev
          ? playCardToTarget(prev, selectedCardId, selectedTargetId, claimedChar)
          : prev
      );
      setClaimModalOpen(false);
    } else if (canHumanPeekPass) {
      soundFx.playCardSlide();
      onUpdateState((prev) =>
        prev
          ? completePeekAndPass(prev, selectedTargetId, claimedChar)
          : prev
      );
      setClaimModalOpen(false);
    }
  };

  const handleStartPeek = () => {
    if (!canHumanDecideStep2 || eligiblePassTargets.length === 0) return;
    soundFx.playPeek();
    onUpdateState((prev) => (prev ? startPeekAndPass(prev) : prev));
  };

  const handleCallOut = (guessTrue: boolean) => {
    if (!canHumanDecideStep2) return;
    onUpdateState((prev) => (prev ? callOutClaim(prev, guessTrue) : prev));
  };

  const handleContinueAfterReveal = () => {
    soundFx.playCardSelect();
    onUpdateState((prev) => {
      if (!prev || prev.phase !== 'REVEAL_PENALTY') return prev;
      const next = resolveRevealAndAdvanceTurn(prev);
      if (next.phase === 'GAME_OVER') {
        soundFx.playGameOver();
      }
      return next;
    });
  };

  // Keyboard polish: Escape cancels ClaimPickerModal or Call Out sub-choice; Enter/Space advances REVEAL_PENALTY
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (claimModalOpen) {
          e.preventDefault();
          setClaimModalOpen(false);
          setSelectedTargetId(null);
          return;
        }
        if (callOutChoiceOpen) {
          e.preventDefault();
          setCallOutChoiceOpen(false);
          return;
        }
      }
      if (
        (e.key === 'Enter' || e.key === ' ') &&
        state.phase === 'REVEAL_PENALTY' &&
        !state.privacyShieldForPlayerId &&
        !document.querySelector('[role="dialog"]')
      ) {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'BUTTON') return;
        e.preventDefault();
        soundFx.playCardSelect();
        onUpdateState((prev) => {
          if (!prev || prev.phase !== 'REVEAL_PENALTY') return prev;
          const next = resolveRevealAndAdvanceTurn(prev);
          if (next.phase === 'GAME_OVER') {
            soundFx.playGameOver();
          }
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    claimModalOpen,
    callOutChoiceOpen,
    state.phase,
    state.privacyShieldForPlayerId,
    onUpdateState,
  ]);

  const handleInactiveSeatTap = (player: Player) => {
    if (canHumanPlayStep1 && !selectedCardId) {
      soundFx.playCardSelect();
      setSeatHint(`اختر بطاقة من يدك أولاً قبل التمرير إلى ${player.name}`);
    }
  };

  const renderSeat = (player: Player, layout: 'top' | 'side') => {
    const isStep1Target = canHumanPlayStep1 && Boolean(selectedCardId);
    const isPeekTarget = canHumanPeekPass;
    const isSelectable = isStep1Target || isPeekTarget;
    const isDisabled = isPeekTarget && !eligibleTargetIds.has(player.id);
    return (
      <PlayerSeat
        key={player.id}
        player={player}
        layout={layout}
        isActiveTurn={state.activePlayerId === player.id}
        isPendingSender={state.pending?.senderId === player.id}
        isPendingReceiver={state.pending?.receiverId === player.id}
        isSelectableTarget={isSelectable}
        isSelectedTarget={selectedTargetId === player.id}
        isDisabledTarget={isDisabled}
        disabledReason={isDisabled ? 'شاهدها' : undefined}
        dense={otherPlayers.length >= 5}
        onSelectTarget={() => handleSelectTarget(player.id)}
        onInactiveTap={
          canHumanPlayStep1 && !selectedCardId
            ? () => handleInactiveSeatTap(player)
            : undefined
        }
      />
    );
  };

  const mobileGridClass =
    otherPlayers.length === 2
      ? 'grid-cols-2'
      : otherPlayers.length === 3
        ? 'grid-cols-3'
        : otherPlayers.length <= 4
          ? 'grid-cols-2'
          : 'grid-cols-3';

  const desktopTopGridClass =
    topOpponents.length <= 2
      ? 'md:grid-cols-2'
      : topOpponents.length === 3
        ? 'md:grid-cols-3'
        : 'md:grid-cols-4';

  const bottomFieldEntries = Object.entries(
    bottomPlayer.field.reduce<Record<string, number>>((acc, c) => {
      acc[c.characterId] = (acc[c.characterId] || 0) + 1;
      return acc;
    }, {})
  );

  const shieldPlayer = state.privacyShieldForPlayerId
    ? getPlayerById(state, state.privacyShieldForPlayerId)
    : null;

  const isBottomPlayerActive = state.activePlayerId === bottomPlayer.id;

  return (
    <div className="relative h-[100dvh] w-full flex flex-col justify-between bg-[#08080a] overflow-hidden select-none">
      {/* Skip to content link for accessibility */}
      <a href="#main-board" className="sr-only">
        تخطّي إلى لوحة اللعب
      </a>

      {/* ARIA live region for screen reader announcements */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {state.lastActionText}
      </div>

      {/* Atmospheric Studio Radial Glow */}
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-[radial-gradient(ellipse_at_50%_42%,rgba(237,41,57,0.22),rgba(245,158,11,0.06)_40%,transparent_72%)] pointer-events-none"
      />

      {/* Subtle Ambient Floating Dust / Ember Particles */}
      <div aria-hidden="true" className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        {AMBIENT_EMBERS.map((mote, i) => (
          <span
            key={i}
            style={
              {
                left: mote.left,
                bottom: mote.bottom,
                width: `${mote.size}px`,
                height: `${mote.size}px`,
                '--ember-dx': mote.dx,
                '--ember-dur': mote.dur,
                '--ember-delay': mote.delay,
              } as React.CSSProperties
            }
            className={`absolute rounded-full blur-[0.5px] ember-particle ${mote.color}`}
          />
        ))}
      </div>

      {/* Slim Top HUD Bar (44px) */}
      <header className="relative z-20 h-11 px-2.5 sm:px-5 flex items-center justify-between gap-2 shrink-0 bg-[#111114]/95 border-b border-white/10 shadow-[0_6px_20px_rgba(0,0,0,0.65)]">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onExitToMenu}
            aria-label="العودة للقائمة"
            className="min-w-[36px] min-h-[36px] rounded-lg bg-[#1c1c21] border border-white/15 text-zinc-200 hover:text-white shadow-inner flex items-center justify-center active:scale-95 transition-transform"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-1.5 min-w-0 text-xs sm:text-sm font-display font-black truncate">
            <span className="text-zinc-400">الدور الحالي:</span>
            <span className="text-amber-300 drop-shadow-[0_0_8px_rgba(245,158,11,0.45)] truncate">
              {activePlayer.name}
            </span>
            <span className="text-zinc-600 hidden sm:inline">·</span>
            <span className="text-zinc-400 tabular-nums hidden sm:inline">
              جولة {state.turnNumber}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
            className="min-w-[36px] min-h-[36px] rounded-lg bg-[#1c1c21] border border-white/15 text-zinc-300 hover:text-white shadow-inner flex items-center justify-center active:scale-95 transition-transform"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-zinc-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            )}
          </button>
          <button
            type="button"
            onClick={onOpenRules}
            aria-label="عرض قوانين اللعبة"
            className="min-w-[36px] min-h-[36px] rounded-lg bg-[#1c1c21] border border-white/15 text-zinc-300 hover:text-white shadow-inner flex items-center justify-center active:scale-95 transition-transform"
          >
            <BookOpen className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Framed Tabletop Board (with camera micro-shake on penalty slam) */}
      <main
        id="main-board"
        className={`relative z-10 flex-1 min-h-0 flex flex-col justify-between p-1.5 sm:p-3 max-w-6xl w-full mx-auto ${
          isBoardShaking ? 'animate-board-shake' : ''
        }`}
      >
        {/* Physical Crimson-Framed Board Surface */}
        <div className="relative flex-1 min-h-0 rounded-2xl sm:rounded-3xl border-[4px] sm:border-[6px] border-[#b91c28] shadow-[0_22px_55px_rgba(0,0,0,0.92),inset_0_0_40px_rgba(0,0,0,0.75)] overflow-hidden flex flex-col justify-between bg-[#141416]">
          {/* Uploaded Playground Board Background */}
          <img
            src={BOARD_ASSETS.background}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />

          {/* Center Radial Spotlight Vignette illuminating the active play zone */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,214,150,0.08)_0%,rgba(15,15,18,0.22)_46%,rgba(0,0,0,0.68)_100%)] pointer-events-none"
          />

          {/* Crimson Impact Flash on Penalty Slam */}
          {showImpactFlash && (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,transparent_35%,rgba(237,41,57,0.55)_100%)] animate-impact-flash pointer-events-none z-30"
            />
          )}

          {/* Inner White Board Hairline */}
          <div
            aria-hidden="true"
            className="absolute inset-1.5 sm:inset-2 rounded-xl sm:rounded-2xl border border-white/25 pointer-events-none"
          />

          {/* Board Content Layer */}
          <div className="relative z-10 flex-1 min-h-0 flex flex-col justify-between p-2 sm:p-3.5 gap-1.5">
            {/* Mobile Opponents Perimeter */}
            <section
              aria-label="مقاعد الخصوم"
              className={`grid ${mobileGridClass} gap-1.5 md:hidden shrink-0`}
            >
              {otherPlayers.map((p) => renderSeat(p, 'top'))}
            </section>

            {/* Desktop Top Opponents Row */}
            <section
              aria-label="مقاعد الخصوم العلوية"
              className={`hidden md:grid ${desktopTopGridClass} gap-2.5 max-w-4xl w-full mx-auto shrink-0`}
            >
              {topOpponents.map((p) => renderSeat(p, 'top'))}
            </section>

            {/* Middle Row: Desktop Left Seat + Center Mat Arena + Desktop Right Seat */}
            <div className="flex-1 min-h-0 flex items-center justify-between gap-2.5">
              {/* Desktop Left Opponent */}
              {leftOpponents.length > 0 && (
                <div className="hidden md:flex flex-col gap-2 w-52 shrink-0">
                  {leftOpponents.map((p) => renderSeat(p, 'side'))}
                </div>
              )}

              {/* Center Tabletop Arena */}
              <section
                aria-label="منطقة اللعب الوسطى"
                className="flex-1 min-w-0 h-full flex flex-col items-center justify-center gap-2 px-1"
              >
                {/* Live Action Narrative Banner */}
                <div className="px-3.5 py-1 rounded-xl bg-black/75 border border-white/15 shadow-[0_6px_16px_rgba(0,0,0,0.65)] text-center max-w-md">
                  <p className="text-[11px] sm:text-xs font-bold text-zinc-100 leading-snug">
                    {seatHint || state.lastActionText}
                  </p>
                </div>

                {/* Step 1 Prompt (Human Active) */}
                {state.phase === 'PLAY_AND_CLAIM' && canHumanPlayStep1 && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-2xl bg-[#141418]/92 border border-white/15 px-4 py-2.5 text-center max-w-sm shadow-[0_14px_32px_rgba(0,0,0,0.8)]"
                  >
                    {!selectedCard ? (
                      <p className="font-display font-extrabold text-xs sm:text-sm text-white">
                        اختر ورقة من يدك في الأسفل لتمريرها
                      </p>
                    ) : (
                      <div className="space-y-2">
                        <p className="font-display font-black text-xs sm:text-sm text-amber-300">
                          مرّر «{CHARACTER_MAP[selectedCard.characterId].name}» إلى:
                        </p>
                        <div className="flex flex-wrap justify-center gap-1.5">
                          {otherPlayers.map((op) => (
                            <button
                              key={op.id}
                              type="button"
                              onClick={() => handleSelectTarget(op.id)}
                              className="min-h-[36px] px-3 py-1 rounded-xl btn-arcade-crimson text-white font-display font-black text-[11px]"
                            >
                              تمرير إلى {op.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}

                {/* Step 1 (Bot Thinking) */}
                {state.phase === 'PLAY_AND_CLAIM' && activePlayer.isBot && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="rounded-2xl bg-[#141418]/92 border border-white/15 px-4 py-2.5 flex items-center gap-3 shadow-[0_14px_30px_rgba(0,0,0,0.8)]"
                  >
                    <GameCard faceDown size="xs" />
                    <span className="font-display font-extrabold text-xs sm:text-sm text-white">
                      {activePlayer.name} يختار ورقة...
                    </span>
                  </motion.div>
                )}

                {/* Step 2: Target Decision with Curved Flight Arc + Beveled Arcade Buttons */}
                <AnimatePresence mode="wait">
                  {state.phase === 'TARGET_DECISION' &&
                    state.pending &&
                    pendingReceiver && (
                      <motion.div
                        key={`flight-${state.pending.senderId}-${state.pending.receiverId}-${state.pending.passCount}`}
                        initial={{ opacity: 0, scale: 0.88, y: -16 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.94 }}
                        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                        className="w-full max-w-md rounded-2xl bg-[#141418]/95 border border-white/15 p-3 sm:p-4 shadow-[0_20px_45px_rgba(0,0,0,0.88)] space-y-3"
                      >
                        <div className="flex items-center gap-3">
                          {/* Curved-arc flying card with glowing crimson trail */}
                          <motion.div
                            initial={{ x: 56, y: -34, rotate: 16, scale: 0.72, opacity: 0.5 }}
                            animate={{
                              x: [56, 20, 0],
                              y: [-34, -18, 0],
                              rotate: [16, 6, 0],
                              scale: [0.72, 1.06, 1],
                              opacity: 1,
                            }}
                            transition={{
                              type: 'spring',
                              stiffness: 260,
                              damping: 20,
                            }}
                            className="relative shrink-0"
                          >
                            <div
                              aria-hidden="true"
                              className="absolute -inset-1.5 rounded-xl bg-gradient-to-tr from-[#ED2939]/40 to-amber-400/20 blur-md pointer-events-none"
                            />
                            <div className="relative">
                              <GameCard faceDown size="xs" />
                            </div>
                          </motion.div>

                          <div className="flex-1 min-w-0 text-right">
                            <p className="text-[11px] text-zinc-400">
                              من <strong className="text-white">{pendingSender?.name}</strong>{' '}
                              إلى{' '}
                              <strong className="text-amber-300">{pendingReceiver.name}</strong>
                            </p>
                            <p className="font-display font-black text-base sm:text-xl text-white truncate">
                              الادعاء: «{CHARACTER_MAP[state.pending.claimedCharacter].name}»
                            </p>
                            <p className="text-[10px] text-zinc-400">
                              {eligiblePassTargets.length > 0
                                ? `متاح التمرير إلى ${eligiblePassTargets.length} لاعب`
                                : 'شاهدها الجميع — يلزم الكشف'}
                            </p>
                          </div>

                          <GameCard
                            characterId={state.pending.claimedCharacter}
                            size="micro"
                            className="opacity-95 shrink-0"
                          />
                        </div>

                        {canHumanDecideStep2 ? (
                          !callOutChoiceOpen ? (
                            <div className="grid grid-cols-2 gap-2.5">
                              <button
                                type="button"
                                onClick={() => {
                                  soundFx.playCardSelect();
                                  setCallOutChoiceOpen(true);
                                }}
                                className="min-h-[46px] px-3 rounded-xl btn-arcade-crimson text-white font-display font-black text-xs sm:text-sm"
                              >
                                كشف الحقيقة
                              </button>
                              <button
                                type="button"
                                onClick={handleStartPeek}
                                disabled={eligiblePassTargets.length === 0}
                                className={`min-h-[46px] px-3 rounded-xl font-display font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 ${
                                  eligiblePassTargets.length === 0
                                    ? 'bg-zinc-900 border border-white/10 text-zinc-500 cursor-not-allowed'
                                    : 'btn-arcade-emerald text-white'
                                }`}
                              >
                                <Eye className="w-4 h-4 shrink-0" />
                                <span>بصّ ومرّر</span>
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-[11px] font-bold text-zinc-200">
                                  هل {pendingSender?.name} صادق أم كذاب؟
                                </p>
                                <button
                                  type="button"
                                  onClick={() => setCallOutChoiceOpen(false)}
                                  className="px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-bold text-zinc-300 hover:text-white transition-colors"
                                >
                                  رجوع
                                </button>
                              </div>
                              <div className="grid grid-cols-2 gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => handleCallOut(true)}
                                  className="min-h-[46px] rounded-xl btn-arcade-emerald text-white font-display font-black text-sm flex items-center justify-center gap-1.5"
                                >
                                  <Check className="w-4 h-4" />
                                  <span>صادق</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCallOut(false)}
                                  className="min-h-[46px] rounded-xl btn-arcade-crimson text-white font-display font-black text-sm flex items-center justify-center gap-1.5"
                                >
                                  <X className="w-4 h-4" />
                                  <span>كذاب</span>
                                </button>
                              </div>
                            </div>
                          )
                        ) : (
                          <p className="text-[11px] font-bold text-amber-300 text-center">
                            {pendingReceiver.name} يقرّر الآن...
                          </p>
                        )}
                      </motion.div>
                    )}
                </AnimatePresence>

                {/* Step 2B: Bot Peeking Status on Mat */}
                {state.phase === 'PEEK_AND_PASS' &&
                  state.pending &&
                  pendingReceiver &&
                  !canHumanPeekPass && (
                    <div className="w-full max-w-md rounded-2xl bg-[#141418]/95 border border-emerald-500/60 p-3 shadow-2xl text-center">
                      <p className="text-xs font-bold text-emerald-300 py-1.5">
                        {pendingReceiver.name} يختلس النظر ويمرر الورقة...
                      </p>
                    </div>
                  )}

                {/* Step 3: Two-Stage 3D Flip Reveal + Penalty Slam + Callout Badge */}
                {state.phase === 'REVEAL_PENALTY' && state.revealOutcome && (
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                    className="relative mt-2.5 w-full max-w-md rounded-2xl bg-[#141418]/96 border border-white/20 p-3.5 sm:p-4 shadow-[0_22px_50px_rgba(0,0,0,0.92)] flex items-center gap-3.5"
                  >
                    {/* Floating Arabic Callout Badge */}
                    {revealCardFlipped && (
                      <motion.div
                        initial={{ scale: 0.4, y: 12, opacity: 0 }}
                        animate={{ scale: 1, y: 0, opacity: 1 }}
                        transition={{
                          delay: 0.45,
                          type: 'spring',
                          stiffness: 420,
                          damping: 18,
                        }}
                        className={`absolute -top-3.5 left-4 px-3 py-1 rounded-xl font-display font-black text-xs sm:text-sm shadow-lg border border-white/30 flex items-center gap-1 ${
                          state.revealOutcome.guesserCorrect
                            ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-[0_6px_18px_rgba(16,185,129,0.65)]'
                            : 'bg-gradient-to-b from-[#ff4655] to-[#be1523] text-white shadow-[0_6px_18px_rgba(237,41,57,0.75)]'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>
                          {state.revealOutcome.guesserCorrect
                            ? 'كفو! كشفته'
                            : 'أكلت المقلب!'}
                        </span>
                      </motion.div>
                    )}

                    <GameCard
                      characterId={state.revealOutcome.card.characterId}
                      flip3D
                      flipped={revealCardFlipped}
                      size="sm"
                    />

                    <div className="flex-1 min-w-0 text-right space-y-1">
                      <span
                        className={`block text-[11px] font-black ${
                          state.revealOutcome.guesserCorrect
                            ? 'text-emerald-400'
                            : 'text-[#ff4d5d]'
                        }`}
                      >
                        {state.revealOutcome.guesserCorrect
                          ? state.revealOutcome.wasActuallyTrue
                            ? 'تخمين صائب! كان صادقاً'
                            : 'خدعة مكشوفة!'
                          : 'تخمين خاطئ!'}
                      </span>
                      <h3 className="font-display font-black text-sm sm:text-lg text-white">
                        الورقة: {CHARACTER_MAP[state.revealOutcome.card.characterId].name}
                      </h3>
                      <p className="text-[11px] sm:text-xs text-zinc-300 leading-snug">
                        تسقط في ساحة{' '}
                        <strong className="text-amber-300">
                          {getPlayerById(state, state.revealOutcome.penaltyPlayerId).name}
                        </strong>
                      </p>
                      <button
                        type="button"
                        onClick={handleContinueAfterReveal}
                        className="mt-1.5 min-h-[38px] px-5 rounded-xl btn-arcade-crimson text-white font-display font-black text-xs"
                      >
                        متابعة
                      </button>
                    </div>
                  </motion.div>
                )}
              </section>

              {/* Desktop Right Opponent */}
              {rightOpponents.length > 0 && (
                <div className="hidden md:flex flex-col gap-2 w-52 shrink-0">
                  {rightOpponents.map((p) => renderSeat(p, 'side'))}
                </div>
              )}
            </div>

            {/* Bottom Player Field Stack Strip (visible when bottom player has Field cards) */}
            {bottomFieldEntries.length > 0 && (
              <div
                data-testid={`field-${bottomPlayer.id}`}
                className="mx-auto max-w-md w-full px-2.5 py-1 rounded-xl bg-black/65 border border-white/15 shadow-inner flex items-center justify-center gap-2.5 overflow-x-auto shrink-0"
              >
                <span className="text-[10px] font-bold text-zinc-400 shrink-0">
                  ساحة {bottomPlayer.name} ({bottomPlayer.field.length}):
                </span>
                {bottomFieldEntries.map(([charId, cnt]) => {
                  const offset = Math.min(cnt - 1, 3);
                  return (
                    <div key={charId} className="flex items-center gap-1.5 shrink-0">
                      <div
                        className="relative"
                        style={{ paddingLeft: `${offset * 3}px` }}
                      >
                        {Array.from({ length: offset }).map((_, lIdx) => (
                          <div
                            key={lIdx}
                            aria-hidden="true"
                            style={{
                              transform: `translate(${-(lIdx + 1) * 3}px, ${-(lIdx + 1) * 1}px)`,
                            }}
                            className="absolute inset-0 w-7 h-[42px] sm:w-9 sm:h-[54px] rounded-md bg-[#26262a] border border-white/30"
                          />
                        ))}
                        <div className="relative z-10">
                          <GameCard characterId={charId as CharacterId} size="micro" />
                        </div>
                      </div>
                      <span
                        className={`px-1 rounded text-[10px] font-black tabular-nums ${
                          cnt >= 3
                            ? 'bg-[#ED2939] text-white'
                            : 'bg-zinc-800 text-zinc-100'
                        }`}
                      >
                        ×{cnt}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Curved Overlapping Hand Fan Dock */}
        <section
          aria-label="يدك وساحتك"
          className="relative z-20 pt-1 pb-1 px-1 shrink-0"
        >
          <div className="flex items-center justify-between px-2 mb-0.5 text-[11px] font-bold">
            <div className="flex items-center gap-2">
              <span
                className={`font-display font-black ${
                  isBottomPlayerActive ? 'text-amber-300' : 'text-white'
                }`}
              >
                {viewingPlayer ? `يد ${viewingPlayer.name}` : bottomPlayer.name}
              </span>
              <span className="text-zinc-400 tabular-nums">
                ({bottomPlayer.hand.length} أوراق · ساحة {bottomPlayer.field.length})
              </span>
            </div>
            {canHumanPlayStep1 && !selectedCard && (
              <span className="text-amber-300 font-display font-black animate-pulse">
                دورك — اختر بطاقة
              </span>
            )}
          </div>

          {viewingPlayer ? (
            <div
              className={`flex items-end pt-7 pb-3 px-4 ${
                viewingPlayer.hand.length <= 9
                  ? 'justify-center overflow-visible'
                  : 'justify-start sm:justify-center overflow-x-auto'
              } ${
                viewingPlayer.hand.length >= 7
                  ? '-space-x-4 space-x-reverse sm:-space-x-2.5'
                  : '-space-x-3 space-x-reverse sm:-space-x-2.5'
              }`}
            >
              {viewingPlayer.hand.length === 0 ? (
                <p className="text-xs text-zinc-400 py-3 text-center w-full">
                  يدك فارغة حالياً
                </p>
              ) : (
                viewingPlayer.hand.map((card, index) => {
                  const total = viewingPlayer.hand.length;
                  const mid = (total - 1) / 2;
                  const offset = index - mid;
                  const maxSpread = total > 10 ? 1.5 : 2.6;
                  // Reverse angle in RTL so left-to-right visual fan curves naturally
                  const fanDeg = -offset * maxSpread;
                  const dropY = Math.min(6, Math.pow(Math.abs(offset), 1.25) * 0.5);
                  const isSelected = selectedCardId === card.id;

                  return (
                    <GameCard
                      key={card.id}
                      characterId={card.characterId}
                      size="hand"
                      selected={isSelected}
                      disabled={!canHumanPlayStep1}
                      style={{
                        transform: isSelected
                          ? 'translateY(-18px) rotate(0deg) scale(1.12)'
                          : `translateY(${dropY.toFixed(1)}px) rotate(${fanDeg.toFixed(1)}deg)`,
                        zIndex: isSelected ? 40 : index + 1,
                      }}
                      onClick={
                        canHumanPlayStep1
                          ? () => handleSelectCard(card.id)
                          : undefined
                      }
                      label={`اختيار بطاقة ${CHARACTER_MAP[card.characterId].name}`}
                    />
                  );
                })
              )}
            </div>
          ) : (
            <div className="py-4 text-center text-xs text-zinc-400 bg-[#141416]/85 rounded-xl border border-white/10">
              الأوراق مخفية حالياً للحفاظ على خصوصية اللاعبين.
            </div>
          )}
        </section>
      </main>

      {/* Suspenseful Blurred Spotlight Modal for Human "بصّ ومرّر" (Peek & Pass) */}
      {canHumanPeekPass && state.pending && pendingReceiver && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="peek-modal-title"
        >
          <motion.div
            initial={{ scale: 0.84, opacity: 0, y: 18 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            className="relative w-full max-w-sm rounded-3xl bg-[#141418] border border-emerald-400/45 p-5 text-center shadow-[0_28px_70px_rgba(0,0,0,0.95)] space-y-4 overflow-hidden"
          >
            {/* Radial Spotlight Glow behind peeked card */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-6 h-56 bg-[radial-gradient(circle,rgba(16,185,129,0.28)_0%,rgba(251,191,36,0.12)_45%,transparent_70%)] pointer-events-none"
            />

            <div className="relative z-10 space-y-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-400">
                <Eye className="w-4 h-4" />
                <span>نظرة سرية لـ {pendingReceiver.name}</span>
              </span>
              <h2
                id="peek-modal-title"
                className="font-display font-black text-xl text-white"
              >
                الحقيقة: {CHARACTER_MAP[state.pending.card.characterId].name}
              </h2>
            </div>

            <motion.div
              initial={{ y: 20, scale: 0.9, rotateY: -20 }}
              animate={{ y: 0, scale: 1, rotateY: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 20 }}
              className="relative z-10 flex justify-center py-1"
            >
              <GameCard
                characterId={state.pending.card.characterId}
                size="md"
                className="shadow-[0_22px_45px_rgba(0,0,0,0.9)] ring-2 ring-emerald-400/60"
              />
            </motion.div>

            <div className="relative z-10 space-y-2">
              <p className="text-xs font-bold text-zinc-300">
                اختر لاعباً لم يشاهد الورقة بعد لتمريرها إليه:
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {eligiblePassTargets.map((target) => {
                  const matchingCount = target.field.filter(
                    (c) => c.characterId === state.pending?.card.characterId
                  ).length;
                  return (
                    <button
                      key={target.id}
                      type="button"
                      onClick={() => handleSelectTarget(target.id)}
                      className="min-h-[46px] px-4 py-2 rounded-xl btn-arcade-emerald text-white font-display font-black text-xs sm:text-sm flex flex-col items-center leading-tight"
                    >
                      <span>مرّر إلى {target.name}</span>
                      <span className="text-[10px] font-bold text-emerald-100/90 tabular-nums mt-0.5">
                        ساحة {target.field.length}
                        {matchingCount > 0 ? ` · لديه ×${matchingCount} منها` : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Claim Picker Modal (for Step 1 or Step 2 Peek & Pass) */}
      {(selectedCard || (canHumanPeekPass && state.pending)) && selectedTargetId && (
        <ClaimPickerModal
          key={`${selectedTargetId}-${
            canHumanPeekPass && state.pending
              ? state.pending.card.id
              : selectedCard!.id
          }`}
          open={claimModalOpen}
          targetName={getPlayerById(state, selectedTargetId).name}
          actualCharacterId={
            canHumanPeekPass && state.pending
              ? state.pending.card.characterId
              : selectedCard!.characterId
          }
          title={
            canHumanPeekPass
              ? `اختر ادعاءك الجديد لـ ${getPlayerById(state, selectedTargetId).name}`
              : `ماذا تدّعي لـ ${getPlayerById(state, selectedTargetId).name}؟`
          }
          submitLabel={canHumanPeekPass ? 'تمرير الورقة مقلوبة' : 'إرسال الورقة مقلوبة'}
          onCancel={() => {
            setClaimModalOpen(false);
            setSelectedTargetId(null);
          }}
          onConfirm={handleConfirmClaim}
        />
      )}

      {/* Pass-and-Play Privacy Shield Overlay */}
      {shieldPlayer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-[#09090b]/95 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="privacy-shield-title"
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-md rounded-3xl bg-[#141418] border border-white/15 p-7 text-center shadow-[0_28px_65px_rgba(0,0,0,0.9)] space-y-5"
          >
            <img
              src={BOARD_ASSETS.logo}
              alt="أصدقاء السوء"
              referrerPolicy="no-referrer"
              className="h-16 w-auto mx-auto object-contain drop-shadow-[0_10px_25px_rgba(237,41,57,0.45)]"
            />
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#ED2939]/15 border border-[#ED2939]/40 flex items-center justify-center text-[#ED2939]">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-zinc-400 mb-1">شاشة حماية الخصوصية</p>
              <h2
                id="privacy-shield-title"
                className="font-display font-black text-2xl sm:text-3xl text-white truncate max-w-full px-4"
              >
                مرّر الجهاز إلى {shieldPlayer.name}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-400">
              تأكد من عدم نظر اللاعبين الآخرين إلى الشاشة قبل كشف أوراقك.
            </p>
            <button
              type="button"
              onClick={() => {
                soundFx.playCardSelect();
                onUpdateState((prev) => (prev ? dismissPrivacyShield(prev) : prev));
              }}
              className="w-full min-h-[52px] rounded-2xl btn-arcade-crimson text-white font-display font-black text-base"
            >
              أنا {shieldPlayer.name} — اكشف شاشتي
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
};
