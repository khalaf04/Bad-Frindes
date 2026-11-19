import test from 'node:test';
import assert from 'node:assert/strict';
import {
  callOutClaim,
  completePeekAndPass,
  createDeck,
  createMatch,
  getEligiblePassTargets,
  playCardToTarget,
  resolveRevealAndAdvanceTurn,
  startPeekAndPass,
} from './engine';
import { chooseBotDecision, chooseSmartClaim } from './botAi';
import { CHARACTERS } from './characters';
import { CharacterId, GameState, PlayerConfig } from './types';

function makePlayers(count: number, allHuman = false): PlayerConfig[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    name: `لاعب ${i + 1}`,
    isBot: allHuman ? false : i > 0,
  }));
}

test('createDeck produces 64 cards (8 copies of each of the 8 characters)', () => {
  const deck = createDeck();
  assert.equal(deck.length, 64);

  const counts = new Map<CharacterId, number>();
  for (const card of deck) {
    counts.set(card.characterId, (counts.get(card.characterId) ?? 0) + 1);
  }
  assert.equal(counts.size, 8);
  for (const char of CHARACTERS) {
    assert.equal(counts.get(char.id), 8);
  }
});

test('createMatch deals 64 cards evenly across 3-8 players with empty fields', () => {
  for (let count = 3; count <= 8; count++) {
    const state = createMatch(makePlayers(count));
    assert.equal(state.players.length, count);
    const totalHand = state.players.reduce((s, p) => s + p.hand.length, 0);
    assert.equal(totalHand, 64);

    const sizes = state.players.map((p) => p.hand.length);
    assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1);
    for (const p of state.players) {
      assert.equal(p.field.length, 0);
    }
  }
});

test('Step 1 -> Step 2 -> Step 3: correct guess gives penalty card to sender and sender starts next turn', () => {
  let state = createMatch(makePlayers(4, true), () => 0.42);
  const sender = state.players[0];
  const receiver = state.players[1];
  const playedCard = sender.hand[0];

  // Sender tells the truth
  state = playCardToTarget(state, playedCard.id, receiver.id, playedCard.characterId);
  assert.equal(state.phase, 'TARGET_DECISION');
  assert.equal(state.privacyShieldForPlayerId, receiver.id);
  assert.equal(state.pending?.seenByIds.length, 1);

  // Receiver guesses TRUE -> correct!
  state = callOutClaim(state, true);
  assert.equal(state.phase, 'REVEAL_PENALTY');
  assert.equal(state.revealOutcome?.guesserCorrect, true);
  assert.equal(state.revealOutcome?.penaltyPlayerId, sender.id);

  const updatedSender = state.players.find((p) => p.id === sender.id)!;
  const updatedReceiver = state.players.find((p) => p.id === receiver.id)!;
  assert.equal(updatedSender.field.length, 1);
  assert.equal(updatedReceiver.field.length, 0);

  state = resolveRevealAndAdvanceTurn(state);
  assert.equal(state.phase, 'PLAY_AND_CLAIM');
  assert.equal(state.activePlayerId, sender.id);
});

test('Step 1 -> Step 2 -> Step 3: wrong guess gives penalty card to guesser and guesser starts next turn', () => {
  let state = createMatch(makePlayers(4, false), () => 0.15);
  const sender = state.players[0];
  const receiver = state.players[1];
  const playedCard = sender.hand[0];
  const bluffChar = CHARACTERS.find((c) => c.id !== playedCard.characterId)!.id;

  // Sender bluffs
  state = playCardToTarget(state, playedCard.id, receiver.id, bluffChar);
  // Single human mode -> no privacy shield
  assert.equal(state.privacyShieldForPlayerId, null);

  // Receiver guesses TRUE -> wrong!
  state = callOutClaim(state, true);
  assert.equal(state.revealOutcome?.guesserCorrect, false);
  assert.equal(state.revealOutcome?.penaltyPlayerId, receiver.id);

  const updatedReceiver = state.players.find((p) => p.id === receiver.id)!;
  assert.equal(updatedReceiver.field.length, 1);

  state = resolveRevealAndAdvanceTurn(state);
  assert.equal(state.activePlayerId, receiver.id);
});

test('Peek & Pass disables when all other players have already seen the card', () => {
  let state = createMatch(makePlayers(3, true), () => 0.2);
  const [p1, p2, p3] = state.players;
  const card = p1.hand[0];

  // p1 plays to p2
  state = playCardToTarget(state, card.id, p2.id, card.characterId);
  assert.deepEqual(
    getEligiblePassTargets(state).map((p) => p.id),
    [p3.id]
  );

  // p2 peeks and passes to p3
  state = startPeekAndPass(state);
  assert.equal(state.phase, 'PEEK_AND_PASS');
  state = completePeekAndPass(state, p3.id, CharacterId.DRAMA_QUEEN);
  assert.equal(state.phase, 'TARGET_DECISION');

  // Now p1 and p2 have seen it, and p3 is the receiver -> 0 eligible targets!
  assert.equal(getEligiblePassTargets(state).length, 0);
  assert.throws(() => startPeekAndPass(state));
});

test('Endgame triggers on 4 matching copies in Field and crowns player with MOST Field cards as loser', () => {
  const base = createMatch(makePlayers(3));
  const [p1, p2, p3] = base.players;

  // p1 already has 3 AL_FUDULI in field, p2 has 5 mixed cards in field!
  const riggedState: GameState = {
    ...base,
    players: [
      {
        ...p1,
        field: [
          { id: 'c1', characterId: CharacterId.AL_FUDULI },
          { id: 'c2', characterId: CharacterId.AL_FUDULI },
          { id: 'c3', characterId: CharacterId.AL_FUDULI },
        ],
      },
      {
        ...p2,
        field: [
          { id: 'x1', characterId: CharacterId.ABU_WAJHAIN },
          { id: 'x2', characterId: CharacterId.ABU_WAJHAIN },
          { id: 'x3', characterId: CharacterId.DRAMA_QUEEN },
          { id: 'x4', characterId: CharacterId.DRAMA_QUEEN },
          { id: 'x5', characterId: CharacterId.AL_FAYLASUFA },
        ],
      },
      p3,
    ],
    phase: 'REVEAL_PENALTY',
    revealOutcome: {
      card: { id: 'c4', characterId: CharacterId.AL_FUDULI },
      senderId: p1.id,
      receiverId: p2.id,
      claimedCharacter: CharacterId.AL_FUDULI,
      guessedTrue: true,
      wasActuallyTrue: true,
      guesserCorrect: true,
      penaltyPlayerId: p1.id,
    },
  };

  // Add the 4th AL_FUDULI to p1's field as callOutClaim would
  riggedState.players[0].field.push(riggedState.revealOutcome!.card);

  const ended = resolveRevealAndAdvanceTurn(riggedState);
  assert.equal(ended.phase, 'GAME_OVER');
  assert.equal(ended.gameOver?.reason, 'FOUR_MATCHING_IN_FIELD');
  // p2 has 5 total cards vs p1's 4 total cards -> p2 has MOST cards in Field
  assert.deepEqual(ended.gameOver?.loserIds, [p2.id]);
});

test('Endgame triggers when a player starts their turn with 0 cards in Hand', () => {
  const base = createMatch(makePlayers(3));
  const [p1, p2, p3] = base.players;

  const riggedState: GameState = {
    ...base,
    players: [
      { ...p1, hand: [], field: [{ id: 'f1', characterId: CharacterId.AL_MUTAFARRIJ }] },
      { ...p2, field: [{ id: 'f2', characterId: CharacterId.AL_FUDULI }, { id: 'f3', characterId: CharacterId.DRAMA_QUEEN }] },
      p3,
    ],
    phase: 'REVEAL_PENALTY',
    revealOutcome: {
      card: { id: 'f1', characterId: CharacterId.AL_MUTAFARRIJ },
      senderId: p1.id,
      receiverId: p2.id,
      claimedCharacter: CharacterId.AL_MUTAFARRIJ,
      guessedTrue: true,
      wasActuallyTrue: true,
      guesserCorrect: true,
      penaltyPlayerId: p1.id,
    },
  };

  const ended = resolveRevealAndAdvanceTurn(riggedState);
  assert.equal(ended.phase, 'GAME_OVER');
  assert.equal(ended.gameOver?.reason, 'EMPTY_HAND_AT_TURN_START');
  assert.deepEqual(ended.gameOver?.loserIds, [p2.id]);
});

test('Smart AI avoids claiming characters with 6+ visible copies in Fields and calls Lie when all 8 copies are known', () => {
  const visibleFieldCounts = {} as Record<CharacterId, number>;
  for (const c of CHARACTERS) {
    visibleFieldCounts[c.id] = 0;
  }
  visibleFieldCounts[CharacterId.AL_FUDULI] = 6;

  for (let i = 0; i < 20; i++) {
    const claim = chooseSmartClaim(
      CharacterId.AL_FUDULI,
      visibleFieldCounts,
      0.0, // even when wanting to tell the truth, avoid 6+
      () => (i % 10) / 10
    );
    assert.notEqual(claim, CharacterId.AL_FUDULI);
  }

  // Bot decision when all 8 copies of claimed character are accounted for in Fields + Bot's hand
  const state = createMatch(makePlayers(3));
  state.players[0].field = Array.from({ length: 5 }, (_, idx) => ({
    id: `vf_${idx}`,
    characterId: CharacterId.DRAMA_QUEEN,
  }));
  state.players[1].hand = Array.from({ length: 3 }, (_, idx) => ({
    id: `bh_${idx}`,
    characterId: CharacterId.DRAMA_QUEEN,
  }));
  state.phase = 'TARGET_DECISION';
  state.pending = {
    card: { id: 'secret', characterId: CharacterId.AL_MUTANAQQIBA },
    senderId: state.players[0].id,
    receiverId: state.players[1].id,
    claimedCharacter: CharacterId.DRAMA_QUEEN,
    seenByIds: [state.players[0].id],
    passCount: 0,
  };

  const decision = chooseBotDecision(state, () => 0.5);
  assert.deepEqual(decision, { action: 'CALL_OUT', guessTrue: false });
});

test('Full-match simulation (3-8 players) preserves 64 cards and terminates cleanly in GAME_OVER', async () => {
  const { chooseBotPlay, chooseBotPeekPass } = await import('./botAi');
  const { dismissPrivacyShield } = await import('./engine');

  for (let count = 3; count <= 8; count++) {
    // Deterministic seeded LCG
    let seed = 1000 + count * 97;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    let state = createMatch(makePlayers(count, false), rng);
    let steps = 0;

    while (state.phase !== 'GAME_OVER' && steps < 500) {
      steps++;
      if (state.privacyShieldForPlayerId) {
        state = dismissPrivacyShield(state);
      }

      if (state.phase === 'PLAY_AND_CLAIM') {
        const play = chooseBotPlay(state, rng);
        state = playCardToTarget(state, play.cardId, play.targetPlayerId, play.claimedCharacter);
      } else if (state.phase === 'TARGET_DECISION') {
        const decision = chooseBotDecision(state, rng);
        if (decision.action === 'PEEK_AND_PASS') {
          state = startPeekAndPass(state);
        } else {
          state = callOutClaim(state, decision.guessTrue);
        }
      } else if (state.phase === 'PEEK_AND_PASS') {
        const pass = chooseBotPeekPass(state, rng);
        state = completePeekAndPass(state, pass.nextTargetId, pass.newClaim);
      } else if (state.phase === 'REVEAL_PENALTY') {
        state = resolveRevealAndAdvanceTurn(state);
      }

      const cardsInHands = state.players.reduce((sum, p) => sum + p.hand.length, 0);
      const cardsInFields = state.players.reduce((sum, p) => sum + p.field.length, 0);
      const pendingCard = state.pending ? 1 : 0;
      assert.equal(cardsInHands + cardsInFields + pendingCard, 64);
    }

    assert.equal(state.phase, 'GAME_OVER', `Match with ${count} players did not finish in 500 steps`);
    assert.ok(state.gameOver !== null);
    assert.equal(state.gameOver.breakdown.length, count);
    assert.ok(state.gameOver.loserIds.length >= 1);
  }
});

test('Pass-and-Play triggers privacy shield only when next actor is human', () => {
  const players: PlayerConfig[] = [
    { id: 'p1', name: 'سالم', isBot: false },
    { id: 'p2', name: 'نورة', isBot: false },
    { id: 'p3', name: 'الفضولي بوت', isBot: true },
  ];
  let state = createMatch(players, () => 0.3);
  assert.equal(state.privacyShieldForPlayerId, 'p1');

  // Dismiss p1 shield and play to p3 (bot) -> no shield
  const p1Card = state.players[0].hand[0];
  state = playCardToTarget(state, p1Card.id, 'p3', p1Card.characterId);
  assert.equal(state.privacyShieldForPlayerId, null);

  // Bot peeks & passes to p2 (human) -> shield activates for p2
  state = startPeekAndPass(state);
  state = completePeekAndPass(state, 'p2', CharacterId.DRAMA_QUEEN);
  assert.equal(state.privacyShieldForPlayerId, 'p2');
});

