import { CharacterId, CharacterMeta } from './types';

export const CHARACTERS: CharacterMeta[] = [
  {
    id: CharacterId.AL_FUDULI,
    order: 1,
    name: 'الفضولي',
    quote: 'أعاني من فضولي الذي يطاردني دائماً.',
    accentColor: '#F59E0B',
    imagePath: '/assets/aistudio/01_al_fuduli_2c0619e1.png',
  },
  {
    id: CharacterId.ABU_WAJHAIN,
    order: 2,
    name: 'أبو وجهين',
    quote: 'أنا الذي لا أدير اللعبة!',
    accentColor: '#D97706',
    imagePath: '/assets/aistudio/02_abu_wajhain_3650763a.png',
  },
  {
    id: CharacterId.MALIK_AL_TASEED,
    order: 3,
    name: 'ملك التصعيد',
    quote: 'أشعل ما يدور في رأسك!',
    accentColor: '#2563EB',
    imagePath: '/assets/aistudio/03_malik_al_taseed_4f4e628a.png',
  },
  {
    id: CharacterId.AL_MUTAFARRIJ,
    order: 4,
    name: 'المتفرج',
    quote: 'يا لَعيب يا لَعيب',
    accentColor: '#EA580C',
    imagePath: '/assets/aistudio/04_al_mutafarrij_f5fd6d38.png',
  },
  {
    id: CharacterId.AL_FURSA_AL_DAIA,
    order: 5,
    name: 'الفرصة الضائعة',
    quote: 'راحت علينا والفرصة طارت!',
    accentColor: '#14B8A6',
    imagePath: null,
    customArtPath: '/assets/images/al_fursa_al_daia_art_1794988371020.jpg',
  },
  {
    id: CharacterId.AL_FAYLASUFA,
    order: 6,
    name: 'الفيلسوفة',
    quote: 'كلامي للتاريخ.',
    accentColor: '#9333EA',
    imagePath: '/assets/aistudio/06_al_faylasufa_b922ec8b.png',
  },
  {
    id: CharacterId.DRAMA_QUEEN,
    order: 7,
    name: 'دراما كوين',
    quote: 'أبكي على ما مضى.',
    accentColor: '#EC4899',
    imagePath: '/assets/aistudio/07_drama_queen_731079e3.png',
  },
  {
    id: CharacterId.AL_MUTANAQQIBA,
    order: 8,
    name: 'المتنقبة',
    quote: 'لا أريد منكم شيئاً سوى الستر',
    accentColor: '#38BDF8',
    imagePath: '/assets/aistudio/08_al_mutanaqqiba_8f6c97d7.png',
  },
];

export const CHARACTER_MAP: Record<CharacterId, CharacterMeta> = CHARACTERS.reduce(
  (acc, c) => {
    acc[c.id] = c;
    return acc;
  },
  {} as Record<CharacterId, CharacterMeta>
);

export const BOARD_ASSETS = {
  background: '/assets/aistudio/playground_board_clean_64287ee3.png',
  logo: '/assets/aistudio/logo_bad_friends_c39a18c3.png',
  cardBack: '/assets/aistudio/card_back_821210fd.png',
};

export const COPIES_PER_CHARACTER = 8;
export const TOTAL_DECK_SIZE = CHARACTERS.length * COPIES_PER_CHARACTER; // 64
export const LOSS_MATCHING_FIELD_LIMIT = 4;
