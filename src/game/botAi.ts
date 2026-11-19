import { CHARACTERS, COPIES_PER_CHARACTER } from './characters';
import {
  countFieldCharacters,
  getEligiblePassTargets,
  getPlayerById,
  getTotalVisibleFieldCounts,
} from './engine';
import { CharacterId, GameState } from './types';

export interface BotPlayChoice {
  cardId: string;
  targetPlayerId: string;
  claimedCharacter: CharacterId;
}

export type BotDecisionChoice =
  | { action: 'CALL_OUT'; guessTrue: boolean }
  | { action: 'PEEK_AND_PASS' };

export interface BotPeekPassChoice {
  nextTargetId: string;
  newClaim: CharacterId;
}

function pickRandom<T>(items: T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)];
}

/**
 * Picks a character claim for a bluff, avoiding any character with 6+ visible copies in Fields.
 */
export function chooseSmartClaim(
  actualCharId: CharacterId,
  visibleFieldCounts: Record<CharacterId, number>,
  bluffRate: number,
  rng: () => number = Math.random
): CharacterId {
  const shouldBluff = rng() < bluffRate;
  if (!shouldBluff && visibleFieldCounts[actualCharId] < 6) {
    return actualCharId;
  }

  // Prefer characters with < 6 visible copies in Fields and different from actual if bluffing
  const safeBluffs = CHARACTERS.filter(
    (c) => c.id !== actualCharId && visibleFieldCounts[c.id] < 6
  );

  if (shouldBluff && safeBluffs.length > 0) {
    return pickRandom(safeBluffs, rng).id;
  }

  // If telling truth was avoided because 6+ copies are in fields, pick any < 6 character
  const anySafe = CHARACTERS.filter((c) => visibleFieldCounts[c.id] < 6);
  if (anySafe.length > 0) {
    return shouldBluff
      ? pickRandom(anySafe, rng).id
      : visibleFieldCounts[actualCharId] < 6
        ? actualCharId
        : pickRandom(anySafe, rng).id;
  }

  return actualCharId;
}

export function chooseBotPlay(
  state: GameState,
  rng: () => number = Math.random
): BotPlayChoice {
  const bot = getPlayerById(state, state.activePlayerId);
  if (bot.hand.length === 0) {
    throw new Error('Bot has no cards in hand');
  }

  const visibleFieldCounts = getTotalVisibleFieldCounts(state.players);
  const opponents = state.players.filter((p) => p.id !== bot.id);

  // Choose a card from hand; prefer playing a card the bot has duplicates of or a random card
  const chosenCard = pickRandom(bot.hand, rng);

  // Target opponent: slightly favor opponents with more cards in field or random
  const sortedOpponents = [...opponents].sort((a, b) => b.field.length - a.field.length);
  const target =
    rng() < 0.55 ? sortedOpponents[0] : pickRandom(opponents, rng);

  const claimedCharacter = chooseSmartClaim(
    chosenCard.characterId,
    visibleFieldCounts,
    0.45,
    rng
  );

  return {
    cardId: chosenCard.id,
    targetPlayerId: target.id,
    claimedCharacter,
  };
}

export function chooseBotDecision(
  state: GameState,
  rng: () => number = Math.random
): BotDecisionChoice {
  if (!state.pending) {
    throw new Error('No pending card for bot decision');
  }

  const bot = getPlayerById(state, state.pending.receiverId);
  const claim = state.pending.claimedCharacter;

  // Weigh bot's own hand + all visible Field cards
  const visibleFieldCounts = getTotalVisibleFieldCounts(state.players);
  const handCounts = countFieldCharacters(bot.hand);
  const knownClaimCopies =
    (visibleFieldCounts[claim] ?? 0) + (handCounts[claim] ?? 0);

  // Deterministic deduction: if all 8 copies are accounted for in Fields + bot's Hand, it's 100% a LIE
  if (knownClaimCopies >= COPIES_PER_CHARACTER) {
    return { action: 'CALL_OUT', guessTrue: false };
  }

  const eligibleTargets = getEligiblePassTargets(state);

  // If 6 or 7 copies are already known, calling LIE is very strong
  if (knownClaimCopies >= 6) {
    if (eligibleTargets.length > 0 && rng() < 0.15) {
      return { action: 'PEEK_AND_PASS' };
    }
    return { action: 'CALL_OUT', guessTrue: false };
  }

  // If 4 or 5 copies are known, lean toward calling LIE or peeking
  if (knownClaimCopies >= 4) {
    const roll = rng();
    if (eligibleTargets.length > 0 && roll < 0.3) {
      return { action: 'PEEK_AND_PASS' };
    }
    return { action: 'CALL_OUT', guessTrue: roll > 0.78 };
  }

  // Low known copies (0..3): bot might Peek & Pass (~32%) or weigh Truth (~55%) vs Lie
  const roll = rng();
  if (eligibleTargets.length > 0 && roll < 0.32) {
    return { action: 'PEEK_AND_PASS' };
  }

  const botFieldCounts = countFieldCharacters(bot.field);
  // If bot already has 3 of the claimed card in its Field, be slightly more cautious/inclined to peek
  if (botFieldCounts[claim] >= 3 && eligibleTargets.length > 0 && rng() < 0.6) {
    return { action: 'PEEK_AND_PASS' };
  }

  return {
    action: 'CALL_OUT',
    guessTrue: rng() < 0.55,
  };
}

export function chooseBotPeekPass(
  state: GameState,
  rng: () => number = Math.random
): BotPeekPassChoice {
  if (!state.pending) {
    throw new Error('No pending card for bot peek-pass');
  }
  const eligible = getEligiblePassTargets(state);
  if (eligible.length === 0) {
    throw new Error('No eligible pass targets available');
  }

  const visibleFieldCounts = getTotalVisibleFieldCounts(state.players);
  const nextTarget = pickRandom(eligible, rng);
  const newClaim = chooseSmartClaim(
    state.pending.card.characterId,
    visibleFieldCounts,
    0.45,
    rng
  );

  return {
    nextTargetId: nextTarget.id,
    newClaim,
  };
}
