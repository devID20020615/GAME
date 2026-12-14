export type SquadId = 'bishal' | 'bhaskar' | 'arnab' | 'abhilash' | 'devid';

export interface SquadMember {
  id: SquadId;
  name: string;
  title: string;
  tagline: string;
  image: string;
  accentColor: string;
  ringColor: string;
  // Canvas cropping helpers so each face + iconic prop (tiara, glasses, yawn) is framed cleanly
  canvasRotateDeg: number;
  canvasCropX: number; // 0..1 focal point X in source image
  canvasCropY: number; // 0..1 focal point Y in source image
  canvasZoom: number;
  // CSS portrait framing helpers
  cssObjectPosition: string;
  cssRotateClass: string;
  // Signature gameplay superpower
  superName: string;
  superDescription: string;
  superCallout: string;
  // Comedy lines
  selectQuote: string;
  bonkQuotes: string[];
  catchQuotes: string[];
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
    tagline: 'Permanent fan speed 5. Zero stress, maximum smoke.',
    image: '/assets/aistudio/image_9ec98b96.png',
    accentColor: '#F59E0B',
    ringColor: '#FBBF24',
    canvasRotateDeg: 0,
    canvasCropX: 0.5,
    canvasCropY: 0.46,
    canvasZoom: 1.05,
    cssObjectPosition: '50% 42%',
    cssRotateClass: '',
    superName: 'Fan Speed 5 Cyclone',
    superDescription: 'Spins like a turbo ceiling fan, deflecting chappals and vacuuming every snack on screen.',
    superCallout: 'CEILING FAN SPEED FIVE!!',
    selectQuote: '"Relax bro, turn the fan up and watch."',
    bonkQuotes: [
      'BRO MY ASH FELL!',
      'WHO TOUCHED THE FAN REGULATOR?!',
      'WAIT LET ME FINISH THIS!',
      'CHILL BRO CHILL!',
    ],
    catchQuotes: ['SMOOTH.', 'ELITE CHAI.', 'PURE VIBES.'],
    bossTitle: 'Bishal Fan Overdrive',
    bossCallout: 'WHO SET THE FAN TO TURBO?!',
    roastQuotes: [
      'Bishal says: "You folded faster than my ceiling fan at midnight."',
      'Bishal says: "Bro really got clipped by a flying chappal in slow motion."',
    ],
    chaosStat: 9,
    sleepStat: 4,
    dramaStat: 7,
  },
  {
    id: 'bhaskar',
    name: 'Bhaskar',
    title: 'Mega-Yawn Siren',
    tagline: 'Can inhale an entire plate of samosas in one single yawn.',
    image: '/assets/aistudio/image_fef2984f.png',
    accentColor: '#38BDF8',
    ringColor: '#7DD3FC',
    canvasRotateDeg: 0,
    canvasCropX: 0.5,
    canvasCropY: 0.5,
    canvasZoom: 1.04,
    cssObjectPosition: '50% 48%',
    cssRotateClass: '',
    superName: 'Black-Hole Mega Yawn',
    superDescription: 'Expands to giant size and inhales every single snack while blasting hazards away with an AAAAHHHH shockwave.',
    superCallout: 'AAAAAHHHHHHH!!',
    selectQuote: '"*YAWNS AT 140 DECIBELS* Ready."',
    bonkQuotes: [
      'BRO MY GLASSES!!',
      'AAAAAHH STOP BONKING ME!',
      'I WAS JUST YAWNING!!',
      'MY BEANIE FELL OFF!',
    ],
    catchQuotes: ['CHOMP!', 'MORE SAMOSAS!', 'YAWN POWERED!'],
    bossTitle: 'Bhaskar Yawn Hurricane',
    bossCallout: 'WHO WOKE ME UP AT 3AM?!',
    roastQuotes: [
      'Bhaskar yawned so hard your high score flew out the window.',
      'Bhaskar says: "Even half-asleep in a scarf I could have dodged that."',
    ],
    chaosStat: 8,
    sleepStat: 9,
    dramaStat: 10,
  },
  {
    id: 'arnab',
    name: 'Arnab',
    title: 'Horizontal Scroll King',
    tagline: 'Has not sat upright since 2023. Permanently in bed scrolling.',
    image: '/assets/aistudio/image_a6af2aba.png',
    accentColor: '#A78BFA',
    ringColor: '#C4B5FD',
    canvasRotateDeg: 90,
    canvasCropX: 0.4,
    canvasCropY: 0.48,
    canvasZoom: 1.28,
    cssObjectPosition: '38% 48%',
    cssRotateClass: 'rotate-90 scale-[1.28]',
    superName: '5 More Minutes Time-Slow',
    superDescription: 'Flops completely sideways, slows the entire room to 35% speed, and drifts lazily to grab loot.',
    superCallout: '5 MORE MINUTES BRO...',
    selectQuote: '"Hold on let me finish this reel..."',
    bonkQuotes: [
      'BRO MY PHONE SCREEN!',
      'LET ME LIE DOWN IN PEACE!',
      'DO NOT DISTURB IS ON!',
      'I WAS JUST RESTING MY EYES!',
    ],
    catchQuotes: ['DELIVERED TO BED.', 'NO EFFORT.', 'HORIZONTAL WIN.'],
    bossTitle: 'Arnab Midnight Doomscroll',
    bossCallout: 'SENDING 47 REELS AT 2AM!',
    roastQuotes: [
      'Arnab watched you lose without even rolling over on his pillow.',
      'Arnab says: "Bro put in all that effort just to score lower than a nap."',
    ],
    chaosStat: 6,
    sleepStat: 10,
    dramaStat: 6,
  },
  {
    id: 'abhilash',
    name: 'Abhilash',
    title: 'Princess Tiara Royalty',
    tagline: 'Wears the pink-and-gold crown with zero hesitation and 100% pride.',
    image: '/assets/aistudio/image_b168c83d.png',
    accentColor: '#F472B6',
    ringColor: '#F9A8D4',
    canvasRotateDeg: 0,
    canvasCropX: 0.48,
    canvasCropY: 0.42,
    canvasZoom: 1.0,
    cssObjectPosition: '48% 22%',
    cssRotateClass: '',
    superName: 'Royal Princess Decree',
    superDescription: 'Turns every flying chappal and alarm on screen into sparkling Golden Tiaras worth triple points.',
    superCallout: 'BOW DOWN PEASANTS!!',
    selectQuote: '"Adjust the crown, peasants. Royalty has arrived."',
    bonkQuotes: [
      'NOT THE TIARA!!',
      'GUARDS! ARREST THIS BRO!',
      'YOU CROOKED MY CROWN!',
      'ROYAL DISRESPECT!',
    ],
    catchQuotes: ['FIT FOR A PRINCESS.', 'SPARKLE TAX!', 'EXQUISITE!'],
    bossTitle: 'Abhilash Royal Parade',
    bossCallout: 'PAY THE TIARA TAX NOW!',
    roastQuotes: [
      'Abhilash adjusted his pink tiara and revoked your hostel WiFi privileges.',
      'Abhilash says: "Tragic gameplay, darling. Try wearing a crown next time."',
    ],
    chaosStat: 8,
    sleepStat: 5,
    dramaStat: 10,
  },
  {
    id: 'devid',
    name: 'Devid',
    title: '3AM Orange Mastermind',
    tagline: 'Locked in under suspicious orange lighting. Definitely plotting something.',
    image: '/assets/aistudio/image_cca8b75f.png',
    accentColor: '#FB923C',
    ringColor: '#FDBA74',
    canvasRotateDeg: 0,
    canvasCropX: 0.48,
    canvasCropY: 0.52,
    canvasZoom: 1.04,
    cssObjectPosition: '48% 50%',
    cssRotateClass: '',
    superName: '3AM Laser Lock-In',
    superDescription: 'Glasses flash bright orange, firing rapid laser beams upward that vaporize every obstacle for combo points.',
    superCallout: 'HOLD ON, I AM COOKING!!',
    selectQuote: '"Wait... do not interrupt. I am cooking."',
    bonkQuotes: [
      'YOU BROKE MY FOCUS!',
      'MY GLASSES SLIPPED!',
      'BRO I ALMOST HAD THE PLAN!',
      'STOP SHAKING THE DESK!',
    ],
    catchQuotes: ['CALCULATED.', 'PURE GENIUS.', 'COOKING!'],
    bossTitle: 'Devid Masterplan Meltdown',
    bossCallout: 'STEP BACK! LET ME COOK!',
    roastQuotes: [
      'Devid stared down through his glasses and calculated a 0.00% win rate for you.',
      'Devid says: "You tried to cook and burnt the water, bro."',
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
  mode: 'havoc' | 'whack';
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
}

export function getFunnyAwardTitle(summary: GameRunSummary): {
  title: string;
  subtitle: string;
} {
  if (summary.score >= 4500) {
    return {
      title: 'Supreme Hostel Warlord',
      subtitle: 'Even Abhilash had to hand over the pink tiara after that run.',
    };
  }
  if (summary.totalBonks >= 25) {
    return {
      title: 'Certified Friend-Bonker',
      subtitle: 'Zero mercy shown to the squad. Everyone is hiding under pillows.',
    };
  }
  if (summary.maxCombo >= 15) {
    return {
      title: '3AM Samosa Menace',
      subtitle: 'Unlocked forbidden hostel combo energy that scared Devid.',
    };
  }
  if (summary.score >= 1800) {
    return {
      title: 'Midnight Maggi Champion',
      subtitle: 'Solid chaos control. Bishal approved with a slow nod.',
    };
  }
  if (summary.score >= 700) {
    return {
      title: 'Sleep-Deprived Survivor',
      subtitle: 'Kept it together slightly longer than Arnab stays upright.',
    };
  }
  return {
    title: 'Certified Chappal Magnet',
    subtitle: 'Caught more flying slippers than snacks. Classic hostel energy.',
  };
}
