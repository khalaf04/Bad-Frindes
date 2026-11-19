export enum CharacterId {
  AL_FUDULI = 'al_fuduli',
  ABU_WAJHAIN = 'abu_wajhain',
  MALIK_AL_TASEED = 'malik_al_taseed',
  AL_MUTAFARRIJ = 'al_mutafarrij',
  AL_FURSA_AL_DAIA = 'al_fursa_al_daia',
  AL_FAYLASUFA = 'al_faylasufa',
  DRAMA_QUEEN = 'drama_queen',
  AL_MUTANAQQIBA = 'al_mutanaqqiba',
}

export interface CharacterMeta {
  id: CharacterId;
  order: number;
  name: string;
  quote: string;
  accentColor: string;
  imagePath: string | null; // null uses custom-framed card with artwork
  customArtPath?: string;
}

export interface CardInstance {
  id: string;
  characterId: CharacterId;
}

export interface PlayerConfig {
  id: string;
  name: string;
  isBot: boolean;
  avatarCharacterId?: CharacterId;
}

export interface Player {
  id: string;
  name: string;
  isBot: boolean;
  avatarCharacterId: CharacterId;
  hand: CardInstance[];
  field: CardInstance[];
}

export interface PendingChain {
  card: CardInstance;
  senderId: string;
  receiverId: string;
  claimedCharacter: CharacterId;
  seenByIds: string[];
  passCount: number;
}

export interface RevealOutcome {
  card: CardInstance;
  senderId: string;
  receiverId: string;
  claimedCharacter: CharacterId;
  guessedTrue: boolean;
  wasActuallyTrue: boolean;
  guesserCorrect: boolean;
  penaltyPlayerId: string;
}

export type TurnPhase =
  | 'PLAY_AND_CLAIM'
  | 'TARGET_DECISION'
  | 'PEEK_AND_PASS'
  | 'REVEAL_PENALTY'
  | 'GAME_OVER';

export type EndReason =
  | 'FOUR_MATCHING_IN_FIELD'
  | 'EMPTY_HAND_AT_TURN_START';

export interface PlayerFieldBreakdown {
  playerId: string;
  playerName: string;
  isBot: boolean;
  fieldTotal: number;
  handRemaining: number;
  countsByCharacter: Record<CharacterId, number>;
  maxMatchingInField: number;
  isLoser: boolean;
}

export interface GameOverSummary {
  reason: EndReason;
  triggerPlayerId: string;
  triggerCharacterId?: CharacterId;
  loserIds: string[];
  breakdown: PlayerFieldBreakdown[];
}

export interface GameState {
  players: Player[];
  activePlayerId: string;
  phase: TurnPhase;
  pending: PendingChain | null;
  revealOutcome: RevealOutcome | null;
  gameOver: GameOverSummary | null;
  turnNumber: number;
  privacyShieldForPlayerId: string | null;
  lastActionText: string;
}
