export type SquadId = 'bishal' | 'bhaskar' | 'arnab' | 'abhilash' | 'devid';
export type Difficulty = 'normal' | 'medium' | 'hard';
export type GameMode = 'brawl' | 'havoc' | 'whack';

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  tagline: string;
  speedMult: number;
  damageMult: number;
  enemyHpMult: number;
  scoreMult: number;
  spawnMult: number;
  aiAggro: number;
}

export const DIFFICULTIES: Record<Difficulty, DifficultyConfig> = {
  normal: {
    id: 'normal',
    label: 'Normal',
    tagline: 'Chill 11PM banter',
    speedMult: 1.0,
    damageMult: 1.0,
    enemyHpMult: 1.0,
    scoreMult: 1.0,
    spawnMult: 1.0,
    aiAggro: 0.72,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    tagline: '2AM hostel beef',
    speedMult: 1.24,
    damageMult: 1.25,
    enemyHpMult: 1.28,
    scoreMult: 1.5,
    spawnMult: 1.22,
    aiAggro: 1.05,
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    tagline: '4AM full meltdown',
    speedMult: 1.52,
    damageMult: 1.55,
    enemyHpMult: 1.6,
    scoreMult: 2.2,
    spawnMult: 1.5,
    aiAggro: 1.45,
  },
};

export interface SquadMember {
  id: SquadId;
  name: string;
  title: string;
  tagline: string;
  image: string;
  accentColor: string;
  ringColor: string;
  bodyColor: string;
  // Canvas cropping helpers so each face + iconic prop (tiara, glasses, yawn) is framed cleanly
  canvasRotateDeg: number;
  canvasCropX: number;
  canvasCropY: number;
  canvasZoom: number;
  // CSS portrait framing helpers
  cssObjectPosition: string;
  cssRotateClass: string;
  // Signature firing projectile
  weaponName: string;
  weaponKind: 'smoke_rocket' | 'yawn_blast' | 'phone_bomb' | 'tiara_rang' | 'orange_laser';
  // Signature gameplay superpower
  superName: string;
  superDescription: string;
  superCallout: string;
  // Comedy & savage hostel roast lines
  selectQuote: string;
  tauntQuotes: string[];
  bonkQuotes: string[];
  catchQuotes: string[];
  koQuotes: string[];
  bossTitle: string;
  bossCallout: string;
  roastQuotes: string[];
  // Funny stats (1-10)
  chaosStat: number;
  sleepStat: number;
  dramaStat: number;
}

export const SQUAD_MEMBERS: SquadMember[] = [
  {
    id: 'bishal',
    name: 'Bishal',
    title: 'Ceiling Fan Boss',
    tagline: 'Permanent fan speed 5. Zero shame, 100% smoke-ring menace.',
    image: '/assets/aistudio/image_9ec98b96.png',
    accentColor: '#F59E0B',
    ringColor: '#FBBF24',
    bodyColor: '#D97706',
    canvasRotateDeg: 0,
    canvasCropX: 0.5,
    canvasCropY: 0.46,
    canvasZoom: 1.05,
    cssObjectPosition: '50% 42%',
    cssRotateClass: '',
    weaponName: 'Turbo Smoke Rockets',
    weaponKind: 'smoke_rocket',
    superName: 'Fan Speed 5 Cyclone',
    superDescription: 'Spins like a haunted ceiling fan, blasting flaming smoke rockets and sending flying chappals straight back.',
    superCallout: 'ABE FAN SPEED 5 PE DAAL!!',
    selectQuote: '"Chup chap side ho ja, warna fan pe latka dunga."',
    tauntQuotes: [
      'ABE SAALE LIGHTER LA!',
      'TERI SHAKAL DEKH PEHLE!',
      'CHUP KAR NAU-TANKI!',
      'MUH BAND KAR BHAU!',
    ],
    bonkQuotes: [
      'ABE MERA PUFF GIR GAYA!',
      'SAALE FAN BAND MAT KAR!',
      'BAAP SE PANGA?!',
      'KUTTE CHILL KAR THODA!',
    ],
    catchQuotes: ['KADAK MAAL.', 'FULL NASHA.', 'ELITE CHAI.'],
    koQuotes: ['SO JA BETA, TERSE NA HO PAYEGA!', 'CEILING FAN SE UDA DIYA!'],
    bossTitle: 'Bishal Fan Overdrive',
    bossCallout: 'AAJ SABKO CHAPPAL PADEGI!',
    roastQuotes: [
      'Bishal puffed once and said: "Bhai itna ganda toh Arnab neendein mein bhi nahi hagta."',
      'Bishal says: "Tu rehne de bhai, tere bas ka sirf chai garam karna hai."',
    ],
    chaosStat: 9,
    sleepStat: 4,
    dramaStat: 7,
  },
  {
    id: 'bhaskar',
    name: 'Bhaskar',
    title: 'Mega-Yawn Siren',
    tagline: 'Opens his mouth like a jet engine. Inhales snacks and insults alike.',
    image: '/assets/aistudio/image_fef2984f.png',
    accentColor: '#38BDF8',
    ringColor: '#7DD3FC',
    bodyColor: '#0284C7',
    canvasRotateDeg: 0,
    canvasCropX: 0.5,
    canvasCropY: 0.5,
    canvasZoom: 1.04,
    cssObjectPosition: '50% 48%',
    cssRotateClass: '',
    weaponName: 'Sonic Yawn Burps',
    weaponKind: 'yawn_blast',
    superName: 'Black-Hole Mega Yawn',
    superDescription: 'Expands to monster size, belches a supersonic shockwave, and swallows everything in the room.',
    superCallout: 'AAAAAHHHHHH!! BHAG SAALE!!',
    selectQuote: '"*140dB YAWN* Kisko pitna hai aaj, bol?!"',
    tauntQuotes: [
      'TERI AUKAAT SAMOSE SE KAM HAI!',
      'MUH MEIN GHUS JAUNGA ABE!',
      'CHUP HO JA CHOMU!',
      'AAAAAHHH SUNAI DE RHA HAI?!',
    ],
    bonkQuotes: [
      'ABE CHASHMA TOOT JAYEGA!',
      'SAALE JABDA HILA DIYA!',
      'KUTTE TOPI MAT GIRA!',
      'MAAR KHAYEGA TU ABHI!',
    ],
    catchQuotes: ['GULP!!', 'AUR DE BHUKKAD!', 'PET BHAR GAYA!'],
    koQuotes: ['EK YAWN MEIN DHUAAN KAR DIYA!', 'NIKAL PEHLI FURSAT MEIN!'],
    bossTitle: 'Bhaskar Yawn Hurricane',
    bossCallout: '3 BAJE KISNE UTHAYA MUJHE?!',
    roastQuotes: [
      'Bhaskar yawned so loudly your entire dignity left the hostel.',
      'Bhaskar says: "Bhai tu chappal khane ke liye hi paida hua hai kya?"',
    ],
    chaosStat: 8,
    sleepStat: 9,
    dramaStat: 10,
  },
  {
    id: 'arnab',
    name: 'Arnab',
    title: 'Horizontal Scroll King',
    tagline: 'Has not sat upright since 2023. Launches toxic 3AM reels from his mattress.',
    image: '/assets/aistudio/image_a6af2aba.png',
    accentColor: '#A78BFA',
    ringColor: '#C4B5FD',
    bodyColor: '#7C3AED',
    canvasRotateDeg: 90,
    canvasCropX: 0.4,
    canvasCropY: 0.48,
    canvasZoom: 1.28,
    cssObjectPosition: '38% 48%',
    cssRotateClass: 'rotate-90 scale-[1.28]',
    weaponName: 'Flying Phone & Pillow Bombs',
    weaponKind: 'phone_bomb',
    superName: '5 More Minutes Time-Slow',
    superDescription: 'Flops horizontally on his mattress, freezes the room to crawl speed, and spams cursed 3AM notifications.',
    superCallout: 'S**LE SONE DE NA 5 MINUTE!!',
    selectQuote: '"Bistar se hi maar dunga, uthne ki zarurat nahi."',
    tauntQuotes: [
      'TERI CRUSH NE SEEN PE CHHODA!',
      'LETE LETE HARA DUNGA TEREKO!',
      'CHUP KAR NALLE!',
      'REEL DEKH LE PEHLE!',
    ],
    bonkQuotes: [
      'ABE PHONE KA TEMPERED GLASS!',
      'SAALE TAKIYA MAT CHHEEN!',
      'NEEND KHARAB KARI TOH DEKH!',
      'BHAG YAHAN SE BSDK-ENERGY!',
    ],
    catchQuotes: ['BISTAR DELIVERY.', 'ZERO EFFORT.', 'ALSI WIN.'],
    koQuotes: ['LETE LETE PEL DIYA!', 'AB JAKE SO JA CHUP CHAP!'],
    bossTitle: 'Arnab Midnight Doomscroll',
    bossCallout: '47 CURSED REELS BHEJ RHA HU!',
    roastQuotes: [
      'Arnab watched you get destroyed without even lifting his head off the pillow.',
      'Arnab says: "Itni koshish karke bhi hug diya bhai, sharam kar le."',
    ],
    chaosStat: 6,
    sleepStat: 10,
    dramaStat: 6,
  },
  {
    id: 'abhilash',
    name: 'Abhilash',
    title: 'Princess Tiara Royalty',
    tagline: 'Wears the pink princess tiara with shameless majesty and slaps anyone who laughs.',
    image: '/assets/aistudio/image_b168c83d.png',
    accentColor: '#F472B6',
    ringColor: '#F9A8D4',
    bodyColor: '#DB2777',
    canvasRotateDeg: 0,
    canvasCropX: 0.48,
    canvasCropY: 0.42,
    canvasZoom: 1.0,
    cssObjectPosition: '48% 22%',
    cssRotateClass: '',
    weaponName: 'Pink Tiara Boomerangs',
    weaponKind: 'tiara_rang',
    superName: 'Royal Princess Decree',
    superDescription: 'Explodes the screen in shameless pink sparkles, turning hazards into Golden Tiaras and slapping everyone royally.',
    superCallout: 'GHUTNE TEK GAREEBON!!',
    selectQuote: '"Crown seedha karo be, Hostel ki Rani aa gayi."',
    tauntQuotes: [
      'GAREEB LOG DOOR RAHO!',
      'TIARA PE HASA TOH THAPPAD!',
      'AUKAAT MEIN REH PEASANT!',
      'ROYAL CHAPPAL KHAYEGA?!',
    ],
    bonkQuotes: [
      'ABE MERA PINK TIARA!!',
      'KUTTE CROWN TEDHA KAR DIYA!',
      'GUARDS! ISKO BAHAR PHENKO!',
      'BEIZZATI KAR DI SAALE NE!',
    ],
    catchQuotes: ['SHAHI MAAL.', 'SPARKLE TAX!', 'PURE ROYALTY!'],
    koQuotes: ['PRINCESS NE DHOL BAJA DIYA!', 'CROWN KO SALAAM THOK!'],
    bossTitle: 'Abhilash Royal Parade',
    bossCallout: 'TIARA TAX BHARO SAALON!',
    roastQuotes: [
      'Abhilash flipped his pink tiara and permanently banned you from the hostel group chat.',
      'Abhilash says: "Eww bro, itna ganda gameplay? Mera tiara bhi sharma gaya."',
    ],
    chaosStat: 8,
    sleepStat: 5,
    dramaStat: 10,
  },
  {
    id: 'devid',
    name: 'Devid',
    title: '3AM Orange Mastermind',
    tagline: 'Staring downward in suspicious fiery lighting. Definitely cooking illegal chaos.',
    image: '/assets/aistudio/image_cca8b75f.png',
    accentColor: '#FB923C',
    ringColor: '#FDBA74',
    bodyColor: '#EA580C',
    canvasRotateDeg: 0,
    canvasCropX: 0.48,
    canvasCropY: 0.52,
    canvasZoom: 1.04,
    cssObjectPosition: '48% 50%',
    cssRotateClass: '',
    weaponName: '3AM Orange Eye-Lasers',
    weaponKind: 'orange_laser',
    superName: '3AM Laser Lock-In',
    superDescription: 'Glasses ignite in cursed orange glow, firing twin rapid-fire beams that roast everything on screen.',
    superCallout: 'RUK SAALE, ABHI COOK KARTA HU!!',
    selectQuote: '"Dimag mat chaat, 3 baje ka masterplan load ho raha hai."',
    tauntQuotes: [
      'TERI KUNDLI MEIN PITAI LIKHI HAI!',
      'CHUP KAR GADHE, COOK KARNE DE!',
      'ZERO IQ MOVE THA YE!',
      'SYSTEM HANG KAR DUNGA TERA!',
    ],
    bonkQuotes: [
      'ABE FOCUS TOD DIYA SAALE!',
      'CHASHMA KHISAK GAYA KUTTE!',
      'PLAN FLOP KARWA DIYA!',
      'TERI TOH KHATAM HAI AB!',
    ],
    catchQuotes: ['CALCULATED.', 'FULL SYSTEM.', 'COOKING!'],
    koQuotes: ['OVERCOOK KAR DIYA TEREKO!', '1000 IQ SE PEL DIYA!'],
    bossTitle: 'Devid Masterplan Meltdown',
    bossCallout: 'HATT SAAMNE SE, COOK HO RHA HAI!',
    roastQuotes: [
      'Devid adjusted his orange-lit glasses and calculated a 0.00% chance of you ever winning.',
      'Devid says: "Tu cook karne gaya tha, khud roast hoke aa gaya bhai."',
    ],
    chaosStat: 10,
    sleepStat: 3,
    dramaStat: 8,
  },
];

export const SQUAD_BY_ID: Record<SquadId, SquadMember> = SQUAD_MEMBERS.reduce(
  (acc, member) => {
    acc[member.id] = member;
    return acc;
  },
  {} as Record<SquadId, SquadMember>
);

export interface GameRunSummary {
  mode: GameMode;
  difficulty: Difficulty;
  heroId: SquadId;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  maxCombo: number;
  snacksCollected: number;
  totalBonks: number;
  bonksByFriend: Record<SquadId, number>;
  survivalSeconds: number;
  nemesisId: SquadId;
  victory?: boolean;
  roundsWon?: number;
}

export function getFunnyAwardTitle(summary: GameRunSummary): {
  title: string;
  subtitle: string;
} {
  if (summary.mode === 'brawl' && summary.victory) {
    return {
      title: 'Undisputed Hostel Don',
      subtitle: `Beat up all 4 roommates on ${DIFFICULTIES[summary.difficulty].label} mode and stole Abhilash's pink tiara.`,
    };
  }
  if (summary.score >= 5500) {
    return {
      title: 'Supreme 3AM Hostel Menace',
      subtitle: 'Even the warden locked his door after witnessing that absolute chaos.',
    };
  }
  if (summary.totalBonks >= 25) {
    return {
      title: 'Certified Squad Pelu',
      subtitle: 'Zero mercy shown. The whole hostel group chat is crying right now.',
    };
  }
  if (summary.maxCombo >= 15) {
    return {
      title: 'Uncensored Combo Machine',
      subtitle: 'Devid stared through his orange glasses in genuine fear.',
    };
  }
  if (summary.score >= 2000) {
    return {
      title: 'Midnight Maggi Legend',
      subtitle: 'Respectable violence. Bishal gave a slow ceiling-fan nod.',
    };
  }
  if (summary.score >= 800) {
    return {
      title: 'Half-Awake Roommate',
      subtitle: 'Lasted slightly longer than Arnab can sit upright.',
    };
  }
  return {
    title: 'Certified Chappal Magnet',
    subtitle: 'Ate more flying slippers than samosas. Classic hostel embarrassment.',
  };
}
