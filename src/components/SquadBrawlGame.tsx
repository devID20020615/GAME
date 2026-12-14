import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Flame,
  Footprints,
  Hand,
  Megaphone,
  Pause,
  Play,
  RotateCcw,
  Zap,
} from 'lucide-react';
import {
  DIFFICULTIES,
  Difficulty,
  GameRunSummary,
  SQUAD_BY_ID,
  SQUAD_MEMBERS,
  SquadId,
  SquadMember,
} from '../data/squad';
import { soundFX } from '../utils/sound';
import { FaceAvatar } from './FaceAvatar';

interface SquadBrawlGameProps {
  heroId: SquadId;
  difficulty: Difficulty;
  bestScore: number;
  onGameOver: (summary: GameRunSummary) => void;
  onExitToMenu: () => void;
}

const W = 960;
const H = 540;
const GROUND_Y = 472;
const HEAD_R = 36;
const BODY_H = 54;

interface Fighter {
  id: SquadId;
  x: number;
  y: number; // feet Y
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  rage: number;
  slapTimer: number;
  slapCooldown: number;
  fireCooldown: number;
  kickTimer: number;
  kickCooldown: number;
  hitFlash: number;
  invuln: number;
  scaleX: number;
  scaleY: number;
  rapidFireTimer: number;
  shieldCharges: number;
  ko: boolean;
  koAngle: number;
  walkPhase: number;
}

interface BrawlProjectile {
  id: number;
  owner: 'player' | 'enemy';
  kind: SquadMember['weaponKind'] | 'chappal' | 'fart_cloud';
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  damage: number;
  rot: number;
  color: string;
  life: number;
}

interface ArenaPickup {
  id: number;
  kind: 'chili' | 'chai' | 'fart_bomb' | 'bucket';
  x: number;
  y: number;
  vy: number;
  r: number;
  life: number;
}

interface BrawlBubble {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  isSpeech?: boolean;
}

interface BrawlParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawFighter(
  ctx: CanvasRenderingContext2D,
  f: Fighter,
  member: SquadMember,
  img: HTMLImageElement | undefined,
  time: number
) {
  ctx.save();
  ctx.translate(f.x, f.y);

  // Ground shadow
  const shadowScale = Math.max(0.4, 1 - (GROUND_Y - f.y) / 260);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, GROUND_Y - f.y + 4, 34 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // KO flop rotation
  if (f.ko) {
    ctx.rotate(f.koAngle);
  }

  ctx.scale(f.scaleX, f.scaleY);

  const legSwing = Math.sin(f.walkPhase) * 14;
  const hipY = -24;
  const shoulderY = -BODY_H;
  const headY = -BODY_H - HEAD_R + 6;

  // Steel Bucket Shield bubble
  if (f.shieldCharges > 0) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.85)';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -BODY_H - 12, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Rapid-Fire Chili Flame aura
  if (f.rapidFireTimer > 0) {
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -BODY_H - 10, 56 + Math.sin(time * 18) * 4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Legs
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, hipY);
  ctx.lineTo(-10 - legSwing, 0);
  ctx.moveTo(7, hipY);
  ctx.lineTo(10 + legSwing, 0);
  ctx.stroke();

  // Flying Chappal Dropkick leg + slipper!
  if (f.kickTimer > 0) {
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, hipY);
    ctx.lineTo(f.facing * 56, hipY - 8);
    ctx.stroke();

    // Giant flying rubber chappal on foot
    ctx.save();
    ctx.translate(f.facing * 62, hipY - 10);
    ctx.rotate(f.facing * 0.4);
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, -16, -9, 32, 18, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Cartoon Hoodie / Hostel T-shirt torso
  ctx.fillStyle = f.hitFlash > 0 ? '#FDA4AF' : member.bodyColor;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, -18, shoulderY, 36, 36, 10);
  ctx.fill();
  ctx.stroke();

  // Back arm
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(-f.facing * 14, shoulderY + 10);
  ctx.lineTo(-f.facing * 26, shoulderY + 26);
  ctx.stroke();

  // Front arm (Giant Slap Hand when slapping!)
  if (f.slapTimer > 0) {
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(f.facing * 12, shoulderY + 10);
    ctx.lineTo(f.facing * 66, shoulderY + 4);
    ctx.stroke();

    // Oversized cartoon THAPPAD palm
    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(f.facing * 72, shoulderY + 3, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#F1F5F9';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(f.facing * 14, shoulderY + 10);
    ctx.lineTo(f.facing * 28, shoulderY + 22);
    ctx.stroke();
  }

  // Giant Expressive Real Face Bobblehead
  ctx.save();
  ctx.translate(0, headY);
  const headTilt = Math.sin(time * 7 + (f.facing > 0 ? 0 : 2)) * 0.06;
  ctx.rotate(headTilt);

  // Outer sticker ring
  ctx.fillStyle = f.hitFlash > 0 ? '#F43F5E' : '#F8FAFC';
  ctx.beginPath();
  ctx.arc(0, 0, HEAD_R + 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = member.accentColor;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, HEAD_R + 1.5, 0, Math.PI * 2);
  ctx.stroke();

  // Clipped face image
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, HEAD_R, 0, Math.PI * 2);
  ctx.clip();
  if (img && img.complete && img.naturalWidth > 0) {
    ctx.rotate((member.canvasRotateDeg * Math.PI) / 180);
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const minSide = Math.min(iw, ih);
    const drawSize = HEAD_R * 2 * member.canvasZoom;
    const scale = drawSize / minSide;
    const dw = iw * scale;
    const dh = ih * scale;
    const ox = -(member.canvasCropX - 0.5) * dw;
    const oy = -(member.canvasCropY - 0.5) * dh;
    ctx.drawImage(img, -dw / 2 + ox, -dh / 2 + oy, dw, dh);
  } else {
    ctx.fillStyle = member.accentColor;
    ctx.fillRect(-HEAD_R, -HEAD_R, HEAD_R * 2, HEAD_R * 2);
  }
  if (f.hitFlash > 0) {
    ctx.fillStyle = 'rgba(244, 63, 94, 0.38)';
    ctx.fillRect(-HEAD_R, -HEAD_R, HEAD_R * 2, HEAD_R * 2);
  }
  ctx.restore();

  // Dizzy stars on KO
  if (f.ko) {
    for (let i = 0; i < 3; i++) {
      const a = time * 8 + (i * Math.PI * 2) / 3;
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 32, -HEAD_R - 10 + Math.sin(a) * 8, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  ctx.restore();
}

function drawProjectile(ctx: CanvasRenderingContext2D, p: BrawlProjectile) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);

  if (p.kind === 'smoke_rocket') {
    // Bishal's flaming smoke rocket
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, -18, -6, 32, 12, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(14, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(16, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'yawn_blast') {
    // Bhaskar's sonic mega-yawn shockwave
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, p.r, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.stroke();
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-6, 0, p.r * 0.65, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();
  } else if (p.kind === 'phone_bomb') {
    // Arnab's spinning smartphone
    ctx.fillStyle = '#F1F5F9';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, -10, -16, 20, 32, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8B5CF6';
    ctx.fillRect(-7, -11, 14, 21);
  } else if (p.kind === 'tiara_rang') {
    // Abhilash's spinning pink-gem tiara boomerang
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#A16207';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, 8);
    ctx.lineTo(-12, -8);
    ctx.lineTo(0, -14);
    ctx.lineTo(12, -8);
    ctx.lineTo(16, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EC4899';
    ctx.beginPath();
    ctx.arc(0, -3, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'orange_laser') {
    // Devid's 3AM fiery orange laser bolt
    ctx.fillStyle = '#FB923C';
    drawRoundedRect(ctx, -20, -5, 40, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    drawRoundedRect(ctx, -14, -2.5, 28, 5, 2.5);
    ctx.fill();
  } else if (p.kind === 'fart_cloud') {
    ctx.fillStyle = 'rgba(132, 204, 22, 0.72)';
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, Math.PI * 2);
    ctx.arc(-14, -8, p.r * 0.65, 0, Math.PI * 2);
    ctx.arc(14, 6, p.r * 0.7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Classic Flying Chappal
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, -16, -9, 32, 18, 9);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function SquadBrawlGame({
  heroId,
  difficulty,
  bestScore,
  onGameOver,
  onExitToMenu,
}: SquadBrawlGameProps) {
  const hero = SQUAD_BY_ID[heroId];
  const diffCfg = DIFFICULTIES[difficulty];
  const ladder = useMemo(
    () => SQUAD_MEMBERS.filter((m) => m.id !== heroId).map((m) => m.id),
    [heroId]
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<Partial<Record<SquadId, HTMLImageElement>>>({});
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  const [hud, setHud] = useState({
    round: 1,
    totalRounds: ladder.length,
    enemyId: ladder[0],
    playerHp: 120,
    playerMaxHp: 120,
    enemyHp: Math.round(110 * diffCfg.enemyHpMult),
    enemyMaxHp: Math.round(110 * diffCfg.enemyHpMult),
    rage: 25,
    score: 0,
    combo: 0,
    bannerText: `ROUND 1: ${hero.name.toUpperCase()} VS ${SQUAD_BY_ID[ladder[0]].name.toUpperCase()}`,
    rapidFire: false,
    shield: false,
  });

  const makeFighter = useCallback(
    (id: SquadId, isPlayer: boolean, roundIndex: number): Fighter => {
      const baseHp = isPlayer
        ? 125
        : Math.round((105 + roundIndex * 16) * diffCfg.enemyHpMult);
      return {
        id,
        x: isPlayer ? 210 : W - 210,
        y: GROUND_Y,
        vx: 0,
        vy: 0,
        facing: isPlayer ? 1 : -1,
        hp: baseHp,
        maxHp: baseHp,
        rage: isPlayer ? 25 : 0,
        slapTimer: 0,
        slapCooldown: 0,
        fireCooldown: 0,
        kickTimer: 0,
        kickCooldown: 0,
        hitFlash: 0,
        invuln: 0,
        scaleX: 1,
        scaleY: 1,
        rapidFireTimer: 0,
        shieldCharges: 0,
        ko: false,
        koAngle: 0,
        walkPhase: 0,
      };
    },
    [diffCfg.enemyHpMult]
  );

  const stateRef = useRef({
    running: true,
    nextId: 1,
    time: 0,
    roundIndex: 0,
    roundTransitionTimer: 0,
    bannerText: '',
    bannerTimer: 2.2,
    score: 0,
    combo: 0,
    maxCombo: 0,
    snacksCollected: 0,
    totalBonks: 0,
    bonksByFriend: {
      bishal: 0,
      bhaskar: 0,
      arnab: 0,
      abhilash: 0,
      devid: 0,
    } as Record<SquadId, number>,
    shakeTimer: 0,
    shakeMag: 0,
    player: makeFighter(heroId, true, 0),
    enemy: makeFighter(ladder[0], false, 0),
    projectiles: [] as BrawlProjectile[],
    pickups: [] as ArenaPickup[],
    bubbles: [] as BrawlBubble[],
    particles: [] as BrawlParticle[],
    pickupTimer: 4.5,
    aiDecisionTimer: 0.4,
    aiMoveDir: 0,
    keys: { left: false, right: false, fire: false },
  });

  const resetGauntlet = useCallback(() => {
    const firstEnemy = ladder[0];
    stateRef.current = {
      running: true,
      nextId: 1,
      time: 0,
      roundIndex: 0,
      roundTransitionTimer: 0,
      bannerText: `ROUND 1 · VS ${SQUAD_BY_ID[firstEnemy].name.toUpperCase()}`,
      bannerTimer: 2.2,
      score: 0,
      combo: 0,
      maxCombo: 0,
      snacksCollected: 0,
      totalBonks: 0,
      bonksByFriend: {
        bishal: 0,
        bhaskar: 0,
        arnab: 0,
        abhilash: 0,
        devid: 0,
      },
      shakeTimer: 0,
      shakeMag: 0,
      player: makeFighter(heroId, true, 0),
      enemy: makeFighter(firstEnemy, false, 0),
      projectiles: [],
      pickups: [],
      bubbles: [
        {
          id: 90001,
          x: 210,
          y: GROUND_Y - 125,
          vy: -14,
          text: pickRandom(hero.tauntQuotes),
          color: hero.accentColor,
          life: 1.9,
          maxLife: 1.9,
          isSpeech: true,
        },
      ],
      particles: [],
      pickupTimer: 4.0,
      aiDecisionTimer: 0.45,
      aiMoveDir: 0,
      keys: { left: false, right: false, fire: false },
    };
    setPaused(false);
  }, [hero, heroId, ladder, makeFighter]);

  useEffect(() => {
    SQUAD_MEMBERS.forEach((m) => {
      const img = new Image();
      img.src = m.image;
      imagesRef.current[m.id] = img;
    });
  }, []);

  const spawnBurst = (x: number, y: number, color: string, count = 12) => {
    const s = stateRef.current;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 210;
      s.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 45,
        size: 4 + Math.random() * 4,
        color: i % 2 === 0 ? color : '#FDE047',
        life: 0.5,
        maxLife: 0.5,
      });
    }
  };

  const damageFighter = useCallback(
    (
      target: Fighter,
      attacker: Fighter,
      isTargetPlayer: boolean,
      rawDmg: number,
      knockX: number,
      knockY: number,
      hitLabel: string
    ) => {
      const s = stateRef.current;
      if (target.ko || target.invuln > 0) return;

      if (target.shieldCharges > 0) {
        target.shieldCharges -= 1;
        target.invuln = 0.25;
        s.bubbles.push({
          id: s.nextId++,
          x: target.x,
          y: target.y - 110,
          vy: -38,
          text: 'BUCKET BLOCKED!!',
          color: '#CBD5E1',
          life: 1.0,
          maxLife: 1.0,
          isSpeech: true,
        });
        soundFX.playCatch(5);
        return;
      }

      const dmg = Math.round(rawDmg);
      target.hp = Math.max(0, target.hp - dmg);
      target.vx = knockX;
      target.vy = knockY;
      target.hitFlash = 0.22;
      target.invuln = 0.16;
      target.scaleX = 1.38;
      target.scaleY = 0.68;
      s.shakeTimer = 0.18;
      s.shakeMag = dmg >= 20 ? 10 : 6;

      const targetMember = SQUAD_BY_ID[target.id];
      const attackerMember = SQUAD_BY_ID[attacker.id];

      if (!isTargetPlayer) {
        // Player landed a hit on rival friend!
        s.combo += 1;
        s.maxCombo = Math.max(s.maxCombo, s.combo);
        s.totalBonks += 1;
        s.bonksByFriend[target.id] += 1;
        const pts = Math.round((dmg * 12 + s.combo * 15) * diffCfg.scoreMult);
        s.score += pts;
        attacker.rage = Math.min(100, attacker.rage + (dmg >= 18 ? 16 : 10));
        soundFX.playBonk(s.combo);

        if (Math.random() < 0.55) {
          s.bubbles.push({
            id: s.nextId++,
            x: target.x,
            y: target.y - 120,
            vy: -24,
            text: pickRandom(targetMember.bonkQuotes),
            color: targetMember.accentColor,
            life: 1.3,
            maxLife: 1.3,
            isSpeech: true,
          });
        }
        s.bubbles.push({
          id: s.nextId++,
          x: target.x,
          y: target.y - 78,
          vy: -56,
          text: `${hitLabel} -${dmg}`,
          color: '#FDE047',
          life: 0.85,
          maxLife: 0.85,
        });
      } else {
        // Player took a hit!
        s.combo = 0;
        target.rage = Math.min(100, target.rage + 14);
        soundFX.playHurt();
        s.bubbles.push({
          id: s.nextId++,
          x: target.x,
          y: target.y - 90,
          vy: -48,
          text: `OUCH! -${dmg}`,
          color: '#FB7185',
          life: 0.9,
          maxLife: 0.9,
        });
      }

      spawnBurst(target.x, target.y - 55, attackerMember.accentColor, 12);

      // KO Check!
      if (target.hp <= 0) {
        target.ko = true;
        target.vx = knockX * 1.4;
        target.vy = -340;
        target.koAngle = knockX >= 0 ? Math.PI * 0.48 : -Math.PI * 0.48;
        s.shakeTimer = 0.4;
        s.shakeMag = 14;

        if (!isTargetPlayer) {
          // Enemy KO'd!
          const koBonus = Math.round(600 * diffCfg.scoreMult);
          s.score += koBonus;
          soundFX.playSuper();
          s.bubbles.push({
            id: s.nextId++,
            x: attacker.x,
            y: attacker.y - 130,
            vy: -16,
            text: pickRandom(attackerMember.koQuotes),
            color: '#FDE047',
            life: 2.0,
            maxLife: 2.0,
            isSpeech: true,
          });
          s.bannerText = `${targetMember.name.toUpperCase()} KNOCKED OUT!! +${koBonus}`;
          s.bannerTimer = 2.2;
          s.roundTransitionTimer = 2.2;
        } else {
          // Player KO'd -> Game Over!
          s.running = false;
          soundFX.playGameOver();
          const finalScore = s.score;
          window.setTimeout(() => {
            onGameOverRef.current({
              mode: 'brawl',
              difficulty,
              heroId,
              score: finalScore,
              bestScore: Math.max(bestScore, finalScore),
              isNewBest: finalScore > bestScore && finalScore > 0,
              maxCombo: s.maxCombo,
              snacksCollected: s.snacksCollected,
              totalBonks: s.totalBonks,
              bonksByFriend: { ...s.bonksByFriend },
              survivalSeconds: Math.round(s.time),
              nemesisId: attacker.id,
              victory: false,
              roundsWon: s.roundIndex,
            });
          }, 950);
        }
      }
    },
    [bestScore, diffCfg.scoreMult, difficulty, heroId]
  );

  // Player actions (callable from keyboard OR on-screen arcade buttons)
  const doSlap = useCallback(() => {
    const s = stateRef.current;
    if (!s.running || pausedRef.current || s.player.ko) return;
    if (s.player.slapCooldown > 0) return;

    s.player.slapTimer = 0.2;
    s.player.slapCooldown = 0.34;
    s.player.scaleX = 1.22;
    s.player.scaleY = 0.86;
    s.player.facing = s.enemy.x >= s.player.x ? 1 : -1;

    const dist = Math.abs(s.enemy.x - s.player.x);
    const dy = Math.abs(s.enemy.y - s.player.y);
    if (dist < 118 && dy < 85 && !s.enemy.ko) {
      damageFighter(
        s.enemy,
        s.player,
        false,
        15,
        s.player.facing * 320,
        -190,
        'THAPPAD!'
      );
    } else {
      soundFX.playLaser();
    }
  }, [damageFighter]);

  const doFire = useCallback(() => {
    const s = stateRef.current;
    if (!s.running || pausedRef.current || s.player.ko) return;
    if (s.player.fireCooldown > 0) return;

    const isRapid = s.player.rapidFireTimer > 0;
    s.player.fireCooldown = isRapid ? 0.14 : 0.42;
    s.player.facing = s.enemy.x >= s.player.x ? 1 : -1;
    s.player.scaleX = 0.86;
    s.player.scaleY = 1.15;

    const speed = 560;
    s.projectiles.push({
      id: s.nextId++,
      owner: 'player',
      kind: hero.weaponKind,
      x: s.player.x + s.player.facing * 42,
      y: s.player.y - 54,
      vx: s.player.facing * speed,
      vy: 0,
      r: hero.weaponKind === 'yawn_blast' ? 24 : 18,
      damage: isRapid ? 10 : 13,
      rot: s.player.facing > 0 ? 0 : Math.PI,
      color: hero.accentColor,
      life: 1.8,
    });
    soundFX.playLaser();
  }, [hero]);

  const doKick = useCallback(() => {
    const s = stateRef.current;
    if (!s.running || pausedRef.current || s.player.ko) return;
    if (s.player.kickCooldown > 0) return;

    s.player.facing = s.enemy.x >= s.player.x ? 1 : -1;
    s.player.kickTimer = 0.28;
    s.player.kickCooldown = 0.9;
    s.player.vx = s.player.facing * 520;
    s.player.vy = -170;
    soundFX.playCatch(3);
  }, []);

  const doTaunt = useCallback(() => {
    const s = stateRef.current;
    if (!s.running || pausedRef.current || s.player.ko) return;
    s.player.rage = Math.min(100, s.player.rage + 16);
    s.player.scaleX = 1.28;
    s.player.scaleY = 0.78;
    soundFX.playSelect(SQUAD_MEMBERS.findIndex((m) => m.id === heroId));
    s.bubbles.push({
      id: s.nextId++,
      x: s.player.x,
      y: s.player.y - 128,
      vy: -20,
      text: pickRandom(hero.tauntQuotes),
      color: '#FDE047',
      life: 1.7,
      maxLife: 1.7,
      isSpeech: true,
    });
  }, [hero, heroId]);

  const doUltimate = useCallback(() => {
    const s = stateRef.current;
    if (!s.running || pausedRef.current || s.player.ko) return;
    if (s.player.rage < 100) return;

    s.player.rage = 0;
    s.player.facing = s.enemy.x >= s.player.x ? 1 : -1;
    s.shakeTimer = 0.4;
    s.shakeMag = 12;
    soundFX.playSuper();

    s.bannerText = `${hero.name.toUpperCase()}: ${hero.superCallout}`;
    s.bannerTimer = 1.9;

    s.bubbles.push({
      id: s.nextId++,
      x: s.player.x,
      y: s.player.y - 135,
      vy: -16,
      text: hero.superCallout,
      color: '#FDE047',
      life: 1.8,
      maxLife: 1.8,
      isSpeech: true,
    });

    // Unleash a 5-projectile ultimate volley!
    for (let i = -2; i <= 2; i++) {
      s.projectiles.push({
        id: s.nextId++,
        owner: 'player',
        kind: hero.weaponKind,
        x: s.player.x + s.player.facing * 44,
        y: s.player.y - 60 + i * 16,
        vx: s.player.facing * (610 + Math.abs(i) * 35),
        vy: i * 48,
        r: 22,
        damage: 14,
        rot: s.player.facing > 0 ? 0 : Math.PI,
        color: '#FDE047',
        life: 1.9,
      });
    }
    spawnBurst(s.player.x, s.player.y - 55, '#FDE047', 24);
  }, [hero]);

  const doJump = useCallback(() => {
    const s = stateRef.current;
    if (!s.running || pausedRef.current || s.player.ko) return;
    if (s.player.y >= GROUND_Y - 2) {
      s.player.vy = -570;
      s.player.scaleX = 0.82;
      s.player.scaleY = 1.24;
    }
  }, []);

  // Keyboard bindings (uses e.code + e.key so CapsLock & layouts never break controls)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const s = stateRef.current;
      const k = e.key.toLowerCase();
      const c = e.code;
      if (k === 'a' || c === 'KeyA' || c === 'ArrowLeft') {
        e.preventDefault();
        s.keys.left = true;
      } else if (k === 'd' || c === 'KeyD' || c === 'ArrowRight') {
        e.preventDefault();
        s.keys.right = true;
      } else if (k === 'w' || c === 'KeyW' || c === 'ArrowUp') {
        e.preventDefault();
        doJump();
      } else if (k === 'j' || c === 'KeyJ' || k === 'z' || c === 'KeyZ') {
        e.preventDefault();
        doSlap();
      } else if (k === 'k' || c === 'KeyK' || k === 'x' || c === 'KeyX' || k === 'f' || c === 'KeyF') {
        e.preventDefault();
        s.keys.fire = true;
        doFire();
      } else if (k === 'l' || c === 'KeyL' || e.key === 'Shift') {
        e.preventDefault();
        doKick();
      } else if (k === 't' || c === 'KeyT') {
        e.preventDefault();
        doTaunt();
      } else if (c === 'Space') {
        e.preventDefault();
        doUltimate();
      } else if (k === 'p' || c === 'KeyP' || c === 'Escape') {
        setPaused((prev) => !prev);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const s = stateRef.current;
      const k = e.key.toLowerCase();
      const c = e.code;
      if (k === 'a' || c === 'KeyA' || c === 'ArrowLeft') s.keys.left = false;
      else if (k === 'd' || c === 'KeyD' || c === 'ArrowRight') s.keys.right = false;
      else if (k === 'k' || c === 'KeyK' || k === 'x' || c === 'KeyX' || k === 'f' || c === 'KeyF') {
        s.keys.fire = false;
      }
    };
    const onBlur = () => {
      stateRef.current.keys.left = false;
      stateRef.current.keys.right = false;
      stateRef.current.keys.fire = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [doFire, doJump, doKick, doSlap, doTaunt, doUltimate]);

  // Main 60fps Fighting Loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let hudAcc = 0;

    const updateFighterPhysics = (f: Fighter, dt: number, activelyMoving: boolean) => {
      f.slapTimer = Math.max(0, f.slapTimer - dt);
      f.slapCooldown = Math.max(0, f.slapCooldown - dt);
      f.fireCooldown = Math.max(0, f.fireCooldown - dt);
      f.kickTimer = Math.max(0, f.kickTimer - dt);
      f.kickCooldown = Math.max(0, f.kickCooldown - dt);
      f.hitFlash = Math.max(0, f.hitFlash - dt);
      f.invuln = Math.max(0, f.invuln - dt);
      f.rapidFireTimer = Math.max(0, f.rapidFireTimer - dt);

      f.scaleX += (1 - f.scaleX) * Math.min(1, dt * 11);
      f.scaleY += (1 - f.scaleY) * Math.min(1, dt * 11);

      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 1380 * dt;

      if (f.y >= GROUND_Y) {
        f.y = GROUND_Y;
        f.vy = 0;
        if (!activelyMoving) {
          f.vx *= Math.pow(0.0005, dt);
        }
      } else if (!activelyMoving) {
        f.vx *= Math.pow(0.35, dt);
      }

      if (f.x < 56) {
        f.x = 56;
        f.vx = Math.abs(f.vx) * 0.4;
      } else if (f.x > W - 56) {
        f.x = W - 56;
        f.vx = -Math.abs(f.vx) * 0.4;
      }

      if (Math.abs(f.vx) > 25 && f.y >= GROUND_Y - 2 && !f.ko) {
        f.walkPhase += dt * 15;
      }
    };

    const step = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const s = stateRef.current;

      if (s.running && !pausedRef.current) {
        s.time += dt;
        if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - dt);
        if (s.bannerTimer > 0) s.bannerTimer = Math.max(0, s.bannerTimer - dt);

        // Handle Round Transition after Enemy KO
        if (s.roundTransitionTimer > 0) {
          s.roundTransitionTimer -= dt;
          if (s.roundTransitionTimer <= 0) {
            const nextRound = s.roundIndex + 1;
            if (nextRound >= ladder.length) {
              // CHAMPIONSHIP VICTORY!
              s.running = false;
              const winBonus = Math.round(1500 * diffCfg.scoreMult);
              s.score += winBonus;
              soundFX.playSuper();
              onGameOverRef.current({
                mode: 'brawl',
                difficulty,
                heroId,
                score: s.score,
                bestScore: Math.max(bestScore, s.score),
                isNewBest: s.score > bestScore && s.score > 0,
                maxCombo: s.maxCombo,
                snacksCollected: s.snacksCollected,
                totalBonks: s.totalBonks,
                bonksByFriend: { ...s.bonksByFriend },
                survivalSeconds: Math.round(s.time),
                nemesisId: ladder[ladder.length - 1],
                victory: true,
                roundsWon: ladder.length,
              });
              return;
            } else {
              s.roundIndex = nextRound;
              const nextEnemyId = ladder[nextRound];
              const nextEnemyMember = SQUAD_BY_ID[nextEnemyId];
              s.enemy = makeFighter(nextEnemyId, false, nextRound);
              s.player.x = 210;
              s.player.y = GROUND_Y;
              s.player.vx = 0;
              s.player.vy = 0;
              // Heal player 40% between rounds
              s.player.hp = Math.min(s.player.maxHp, s.player.hp + Math.round(s.player.maxHp * 0.4));
              s.projectiles = [];
              s.bannerText = `ROUND ${nextRound + 1} · VS ${nextEnemyMember.name.toUpperCase()}`;
              s.bannerTimer = 2.1;
              soundFX.playBossAlert();
              s.bubbles.push({
                id: s.nextId++,
                x: s.enemy.x,
                y: s.enemy.y - 125,
                vy: -16,
                text: pickRandom(nextEnemyMember.tauntQuotes),
                color: nextEnemyMember.accentColor,
                life: 1.9,
                maxLife: 1.9,
                isSpeech: true,
              });
            }
          }
        }

        // Player Movement & Hold-to-Fire
        const playerMoving =
          !s.player.ko &&
          s.player.kickTimer <= 0 &&
          (s.keys.left !== s.keys.right);
        if (!s.player.ko && s.player.kickTimer <= 0) {
          const moveSpd = 390;
          if (s.keys.left && !s.keys.right) {
            s.player.vx = -moveSpd;
            s.player.facing = -1;
          } else if (s.keys.right && !s.keys.left) {
            s.player.vx = moveSpd;
            s.player.facing = 1;
          }
        }
        if (s.keys.fire && !s.player.ko) {
          doFire();
        }

        // Player Kick Hitbox check
        if (s.player.kickTimer > 0 && !s.enemy.ko) {
          if (
            Math.abs(s.enemy.x - s.player.x) < 92 &&
            Math.abs(s.enemy.y - s.player.y) < 75
          ) {
            s.player.kickTimer = 0;
            damageFighter(
              s.enemy,
              s.player,
              false,
              21,
              s.player.facing * 490,
              -280,
              'CHAPPAL KICK!'
            );
          }
        }

        // Enemy AI Brain (scales cleanly across Normal / Medium / Hard)
        if (!s.enemy.ko && !s.player.ko && s.roundTransitionTimer <= 0) {
          const enemyMember = SQUAD_BY_ID[s.enemy.id];
          const dx = s.player.x - s.enemy.x;
          const absDx = Math.abs(dx);
          s.enemy.facing = dx >= 0 ? 1 : -1;

          s.aiDecisionTimer -= dt;
          if (s.aiDecisionTimer <= 0) {
            s.aiDecisionTimer = Math.max(0.18, 0.52 / diffCfg.aiAggro);
            const roll = Math.random();

            if (absDx < 115 && roll < 0.55 * diffCfg.aiAggro && s.enemy.slapCooldown <= 0) {
              // Enemy Slaps!
              s.enemy.slapTimer = 0.2;
              s.enemy.slapCooldown = Math.max(0.45, 0.85 / diffCfg.aiAggro);
              if (Math.abs(s.player.y - s.enemy.y) < 82) {
                damageFighter(
                  s.player,
                  s.enemy,
                  true,
                  11 * diffCfg.damageMult,
                  s.enemy.facing * 290,
                  -180,
                  'SLAP!'
                );
              }
            } else if (
              absDx > 150 &&
              roll < 0.48 * diffCfg.aiAggro &&
              s.enemy.fireCooldown <= 0
            ) {
              // Enemy Fires Signature Weapon!
              s.enemy.fireCooldown = Math.max(0.7, 1.45 / diffCfg.aiAggro);
              s.projectiles.push({
                id: s.nextId++,
                owner: 'enemy',
                kind: Math.random() < 0.25 ? 'chappal' : enemyMember.weaponKind,
                x: s.enemy.x + s.enemy.facing * 40,
                y: s.enemy.y - 54,
                vx: s.enemy.facing * (410 * diffCfg.speedMult),
                vy: 0,
                r: 18,
                damage: Math.round(10 * diffCfg.damageMult),
                rot: s.enemy.facing > 0 ? 0 : Math.PI,
                color: enemyMember.accentColor,
                life: 2.0,
              });
            } else if (
              absDx < 280 &&
              absDx > 110 &&
              roll > 0.78 &&
              s.enemy.kickCooldown <= 0
            ) {
              // Enemy Flying Chappal Dropkick!
              s.enemy.kickTimer = 0.26;
              s.enemy.kickCooldown = 2.4 / diffCfg.aiAggro;
              s.enemy.vx = s.enemy.facing * 440;
              s.enemy.vy = -170;
            } else if (s.enemy.y >= GROUND_Y - 2 && roll > 0.86) {
              s.enemy.vy = -530;
            }

            // Pick approach or kite direction
            if (absDx > 130) {
              s.aiMoveDir = s.enemy.facing;
            } else if (absDx < 70) {
              s.aiMoveDir = -s.enemy.facing;
            } else {
              s.aiMoveDir = Math.random() < 0.5 ? 0 : s.enemy.facing;
            }
          }

          if (s.enemy.kickTimer <= 0 && s.enemy.hitFlash <= 0) {
            s.enemy.vx = s.aiMoveDir * 235 * diffCfg.speedMult;
          }

          // Enemy Kick Hitbox
          if (s.enemy.kickTimer > 0) {
            if (
              Math.abs(s.player.x - s.enemy.x) < 88 &&
              Math.abs(s.player.y - s.enemy.y) < 72
            ) {
              s.enemy.kickTimer = 0;
              damageFighter(
                s.player,
                s.enemy,
                true,
                16 * diffCfg.damageMult,
                s.enemy.facing * 430,
                -250,
                'CHAPPAL!'
              );
            }
          }
        }

        updateFighterPhysics(s.player, dt, playerMoving);
        updateFighterPhysics(s.enemy, dt, s.aiMoveDir !== 0 && !s.enemy.ko);

        // Spawn Random Comedy Pickups from the Ceiling Fan
        s.pickupTimer -= dt;
        if (s.pickupTimer <= 0 && s.pickups.length < 2) {
          s.pickupTimer = 6.5 + Math.random() * 3.5;
          s.pickups.push({
            id: s.nextId++,
            kind: pickRandom(['chili', 'chai', 'fart_bomb', 'bucket']),
            x: 160 + Math.random() * (W - 320),
            y: 44,
            vy: 140,
            r: 22,
            life: 9.0,
          });
        }

        // Update Pickups
        for (let i = s.pickups.length - 1; i >= 0; i--) {
          const p = s.pickups[i];
          p.y = Math.min(GROUND_Y - 20, p.y + p.vy * dt);
          p.life -= dt;

          if (Math.hypot(p.x - s.player.x, p.y - (s.player.y - 45)) < 56) {
            s.snacksCollected += 1;
            if (p.kind === 'chili') {
              s.player.rapidFireTimer = 6.0;
              s.bubbles.push({
                id: s.nextId++,
                x: s.player.x,
                y: s.player.y - 125,
                vy: -25,
                text: 'MIRCHI MACHINE GUN!!',
                color: '#FB923C',
                life: 1.5,
                maxLife: 1.5,
                isSpeech: true,
              });
              soundFX.playSuper();
            } else if (p.kind === 'chai') {
              s.player.hp = Math.min(s.player.maxHp, s.player.hp + 30);
              s.bubbles.push({
                id: s.nextId++,
                x: s.player.x,
                y: s.player.y - 115,
                vy: -32,
                text: 'CUTTING CHAI +30 HP',
                color: '#4ADE80',
                life: 1.3,
                maxLife: 1.3,
                isSpeech: true,
              });
              soundFX.playCatch(6);
            } else if (p.kind === 'bucket') {
              s.player.shieldCharges = 2;
              s.bubbles.push({
                id: s.nextId++,
                x: s.player.x,
                y: s.player.y - 115,
                vy: -32,
                text: 'HOSTEL BUCKET SHIELD!',
                color: '#CBD5E1',
                life: 1.3,
                maxLife: 1.3,
                isSpeech: true,
              });
              soundFX.playCatch(8);
            } else if (p.kind === 'fart_bomb') {
              // Explode giant whoopee fart bomb toward enemy!
              s.bubbles.push({
                id: s.nextId++,
                x: s.player.x,
                y: s.player.y - 125,
                vy: -22,
                text: 'WHOOPEE STINK BOMB!!',
                color: '#A3E635',
                life: 1.6,
                maxLife: 1.6,
                isSpeech: true,
              });
              s.projectiles.push({
                id: s.nextId++,
                owner: 'player',
                kind: 'fart_cloud',
                x: s.player.x + s.player.facing * 45,
                y: s.player.y - 50,
                vx: s.player.facing * 430,
                vy: 0,
                r: 34,
                damage: 28,
                rot: 0,
                color: '#A3E635',
                life: 2.2,
              });
              soundFX.playYawn();
            }
            s.pickups.splice(i, 1);
            continue;
          }
          if (p.life <= 0) s.pickups.splice(i, 1);
        }

        // Update Projectiles
        for (let i = s.projectiles.length - 1; i >= 0; i--) {
          const p = s.projectiles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          if (p.kind === 'phone_bomb' || p.kind === 'tiara_rang' || p.kind === 'chappal') {
            p.rot += dt * 13;
          }

          const target = p.owner === 'player' ? s.enemy : s.player;
          const attacker = p.owner === 'player' ? s.player : s.enemy;
          const hitDist = Math.hypot(p.x - target.x, p.y - (target.y - 58));

          if (!target.ko && hitDist < p.r + 36) {
            damageFighter(
              target,
              attacker,
              p.owner === 'enemy',
              p.damage,
              (p.vx >= 0 ? 1 : -1) * 280,
              -160,
              p.kind === 'fart_cloud' ? 'STINK BLAST!' : 'BOOM!'
            );
            s.projectiles.splice(i, 1);
            continue;
          }

          if (p.life <= 0 || p.x < -60 || p.x > W + 60) {
            s.projectiles.splice(i, 1);
          }
        }

        // Update particles & bubbles
        for (let i = s.particles.length - 1; i >= 0; i--) {
          const pt = s.particles[i];
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vy += 320 * dt;
          pt.life -= dt;
          if (pt.life <= 0) s.particles.splice(i, 1);
        }
        for (let i = s.bubbles.length - 1; i >= 0; i--) {
          const b = s.bubbles[i];
          b.y += b.vy * dt;
          b.life -= dt;
          if (b.life <= 0) s.bubbles.splice(i, 1);
        }

        // Sync HUD cleanly
        hudAcc += dt;
        if (hudAcc >= 0.08) {
          hudAcc = 0;
          setHud({
            round: s.roundIndex + 1,
            totalRounds: ladder.length,
            enemyId: s.enemy.id,
            playerHp: s.player.hp,
            playerMaxHp: s.player.maxHp,
            enemyHp: s.enemy.hp,
            enemyMaxHp: s.enemy.maxHp,
            rage: Math.round(s.player.rage),
            score: s.score,
            combo: s.combo,
            bannerText: s.bannerTimer > 0 ? s.bannerText : '',
            rapidFire: s.player.rapidFireTimer > 0,
            shield: s.player.shieldCharges > 0,
          });
        }
      }

      // === RENDER FIGHTING ARENA ===
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
            canvas.width = W * dpr;
            canvas.height = H * dpr;
          }

          ctx.save();
          ctx.scale(dpr, dpr);

          if (s.shakeTimer > 0) {
            ctx.translate(
              (Math.random() - 0.5) * s.shakeMag * 2,
              (Math.random() - 0.5) * s.shakeMag * 2
            );
          }

          // Hostel Corridor Fight Stage Backdrop
          const bg = ctx.createLinearGradient(0, 0, 0, H);
          bg.addColorStop(0, '#14192B');
          bg.addColorStop(1, '#202840');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, W, H);

          // Hostel doors & corridor wall details
          for (let d = 0; d < 3; d++) {
            const dx = 110 + d * 300;
            ctx.fillStyle = '#192136';
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 3;
            drawRoundedRect(ctx, dx, 180, 120, GROUND_Y - 180, 6);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#475569';
            ctx.font = '700 13px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`ROOM 30${d + 1}`, dx + 60, 212);
          }

          // Overhead Ring Spotlight
          const spot = ctx.createRadialGradient(W / 2, 120, 40, W / 2, 260, 420);
          spot.addColorStop(0, 'rgba(251, 191, 36, 0.12)');
          spot.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.fillStyle = spot;
          ctx.fillRect(0, 0, W, GROUND_Y);

          // Floor
          ctx.fillStyle = '#2B2220';
          ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
          ctx.fillStyle = '#4A3A35';
          ctx.fillRect(0, GROUND_Y, W, 6);

          // Pickups
          s.pickups.forEach((p) => {
            ctx.save();
            ctx.translate(p.x, p.y + Math.sin(s.time * 6) * 4);
            ctx.fillStyle = 'rgba(250, 204, 21, 0.2)';
            ctx.beginPath();
            ctx.arc(0, 0, p.r + 7, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle =
              p.kind === 'chili'
                ? '#EF4444'
                : p.kind === 'chai'
                  ? '#10B981'
                  : p.kind === 'fart_bomb'
                    ? '#84CC16'
                    : '#94A3B8';
            ctx.strokeStyle = '#0F172A';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, p.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#0F172A';
            ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const lbl =
              p.kind === 'chili'
                ? 'MIRCHI'
                : p.kind === 'chai'
                  ? '+CHAI'
                  : p.kind === 'fart_bomb'
                    ? 'FART!'
                    : 'SHIELD';
            ctx.fillText(lbl, 0, 1);
            ctx.restore();
          });

          // Fighters
          drawFighter(
            ctx,
            s.enemy,
            SQUAD_BY_ID[s.enemy.id],
            imagesRef.current[s.enemy.id],
            s.time
          );
          drawFighter(
            ctx,
            s.player,
            hero,
            imagesRef.current[heroId],
            s.time
          );

          // Projectiles
          s.projectiles.forEach((p) => drawProjectile(ctx, p));

          // Particles
          s.particles.forEach((pt) => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });

          // Speech Bubbles & Damage Popups
          s.bubbles.forEach((b) => {
            const alpha = Math.min(1, (b.life / b.maxLife) * 1.5);
            ctx.save();
            ctx.globalAlpha = alpha;
            if (b.isSpeech) {
              ctx.font = '800 13px "Bricolage Grotesque", sans-serif';
              const tw = ctx.measureText(b.text).width;
              const bx = Math.max(14, Math.min(W - tw - 34, b.x - tw / 2 - 10));
              const by = Math.max(16, b.y - 14);
              ctx.fillStyle = '#F8FAFC';
              drawRoundedRect(ctx, bx, by, tw + 20, 28, 8);
              ctx.fill();
              ctx.strokeStyle = b.color;
              ctx.lineWidth = 2.5;
              ctx.stroke();
              ctx.fillStyle = '#0F172A';
              ctx.textAlign = 'left';
              ctx.textBaseline = 'middle';
              ctx.fillText(b.text, bx + 10, by + 14.5);
            } else {
              ctx.font = '800 18px "JetBrains Mono", monospace';
              ctx.textAlign = 'center';
              ctx.lineWidth = 4;
              ctx.strokeStyle = '#0F172A';
              ctx.strokeText(b.text, b.x, b.y);
              ctx.fillStyle = b.color;
              ctx.fillText(b.text, b.x, b.y);
            }
            ctx.restore();
          });

          // Center Round / Ultimate Banner
          if (s.bannerTimer > 0 && s.bannerText) {
            ctx.save();
            ctx.font = '800 22px "Bricolage Grotesque", sans-serif';
            const tw = ctx.measureText(s.bannerText).width;
            const bw = Math.min(W - 60, tw + 48);
            const bx = (W - bw) / 2;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
            drawRoundedRect(ctx, bx, 28, bw, 46, 12);
            ctx.fill();
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.fillStyle = '#FDE047';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(s.bannerText, W / 2, 52);
            ctx.restore();
          }

          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [bestScore, damageFighter, diffCfg, difficulty, doFire, hero, heroId, ladder, makeFighter]);

  const enemyMember = SQUAD_BY_ID[hud.enemyId];
  const playerPct = Math.max(0, Math.round((hud.playerHp / hud.playerMaxHp) * 100));
  const enemyPct = Math.max(0, Math.round((hud.enemyHp / hud.enemyMaxHp) * 100));
  const ultReady = hud.rage >= 100;

  return (
    <div className="w-full max-w-[1040px] mx-auto px-4 py-3 flex flex-col gap-3">
      {/* Classic Arcade Fighting Health Bars HUD */}
      <div className="bg-[#192033] border border-slate-700/80 rounded-xl p-3.5 space-y-2.5">
        <div className="grid grid-cols-1 md:grid-cols-11 items-center gap-3">
          {/* Player Bar */}
          <div className="md:col-span-5 flex items-center gap-3">
            <FaceAvatar member={hero} size="sm" />
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between text-xs mb-1">
                <span className="font-display font-bold text-sm text-[#F5F2EB] truncate">
                  {hero.name} (You)
                </span>
                <span className="font-mono tabular-nums text-emerald-400 font-bold">
                  {hud.playerHp}/{hud.playerMaxHp} HP
                </span>
              </div>
              <div className="h-3 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                <div
                  className="h-full bg-emerald-400 transition-all duration-150"
                  style={{ width: `${playerPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between mt-1 text-[11px] text-slate-400">
                <span>Rage: {hud.rage}%</span>
                <span className="text-amber-300 font-medium">
                  {hud.rapidFire ? 'Mirchi Rapid-Fire' : hud.shield ? 'Bucket Shield Active' : hero.weaponName}
                </span>
              </div>
            </div>
          </div>

          {/* Center Round & Score */}
          <div className="md:col-span-1 flex md:flex-col items-center justify-between md:justify-center text-center">
            <div className="text-[11px] font-bold text-amber-400 whitespace-nowrap">
              R{hud.round}/{hud.totalRounds} · {diffCfg.label}
            </div>
            <div className="font-mono font-extrabold text-lg tabular-nums text-[#F5F2EB]">
              {hud.score.toLocaleString()}
            </div>
          </div>

          {/* Enemy Bar */}
          <div className="md:col-span-5 flex items-center gap-3 flex-row-reverse">
            <FaceAvatar member={enemyMember} size="sm" />
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between text-xs mb-1">
                <span className="font-mono tabular-nums text-rose-400 font-bold">
                  {hud.enemyHp}/{hud.enemyMaxHp} HP
                </span>
                <span className="font-display font-bold text-sm text-[#F5F2EB] truncate">
                  {enemyMember.name}
                </span>
              </div>
              <div className="h-3 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                <div
                  className="h-full bg-rose-500 ml-auto transition-all duration-150"
                  style={{ width: `${enemyPct}%` }}
                />
              </div>
              <div className="flex items-center justify-end mt-1 text-[11px] text-slate-400">
                <span>{enemyMember.title}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Canvas Arena */}
      <div className="relative w-full aspect-[960/540] rounded-2xl overflow-hidden border border-slate-700/80 bg-[#14192B] shadow-2xl">
        <canvas
          ref={canvasRef}
          onPointerDown={() => doSlap()}
          className="w-full h-full block touch-none select-none cursor-pointer"
        />

        {paused && (
          <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-6">
            <div className="bg-[#192033] border border-slate-700 rounded-2xl p-6 max-w-sm w-full text-center space-y-4">
              <h2 className="font-display font-bold text-2xl text-[#F5F2EB]">
                Fight Paused
              </h2>
              <p className="text-sm text-slate-400">
                Move with A/D, Jump with W, Slap (J), Fire (K), Chappal Kick (L), Taunt (T), Ultimate (Space).
              </p>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setPaused(false)}
                  className="px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Resume
                </button>
                <button
                  type="button"
                  onClick={onExitToMenu}
                  className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Back to Menu
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Responsive Interactive Fight Controls Bar (PC + Mobile/Tablet Thumb Pad) */}
      <div className="arcade-panel rounded-xl px-3 py-3 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2.5 select-none">
        <div className="grid grid-cols-3 sm:flex items-center gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              stateRef.current.keys.left = true;
            }}
            onPointerUp={(e) => {
              stateRef.current.keys.left = false;
              e.currentTarget.blur();
            }}
            onPointerCancel={() => (stateRef.current.keys.left = false)}
            onLostPointerCapture={() => (stateRef.current.keys.left = false)}
            className="arcade-btn-secondary min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border-2 border-slate-700 text-slate-100 text-xs font-extrabold whitespace-nowrap shrink-0 touch-none cursor-pointer"
          >
            ← Left (A)
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              stateRef.current.keys.right = true;
            }}
            onPointerUp={(e) => {
              stateRef.current.keys.right = false;
              e.currentTarget.blur();
            }}
            onPointerCancel={() => (stateRef.current.keys.right = false)}
            onLostPointerCapture={() => (stateRef.current.keys.right = false)}
            className="arcade-btn-secondary min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border-2 border-slate-700 text-slate-100 text-xs font-extrabold whitespace-nowrap shrink-0 touch-none cursor-pointer"
          >
            Right (D) →
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              doJump();
              e.currentTarget.blur();
            }}
            className="arcade-btn-secondary min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border-2 border-slate-700 text-slate-100 text-xs font-extrabold whitespace-nowrap shrink-0 touch-none cursor-pointer"
          >
            Jump (W)
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              doSlap();
              e.currentTarget.blur();
            }}
            className="arcade-btn-primary min-h-[44px] px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 touch-none cursor-pointer"
          >
            <Hand className="w-4 h-4" />
            Slap (J)
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              stateRef.current.keys.fire = true;
              doFire();
            }}
            onPointerUp={(e) => {
              stateRef.current.keys.fire = false;
              e.currentTarget.blur();
            }}
            onPointerCancel={() => (stateRef.current.keys.fire = false)}
            onLostPointerCapture={() => (stateRef.current.keys.fire = false)}
            className="arcade-btn-secondary min-h-[44px] px-3.5 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 touch-none cursor-pointer"
          >
            <Crosshair className="w-4 h-4" />
            Fire (K)
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              doKick();
              e.currentTarget.blur();
            }}
            className="arcade-btn-secondary min-h-[44px] px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 touch-none cursor-pointer"
          >
            <Footprints className="w-4 h-4" />
            Kick (L)
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              doTaunt();
              e.currentTarget.blur();
            }}
            className="arcade-btn-secondary min-h-[44px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border-2 border-slate-700 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 touch-none cursor-pointer"
          >
            <Megaphone className="w-4 h-4" />
            Roast (T)
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              doUltimate();
              e.currentTarget.blur();
            }}
            disabled={!ultReady}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 touch-none ${
              ultReady
                ? 'arcade-btn-secondary bg-pink-500 hover:bg-pink-400 text-white cursor-pointer'
                : 'bg-slate-800 text-slate-500 border-2 border-slate-700 cursor-not-allowed'
            }`}
          >
            {ultReady ? <Flame className="w-4 h-4" /> : <Zap className="w-4 h-4" />}
            {ultReady ? 'Ultimate' : `Rage ${hud.rage}%`}
          </button>
          <button
            type="button"
            onClick={(e) => {
              setPaused((p) => !p);
              e.currentTarget.blur();
            }}
            aria-label={paused ? 'Resume' : 'Pause'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border-2 border-slate-700 cursor-pointer"
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={(e) => {
              resetGauntlet();
              e.currentTarget.blur();
            }}
            aria-label="Restart fight"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border-2 border-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
