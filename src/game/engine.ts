import {
  CHARACTERS,
  CHARACTER_MAP,
  COPIES_PER_CHARACTER,
  LOSS_MATCHING_FIELD_LIMIT,
} from './characters';
import {
  CardInstance,
  CharacterId,
  EndReason,
  GameOverSummary,
  GameState,
  Player,
  PlayerConfig,
  PlayerFieldBreakdown,
} from './types';

export function createDeck(): CardInstance[] {
  const deck: CardInstance[] = [];
  for (const char of CHARACTERS) {
    for (let copy = 1; copy <= COPIES_PER_CHARACTER; copy++) {
      deck.push({
        id: `${char.id}_${copy}`,
        characterId: char.id,
      });
    }
  }
  return deck;
}

export function shuffleDeck<T>(
  items: T[],
  rng: () => number = Math.random
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getHumanCount(players: Pick<Player, 'isBot'>[]): number {
  return players.filter((p) => !p.isBot).length;
}

export function createMatch(
  configs: PlayerConfig[],
  rng: () => number = Math.random
): GameState {
  if (configs.length < 3 || configs.length > 8) {
    throw new Error('عدد اللاعبين يجب أن يكون بين 3 و 8 لاعبين.');
  }

  const shuffled = shuffleDeck(createDeck(), rng);
  const players: Player[] = configs.map((cfg, idx) => ({
    id: cfg.id,
    name: cfg.name.trim() || 'لاعب',
    isBot: cfg.isBot,
    avatarCharacterId:
      cfg.avatarCharacterId ?? CHARACTERS[idx % CHARACTERS.length].id,
    hand: [],
    field: [],
  }));

  // Deal all 64 cards evenly round-robin
  shuffled.forEach((card, index) => {
    const recipient = players[index % players.length];
    recipient.hand.push(card);
  });

  // Sort each player's initial hand by character order for effortless readability
  for (const p of players) {
    p.hand.sort(
      (a, b) =>
        CHARACTER_MAP[a.characterId].order - CHARACTER_MAP[b.characterId].order
    );
  }

  const firstPlayer = players[0];
  const needsShield = getHumanCount(players) > 1 && !firstPlayer.isBot;

  return {
    players,
    activePlayerId: firstPlayer.id,
    phase: 'PLAY_AND_CLAIM',
    pending: null,
    revealOutcome: null,
    gameOver: null,
    turnNumber: 1,
    privacyShieldForPlayerId: needsShield ? firstPlayer.id : null,
    lastActionText: `بدأت المباراة! دور ${firstPlayer.name} للعب ورقة.`,
  };
}

export function getPlayerById(state: GameState, playerId: string): Player {
  const found = state.players.find((p) => p.id === playerId);
  if (!found) {
    throw new Error(`Player not found: ${playerId}`);
  }
  return found;
}

export function countFieldCharacters(field: CardInstance[]): Record<CharacterId, number> {
  const counts = {} as Record<CharacterId, number>;
  for (const char of CHARACTERS) {
    counts[char.id] = 0;
  }
  for (const card of field) {
    counts[card.characterId] = (counts[card.characterId] ?? 0) + 1;
  }
  return counts;
}

export function getTotalVisibleFieldCounts(players: Player[]): Record<CharacterId, number> {
  const totals = {} as Record<CharacterId, number>;
  for (const char of CHARACTERS) {
    totals[char.id] = 0;
  }
  for (const p of players) {
    for (const card of p.field) {
      totals[card.characterId] = (totals[card.characterId] ?? 0) + 1;
    }
  }
  return totals;
}

export function getEligiblePassTargets(state: GameState): Player[] {
  if (!state.pending) return [];
  const { seenByIds, receiverId } = state.pending;
  return state.players.filter(
    (p) => p.id !== receiverId && !seenByIds.includes(p.id)
  );
}

export function dismissPrivacyShield(state: GameState): GameState {
  if (!state.privacyShieldForPlayerId) return state;
  return {
    ...state,
    privacyShieldForPlayerId: null,
  };
}

export function playCardToTarget(
  state: GameState,
  cardId: string,
  targetPlayerId: string,
  claimedCharacter: CharacterId
): GameState {
  if (state.phase !== 'PLAY_AND_CLAIM') {
    throw new Error('Cannot play card outside PLAY_AND_CLAIM phase');
  }
  if (targetPlayerId === state.activePlayerId) {
    throw new Error('Cannot pass a card to yourself');
  }

  const activePlayer = getPlayerById(state, state.activePlayerId);
  const targetPlayer = getPlayerById(state, targetPlayerId);
  const cardIndex = activePlayer.hand.findIndex((c) => c.id === cardId);
  if (cardIndex === -1) {
    throw new Error('Selected card not found in active player hand');
  }

  const card = activePlayer.hand[cardIndex];
  const updatedPlayers = state.players.map((p) => {
    if (p.id !== activePlayer.id) return p;
    return {
      ...p,
      hand: p.hand.filter((c) => c.id !== cardId),
    };
  });

  const needsShield = getHumanCount(updatedPlayers) > 1 && !targetPlayer.isBot;
  const claimName = CHARACTER_MAP[claimedCharacter].name;

  return {
    ...state,
    players: updatedPlayers,
    phase: 'TARGET_DECISION',
    pending: {
      card,
      senderId: activePlayer.id,
      receiverId: targetPlayer.id,
      claimedCharacter,
      seenByIds: [activePlayer.id],
      passCount: 0,
    },
    revealOutcome: null,
    privacyShieldForPlayerId: needsShield ? targetPlayer.id : null,
    lastActionText: `مرّر ${activePlayer.name} ورقة إلى ${targetPlayer.name} وادّعى أنها "${claimName}".`,
  };
}

export function startPeekAndPass(state: GameState): GameState {
  if (state.phase !== 'TARGET_DECISION' || !state.pending) {
    throw new Error('Cannot peek outside TARGET_DECISION phase');
  }
  const eligible = getEligiblePassTargets(state);
  if (eligible.length === 0) {
    throw new Error('لا يوجد لاعبون آخرون لم يشاهدوا هذه الورقة بعد');
  }

  const receiver = getPlayerById(state, state.pending.receiverId);
  return {
    ...state,
    phase: 'PEEK_AND_PASS',
    lastActionText: `${receiver.name} يختلس النظر إلى الورقة لتمريرها...`,
  };
}

export function completePeekAndPass(
  state: GameState,
  nextTargetId: string,
  newClaim: CharacterId
): GameState {
  if (state.phase !== 'PEEK_AND_PASS' || !state.pending) {
    throw new Error('Cannot complete peek and pass outside PEEK_AND_PASS phase');
  }

  const { pending } = state;
  const eligibleIds = getEligiblePassTargets(state).map((p) => p.id);
  if (!eligibleIds.includes(nextTargetId)) {
    throw new Error('Target player has already seen this card or is invalid');
  }

  const sender = getPlayerById(state, pending.receiverId);
  const nextReceiver = getPlayerById(state, nextTargetId);
  const needsShield = getHumanCount(state.players) > 1 && !nextReceiver.isBot;
  const claimName = CHARACTER_MAP[newClaim].name;

  return {
    ...state,
    phase: 'TARGET_DECISION',
    pending: {
      ...pending,
      senderId: sender.id,
      receiverId: nextReceiver.id,
      claimedCharacter: newClaim,
      seenByIds: [...pending.seenByIds, sender.id],
      passCount: pending.passCount + 1,
    },
    privacyShieldForPlayerId: needsShield ? nextReceiver.id : null,
    lastActionText: `بصّ ${sender.name} ومرّر الورقة إلى ${nextReceiver.name} مدّعياً أنها "${claimName}".`,
  };
}

export function callOutClaim(state: GameState, guessTrue: boolean): GameState {
  if (state.phase !== 'TARGET_DECISION' || !state.pending) {
    throw new Error('Cannot call out outside TARGET_DECISION phase');
  }

  const { pending } = state;
  const wasActuallyTrue = pending.card.characterId === pending.claimedCharacter;
  const guesserCorrect = guessTrue === wasActuallyTrue;
  const penaltyPlayerId = guesserCorrect ? pending.senderId : pending.receiverId;

  const updatedPlayers = state.players.map((p) => {
    if (p.id !== penaltyPlayerId) return p;
    return {
      ...p,
      field: [...p.field, pending.card],
    };
  });

  const penaltyPlayer = updatedPlayers.find((p) => p.id === penaltyPlayerId)!;
  const receiver = updatedPlayers.find((p) => p.id === pending.receiverId)!;
  const cardName = CHARACTER_MAP[pending.card.characterId].name;

  const verdictText = guesserCorrect
    ? `تخمين صائب من ${receiver.name}! الورقة "${cardName}" تعود إلى ساحة ${penaltyPlayer.name}.`
    : `تخمين خاطئ من ${receiver.name}! الورقة كانت "${cardName}" وتنضم إلى ساحته.`;

  return {
    ...state,
    players: updatedPlayers,
    phase: 'REVEAL_PENALTY',
    pending: null,
    revealOutcome: {
      card: pending.card,
      senderId: pending.senderId,
      receiverId: pending.receiverId,
      claimedCharacter: pending.claimedCharacter,
      guessedTrue: guessTrue,
      wasActuallyTrue,
      guesserCorrect,
      penaltyPlayerId,
    },
    privacyShieldForPlayerId: null,
    lastActionText: verdictText,
  };
}

export function computeGameOverSummary(
  players: Player[],
  reason: EndReason,
  triggerPlayerId: string,
  triggerCharacterId?: CharacterId
): GameOverSummary {
  const rawBreakdowns = players.map((p) => {
    const countsByCharacter = countFieldCharacters(p.field);
    const maxMatchingInField = Math.max(0, ...Object.values(countsByCharacter));
    return {
      playerId: p.id,
      playerName: p.name,
      isBot: p.isBot,
      fieldTotal: p.field.length,
      handRemaining: p.hand.length,
      countsByCharacter,
      maxMatchingInField,
    };
  });

  const maxFieldTotal = Math.max(...rawBreakdowns.map((b) => b.fieldTotal));
  const tiedAtMax = rawBreakdowns.filter((b) => b.fieldTotal === maxFieldTotal);

  let loserIds: string[];
  if (tiedAtMax.length === 1) {
    loserIds = [tiedAtMax[0].playerId];
  } else {
    // If tied in total Field count, prefer whoever reached 4 matching or highest duplicate stack
    const maxDupAmongTied = Math.max(...tiedAtMax.map((b) => b.maxMatchingInField));
    loserIds = tiedAtMax
      .filter((b) => b.maxMatchingInField === maxDupAmongTied)
      .map((b) => b.playerId);
  }

  const breakdown: PlayerFieldBreakdown[] = rawBreakdowns
    .map((b) => ({
      ...b,
      isLoser: loserIds.includes(b.playerId),
    }))
    .sort((a, b) => {
      if (b.fieldTotal !== a.fieldTotal) return b.fieldTotal - a.fieldTotal;
      return b.maxMatchingInField - a.maxMatchingInField;
    });

  return {
    reason,
    triggerPlayerId,
    triggerCharacterId,
    loserIds,
    breakdown,
  };
}

export function resolveRevealAndAdvanceTurn(state: GameState): GameState {
  if (state.phase !== 'REVEAL_PENALTY' || !state.revealOutcome) {
    throw new Error('Cannot advance turn outside REVEAL_PENALTY phase');
  }

  // Check End Trigger 1: Any player collected 4 matching copies of the same character in their Field
  for (const player of state.players) {
    const counts = countFieldCharacters(player.field);
    for (const char of CHARACTERS) {
      if (counts[char.id] >= LOSS_MATCHING_FIELD_LIMIT) {
        const gameOver = computeGameOverSummary(
          state.players,
          'FOUR_MATCHING_IN_FIELD',
          player.id,
          char.id
        );
        return {
          ...state,
          phase: 'GAME_OVER',
          revealOutcome: null,
          gameOver,
          privacyShieldForPlayerId: null,
          lastActionText: `انتهت اللعبة! ${player.name} جمع ${LOSS_MATCHING_FIELD_LIMIT} بطاقات من "${char.name}" في ساحته.`,
        };
      }
    }
  }

  // Next turn belongs to the player who received the penalty card
  const nextActivePlayer = getPlayerById(state, state.revealOutcome.penaltyPlayerId);

  // Check End Trigger 2: Next active player starts their turn with 0 cards in Hand
  if (nextActivePlayer.hand.length === 0) {
    const gameOver = computeGameOverSummary(
      state.players,
      'EMPTY_HAND_AT_TURN_START',
      nextActivePlayer.id
    );
    return {
      ...state,
      activePlayerId: nextActivePlayer.id,
      phase: 'GAME_OVER',
      revealOutcome: null,
      gameOver,
      privacyShieldForPlayerId: null,
      lastActionText: `انتهت اللعبة! حان دور ${nextActivePlayer.name} ويده فارغة (0 أوراق).`,
    };
  }

  const needsShield = getHumanCount(state.players) > 1 && !nextActivePlayer.isBot;

  return {
    ...state,
    activePlayerId: nextActivePlayer.id,
    phase: 'PLAY_AND_CLAIM',
    revealOutcome: null,
    turnNumber: state.turnNumber + 1,
    privacyShieldForPlayerId: needsShield ? nextActivePlayer.id : null,
    lastActionText: `دور ${nextActivePlayer.name} للعب ورقة جديدة.`,
  };
}
