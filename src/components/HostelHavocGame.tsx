import { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, Heart, Megaphone, Pause, Play, RotateCcw, Zap } from 'lucide-react';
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

interface HostelHavocGameProps {
  heroId: SquadId;
  difficulty: Difficulty;
  bestScore: number;
  onGameOver: (summary: GameRunSummary) => void;
  onExitToMenu: () => void;
}

const ARENA_W = 960;
const ARENA_H = 560;
const FLOOR_Y = 508;
const PLAYER_R = 46;

type SnackKind = 'samosa' | 'chai' | 'maggi' | 'tiara' | 'chili' | 'fart_bomb';
type HazardKind = 'chappal' | 'alarm' | 'nowifi';

interface FallingItem {
  id: number;
  category: 'snack' | 'hazard';
  kind: SnackKind | HazardKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  vrot: number;
  points: number;
}

interface HeroShot {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  kind: SquadMember['weaponKind'];
}

interface RivalBobble {
  id: number;
  memberId: SquadId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  vrot: number;
  scaleX: number;
  scaleY: number;
  bonked: boolean;
  bonkTimer: number;
  life: number;
}

interface FloatingBubble {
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

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  shape: 'circle' | 'star' | 'ring';
}

interface LaserBeam {
  x: number;
  y: number;
  life: number;
}

interface BossEvent {
  memberId: SquadId;
  timer: number;
  duration: number;
  title: string;
  callout: string;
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

function drawFriendSticker(
  ctx: CanvasRenderingContext2D,
  member: SquadMember,
  img: HTMLImageElement | undefined,
  x: number,
  y: number,
  radius: number,
  opts: {
    scaleX?: number;
    scaleY?: number;
    angle?: number;
    bonked?: boolean;
    superActive?: boolean;
    sidewaysOverride?: boolean;
    showName?: boolean;
    time: number;
  }
) {
  const {
    scaleX = 1,
    scaleY = 1,
    angle = 0,
    bonked = false,
    superActive = false,
    sidewaysOverride = false,
    showName = true,
    time,
  } = opts;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scaleX, scaleY);

  if (member.id === 'bishal') {
    ctx.save();
    ctx.rotate(time * (superActive ? 18 : 4.5));
    ctx.fillStyle = superActive ? 'rgba(251, 191, 36, 0.85)' : 'rgba(148, 163, 184, 0.55)';
    for (let i = 0; i < 3; i++) {
      ctx.rotate((Math.PI * 2) / 3);
      drawRoundedRect(ctx, -6, -radius - 18, 12, 24, 5);
      ctx.fill();
    }
    ctx.restore();
  }

  if (member.id === 'devid' && superActive) {
    const grad = ctx.createRadialGradient(0, 0, radius * 0.6, 0, 0, radius * 1.65);
    grad.addColorStop(0, 'rgba(251, 146, 60, 0.55)');
    grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.65, 0, Math.PI * 2);
    ctx.fill();
  }

  if (member.id === 'abhilash') {
    const sparkleCount = superActive ? 6 : 3;
    for (let i = 0; i < sparkleCount; i++) {
      const a = time * 2.2 + (i * Math.PI * 2) / sparkleCount;
      const sx = Math.cos(a) * (radius + 11);
      const sy = Math.sin(a) * (radius + 11) - 6;
      const sz = 4 + Math.sin(time * 7 + i) * 2;
      ctx.fillStyle = i % 2 === 0 ? '#FDE047' : '#F472B6';
      ctx.beginPath();
      ctx.moveTo(sx, sy - sz);
      ctx.lineTo(sx + sz * 0.4, sy - sz * 0.4);
      ctx.lineTo(sx + sz, sy);
      ctx.lineTo(sx + sz * 0.4, sy + sz * 0.4);
      ctx.lineTo(sx, sy + sz);
      ctx.lineTo(sx - sz * 0.4, sy + sz * 0.4);
      ctx.lineTo(sx - sz, sy);
      ctx.lineTo(sx - sz * 0.4, sy - sz * 0.4);
      ctx.closePath();
      ctx.fill();
    }
  }

  if (member.id === 'arnab' && sidewaysOverride) {
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, -radius - 12, radius * 0.45, (radius + 12) * 2, 22, 11);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.arc(0, 5, radius + 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = superActive ? '#FDE047' : '#F8FAFC';
  ctx.beginPath();
  ctx.arc(0, 0, radius + 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = member.accentColor;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius + 2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.clip();

  if (img && img.complete && img.naturalWidth > 0) {
    const rotDeg = sidewaysOverride ? 0 : member.canvasRotateDeg;
    ctx.rotate((rotDeg * Math.PI) / 180);
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const minSide = Math.min(iw, ih);
    const drawSize = radius * 2 * member.canvasZoom;
    const scale = drawSize / minSide;
    const dw = iw * scale;
    const dh = ih * scale;
    const offsetX = -(member.canvasCropX - 0.5) * dw;
    const offsetY = -(member.canvasCropY - 0.5) * dh;
    ctx.drawImage(img, -dw / 2 + offsetX, -dh / 2 + offsetY, dw, dh);
  } else {
    ctx.fillStyle = member.accentColor;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  }

  if (bonked) {
    ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  }
  ctx.restore();

  if (member.id === 'bhaskar' && superActive) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
    ctx.lineWidth = 3;
    const pulse = (time * 120) % 90;
    ctx.beginPath();
    ctx.arc(0, 8, radius + pulse, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (bonked) {
    for (let i = 0; i < 3; i++) {
      const a = time * 9 + (i * Math.PI * 2) / 3;
      const sx = Math.cos(a) * (radius * 0.85);
      const sy = -radius - 10 + Math.sin(a) * 8;
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(sx, sy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();

  if (showName) {
    ctx.save();
    ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
    const label = member.name;
    const tw = ctx.measureText(label).width;
    const bx = x - tw / 2 - 8;
    const by = y + radius + 9;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    drawRoundedRect(ctx, bx, by, tw + 16, 20, 6);
    ctx.fill();
    ctx.strokeStyle = member.accentColor;
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, by + 10.5);
    ctx.restore();
  }
}

function drawFallingItem(ctx: CanvasRenderingContext2D, item: FallingItem, time: number) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.rot);

  if (item.category === 'snack') {
    ctx.fillStyle =
      item.kind === 'fart_bomb'
        ? 'rgba(132, 204, 22, 0.22)'
        : item.kind === 'chili'
          ? 'rgba(249, 115, 22, 0.24)'
          : 'rgba(250, 204, 21, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, item.r + 8, 0, Math.PI * 2);
    ctx.fill();

    if (item.kind === 'samosa') {
      ctx.fillStyle = '#EAB308';
      ctx.strokeStyle = '#713F12';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -item.r);
      ctx.lineTo(item.r * 1.05, item.r * 0.82);
      ctx.lineTo(-item.r * 1.05, item.r * 0.82);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (item.kind === 'chai') {
      ctx.fillStyle = '#D97706';
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-14, -14);
      ctx.lineTo(14, -14);
      ctx.lineTo(10, 17);
      ctx.lineTo(-10, 17);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(-13, -14, 26, 6);
    } else if (item.kind === 'maggi') {
      ctx.fillStyle = '#EF4444';
      ctx.strokeStyle = '#7F1D1D';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 2, 20, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 3.5;
      for (let i = -11; i <= 11; i += 7) {
        ctx.beginPath();
        ctx.moveTo(i, 2);
        ctx.quadraticCurveTo(i - 4, -6, i + 2, -12);
        ctx.stroke();
      }
    } else if (item.kind === 'tiara') {
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#A16207';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-20, 10);
      ctx.lineTo(-16, -8);
      ctx.lineTo(-7, 1);
      ctx.lineTo(0, -16);
      ctx.lineTo(7, 1);
      ctx.lineTo(16, -8);
      ctx.lineTo(20, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EC4899';
      ctx.beginPath();
      ctx.arc(0, -4, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === 'chili') {
      // Spicy Red Chili Rapid-Fire pickup
      ctx.fillStyle = '#EF4444';
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('MIRCHI', 0, 1);
    } else {
      // Green Whoopee Fart Bomb screen-clearer
      ctx.fillStyle = '#84CC16';
      ctx.strokeStyle = '#1A2E05';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('FART!', 0, 1);
    }
  } else {
    ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, item.r + 7, 0, Math.PI * 2);
    ctx.fill();

    if (item.kind === 'chappal') {
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, -12, -23, 24, 46, 12);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-9, 6);
      ctx.lineTo(0, -11);
      ctx.lineTo(9, 6);
      ctx.stroke();
    } else if (item.kind === 'alarm') {
      const jitter = Math.sin(time * 45) * 2.5;
      ctx.translate(jitter, 0);
      ctx.fillStyle = '#F43F5E';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 2, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 2, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.font = '800 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('6AM', 0, 3);
    } else {
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = '#F43F5E';
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, -20, -16, 40, 32, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FDA4AF';
      ctx.font = '800 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('NO', 0, -5);
      ctx.fillText('WIFI', 0, 7);
    }
  }

  ctx.restore();
}

export function HostelHavocGame({
  heroId,
  difficulty,
  bestScore,
  onGameOver,
  onExitToMenu,
}: HostelHavocGameProps) {
  const hero = SQUAD_BY_ID[heroId];
  const diffCfg = DIFFICULTIES[difficulty];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<Partial<Record<SquadId, HTMLImageElement>>>({});
  const onGameOverRef = useRef(onGameOver);
  onGameOverRef.current = onGameOver;

  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState({
    score: 0,
    combo: 0,
    lives: 3,
    hype: 25,
    superActive: false,
    rapidFire: false,
    timeSec: 0,
  });

  const pausedRef = useRef(false);
  pausedRef.current = paused;

  const stateRef = useRef({
    running: true,
    nextId: 1,
    time: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    lives: 3,
    invulnTimer: 0,
    hype: 25,
    superTimer: 0,
    rapidFireTimer: 0,
    fireCooldown: 0,
    shakeTimer: 0,
    shakeMag: 0,
    snacksCollected: 0,
    totalBonks: 0,
    bonksByFriend: {
      bishal: 0,
      bhaskar: 0,
      arnab: 0,
      abhilash: 0,
      devid: 0,
    } as Record<SquadId, number>,
    nemesisId: SQUAD_MEMBERS.find((m) => m.id !== heroId)!.id,
    player: {
      x: ARENA_W / 2,
      targetX: ARENA_W / 2,
      vx: 0,
      scaleX: 1,
      scaleY: 1,
      angle: 0,
    },
    keys: { left: false, right: false, fire: false },
    pointerDown: false,
    pointerX: ARENA_W / 2,
    pointerY: 180,
    items: [] as FallingItem[],
    shots: [] as HeroShot[],
    rivals: [] as RivalBobble[],
    bubbles: [] as FloatingBubble[],
    particles: [] as Particle[],
    lasers: [] as LaserBeam[],
    spawnTimer: 0.4,
    rivalTimer: 2.0,
    bossCooldown: 11,
    bossEvent: null as BossEvent | null,
    laserCooldown: 0,
  });

  const resetSimulation = useCallback(() => {
    const others = SQUAD_MEMBERS.filter((m) => m.id !== heroId);
    stateRef.current = {
      running: true,
      nextId: 1,
      time: 0,
      score: 0,
      combo: 0,
      maxCombo: 0,
      lives: 3,
      invulnTimer: 0,
      hype: 25,
      superTimer: 0,
      rapidFireTimer: 0,
      fireCooldown: 0,
      shakeTimer: 0,
      shakeMag: 0,
      snacksCollected: 0,
      totalBonks: 0,
      bonksByFriend: {
        bishal: 0,
        bhaskar: 0,
        arnab: 0,
        abhilash: 0,
        devid: 0,
      },
      nemesisId: others[0].id,
      player: {
        x: ARENA_W / 2,
        targetX: ARENA_W / 2,
        vx: 0,
        scaleX: 1,
        scaleY: 1,
        angle: 0,
      },
      keys: { left: false, right: false, fire: false },
      pointerDown: false,
      pointerX: ARENA_W / 2,
      pointerY: 180,
      items: [],
      shots: [],
      rivals: [],
      bubbles: [
        {
          id: 99999,
          x: ARENA_W / 2,
          y: FLOOR_Y - PLAYER_R - 45,
          vy: -18,
          text: pickRandom(hero.tauntQuotes),
          color: hero.accentColor,
          life: 2.0,
          maxLife: 2.0,
          isSpeech: true,
        },
      ],
      particles: [],
      lasers: [],
      spawnTimer: 0.42,
      rivalTimer: 1.9,
      bossCooldown: 11,
      bossEvent: null,
      laserCooldown: 0,
    };
    setPaused(false);
    setHud({
      score: 0,
      combo: 0,
      lives: 3,
      hype: 25,
      superActive: false,
      rapidFire: false,
      timeSec: 0,
    });
  }, [hero, heroId]);

  const fireShot = useCallback(
    (aimX?: number, aimY?: number) => {
      const s = stateRef.current;
      if (!s.running || pausedRef.current) return;
      if (s.fireCooldown > 0) return;

      const rapid = s.rapidFireTimer > 0;
      s.fireCooldown = rapid ? 0.12 : 0.26;
      const startX = s.player.x;
      const startY = FLOOR_Y - PLAYER_R - 20;

      let vx = 0;
      let vy = -660;
      if (aimX !== undefined && aimY !== undefined) {
        const dx = aimX - startX;
        const dy = Math.min(-120, aimY - startY);
        const len = Math.hypot(dx, dy) || 1;
        vx = (dx / len) * 680;
        vy = (dy / len) * 680;
      }

      s.shots.push({
        id: s.nextId++,
        x: startX,
        y: startY,
        vx,
        vy,
        r: 13,
        rot: Math.atan2(vy, vx),
        kind: hero.weaponKind,
      });

      if (rapid) {
        // Spread triple-shot during Mirchi Rapid-Fire!
        s.shots.push(
          {
            id: s.nextId++,
            x: startX - 16,
            y: startY,
            vx: vx - 120,
            vy,
            r: 12,
            rot: Math.atan2(vy, vx - 120),
            kind: hero.weaponKind,
          },
          {
            id: s.nextId++,
            x: startX + 16,
            y: startY,
            vx: vx + 120,
            vy,
            r: 12,
            rot: Math.atan2(vy, vx + 120),
            kind: hero.weaponKind,
          }
        );
      }

      s.player.scaleX = 1.15;
      s.player.scaleY = 0.88;
      soundFX.playLaser();
    },
    [hero.weaponKind]
  );

  const triggerTaunt = useCallback(() => {
    const s = stateRef.current;
    if (!s.running || pausedRef.current) return;
    s.hype = Math.min(100, s.hype + 12);
    s.player.scaleX = 1.28;
    s.player.scaleY = 0.78;
    soundFX.playSelect(SQUAD_MEMBERS.findIndex((m) => m.id === heroId));
    s.bubbles.push({
      id: s.nextId++,
      x: s.player.x,
      y: FLOOR_Y - PLAYER_R - 50,
      vy: -20,
      text: pickRandom(hero.tauntQuotes),
      color: '#FDE047',
      life: 1.7,
      maxLife: 1.7,
      isSpeech: true,
    });
  }, [hero, heroId]);

  const triggerSuper = useCallback(() => {
    const s = stateRef.current;
    if (!s.running || pausedRef.current) return;
    if (s.hype < 100 || s.superTimer > 0) return;

    s.hype = 0;
    s.superTimer = 5.5;
    s.shakeTimer = 0.35;
    s.shakeMag = 10;
    s.player.scaleX = 1.35;
    s.player.scaleY = 0.72;

    if (heroId === 'bhaskar') soundFX.playYawn();
    else soundFX.playSuper();

    s.bubbles.push({
      id: s.nextId++,
      x: s.player.x,
      y: FLOOR_Y - PLAYER_R - 55,
      vy: -24,
      text: hero.superCallout,
      color: '#FDE047',
      life: 2.1,
      maxLife: 2.1,
      isSpeech: true,
    });

    if (heroId === 'abhilash') {
      s.items.forEach((item) => {
        if (item.category === 'hazard') {
          item.category = 'snack';
          item.kind = 'tiara';
          item.points = 250;
        }
      });
    }

    for (let i = 0; i < 26; i++) {
      const a = (Math.PI * 2 * i) / 26;
      const spd = 120 + Math.random() * 200;
      s.particles.push({
        x: s.player.x,
        y: FLOOR_Y - PLAYER_R,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        size: 5 + Math.random() * 4,
        color: i % 2 === 0 ? hero.accentColor : '#FDE047',
        life: 0.75,
        maxLife: 0.75,
        shape: 'star',
      });
    }
  }, [hero, heroId]);

  const bonkRival = useCallback(
    (rival: RivalBobble) => {
      const s = stateRef.current;
      if (rival.bonked) return;
      rival.bonked = true;
      rival.bonkTimer = 0.95;
      rival.scaleX = 1.55;
      rival.scaleY = 0.52;
      rival.vx = (rival.x < ARENA_W / 2 ? -1 : 1) * (240 + Math.random() * 140);
      rival.vy = -340;
      rival.vrot = (Math.random() > 0.5 ? 1 : -1) * 14;

      s.combo += 1;
      s.maxCombo = Math.max(s.maxCombo, s.combo);
      const pts = Math.round((180 + Math.min(s.combo, 12) * 20) * diffCfg.scoreMult);
      s.score += pts;
      s.totalBonks += 1;
      s.bonksByFriend[rival.memberId] += 1;
      if (s.superTimer <= 0) {
        s.hype = Math.min(100, s.hype + 14);
      }

      s.shakeTimer = 0.16;
      s.shakeMag = 6;
      soundFX.playBonk(s.combo);

      const member = SQUAD_BY_ID[rival.memberId];
      s.bubbles.push({
        id: s.nextId++,
        x: Math.max(120, Math.min(ARENA_W - 120, rival.x)),
        y: Math.max(60, rival.y - 48),
        vy: -36,
        text: pickRandom(member.bonkQuotes),
        color: member.accentColor,
        life: 1.5,
        maxLife: 1.5,
        isSpeech: true,
      });
      s.bubbles.push({
        id: s.nextId++,
        x: rival.x,
        y: rival.y,
        vy: -60,
        text: `BONK! +${pts}`,
        color: '#FDE047',
        life: 0.95,
        maxLife: 0.95,
      });

      s.items.push({
        id: s.nextId++,
        category: 'snack',
        kind: rival.memberId === 'abhilash' ? 'tiara' : pickRandom(['samosa', 'chai', 'maggi']),
        x: rival.x,
        y: rival.y,
        vx: (Math.random() - 0.5) * 110,
        vy: -140,
        r: 22,
        rot: 0,
        vrot: (Math.random() - 0.5) * 4,
        points: rival.memberId === 'abhilash' ? 250 : 140,
      });

      for (let i = 0; i < 14; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 80 + Math.random() * 190;
        s.particles.push({
          x: rival.x,
          y: rival.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: 4 + Math.random() * 4,
          color: i % 2 === 0 ? '#FDE047' : member.accentColor,
          life: 0.55,
          maxLife: 0.55,
          shape: 'star',
        });
      }
    },
    [diffCfg.scoreMult]
  );

  useEffect(() => {
    SQUAD_MEMBERS.forEach((m) => {
      const img = new Image();
      img.src = m.image;
      imagesRef.current[m.id] = img;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const s = stateRef.current;
      const k = e.key.toLowerCase();
      const c = e.code;
      if (c === 'ArrowLeft' || k === 'a' || c === 'KeyA') {
        e.preventDefault();
        s.keys.left = true;
      } else if (c === 'ArrowRight' || k === 'd' || c === 'KeyD') {
        e.preventDefault();
        s.keys.right = true;
      } else if (k === 'f' || c === 'KeyF' || k === 'w' || c === 'KeyW' || c === 'ArrowUp') {
        e.preventDefault();
        s.keys.fire = true;
        fireShot();
      } else if (k === 't' || c === 'KeyT') {
        e.preventDefault();
        triggerTaunt();
      } else if (c === 'Space') {
        e.preventDefault();
        triggerSuper();
      } else if (k === 'p' || c === 'KeyP' || c === 'Escape') {
        setPaused((prev) => !prev);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const s = stateRef.current;
      const k = e.key.toLowerCase();
      const c = e.code;
      if (c === 'ArrowLeft' || k === 'a' || c === 'KeyA') s.keys.left = false;
      else if (c === 'ArrowRight' || k === 'd' || c === 'KeyD') s.keys.right = false;
      else if (k === 'f' || c === 'KeyF' || k === 'w' || c === 'KeyW' || c === 'ArrowUp') {
        s.keys.fire = false;
      }
    };
    const onBlur = () => {
      stateRef.current.keys.left = false;
      stateRef.current.keys.right = false;
      stateRef.current.keys.fire = false;
      stateRef.current.pointerDown = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [fireShot, triggerSuper, triggerTaunt]);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let hudSyncAcc = 0;

    const spawnItem = () => {
      const s = stateRef.current;
      const diff = Math.min(2.1, (1 + s.time / 55) * diffCfg.speedMult);
      const bossId = s.bossEvent?.memberId;

      let hazardChance = Math.min(0.54, (0.28 + s.time * 0.0028) * diffCfg.spawnMult);
      if (bossId === 'abhilash') hazardChance = 0.3;
      const isHazard = Math.random() < hazardChance && !(s.superTimer > 0 && heroId === 'abhilash');

      let kind: SnackKind | HazardKind;
      let points = 100;
      if (isHazard) {
        kind = pickRandom<HazardKind>(['chappal', 'alarm', 'nowifi']);
      } else {
        const roll = Math.random();
        if (roll < 0.08) {
          kind = 'chili';
          points = 150;
        } else if (roll < 0.14) {
          kind = 'fart_bomb';
          points = 200;
        } else if (bossId === 'abhilash' && roll < 0.5) {
          kind = 'tiara';
          points = 250;
        } else if (roll < 0.24) {
          kind = 'tiara';
          points = 250;
        } else if (roll < 0.52) {
          kind = 'maggi';
          points = 160;
        } else if (roll < 0.78) {
          kind = 'chai';
          points = 130;
        } else {
          kind = 'samosa';
          points = 100;
        }
      }

      const x = 54 + Math.random() * (ARENA_W - 108);
      let vx = (Math.random() - 0.5) * 90;
      if (bossId === 'bishal') {
        vx = (x < ARENA_W / 2 ? -1 : 1) * (95 + Math.random() * 80);
      }

      s.items.push({
        id: s.nextId++,
        category: isHazard ? 'hazard' : 'snack',
        kind,
        x,
        y: -28,
        vx,
        vy: (155 + Math.random() * 95) * diff,
        r: isHazard ? 21 : 22,
        rot: (Math.random() - 0.5) * 0.6,
        vrot: (Math.random() - 0.5) * (isHazard ? 7 : 3),
        points,
      });
    };

    const spawnRival = () => {
      const s = stateRef.current;
      const others = SQUAD_MEMBERS.filter((m) => m.id !== heroId);
      const member = pickRandom(others);
      const fromLeft = Math.random() < 0.5;
      s.rivals.push({
        id: s.nextId++,
        memberId: member.id,
        x: fromLeft ? -44 : ARENA_W + 44,
        y: 110 + Math.random() * 140,
        vx: (fromLeft ? 1 : -1) * (155 + Math.random() * 110) * diffCfg.speedMult,
        vy: -130 - Math.random() * 80,
        r: 40,
        rot: 0,
        vrot: (fromLeft ? 1 : -1) * 2.2,
        scaleX: 1,
        scaleY: 1,
        bonked: false,
        bonkTimer: 0,
        life: 8.5,
      });
    };

    const step = (ts: number) => {
      const rawDt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const s = stateRef.current;

      if (s.running && !pausedRef.current) {
        const timeScale = s.superTimer > 0 && heroId === 'arnab' ? 0.42 : 1;
        const dt = rawDt * timeScale;
        s.time += rawDt;

        if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - rawDt);
        if (s.superTimer > 0) s.superTimer = Math.max(0, s.superTimer - rawDt);
        if (s.rapidFireTimer > 0) s.rapidFireTimer = Math.max(0, s.rapidFireTimer - rawDt);
        if (s.fireCooldown > 0) s.fireCooldown = Math.max(0, s.fireCooldown - rawDt);
        if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - rawDt);

        // Auto-fire while holding button or fire key
        if (s.keys.fire) {
          fireShot();
        } else if (s.pointerDown) {
          fireShot(s.pointerX, s.pointerY);
        }

        const moveSpeed = 620;
        if (s.keys.left) s.player.targetX -= moveSpeed * rawDt;
        if (s.keys.right) s.player.targetX += moveSpeed * rawDt;
        s.player.targetX = Math.max(PLAYER_R + 14, Math.min(ARENA_W - PLAYER_R - 14, s.player.targetX));

        const prevX = s.player.x;
        s.player.x += (s.player.targetX - s.player.x) * Math.min(1, rawDt * 18);
        s.player.vx = (s.player.x - prevX) / Math.max(0.001, rawDt);
        s.player.angle = Math.max(-0.22, Math.min(0.22, s.player.vx * 0.00032));
        s.player.scaleX += (1 - s.player.scaleX) * Math.min(1, rawDt * 11);
        s.player.scaleY += (1 - s.player.scaleY) * Math.min(1, rawDt * 11);

        if (s.superTimer > 0 && heroId === 'devid') {
          s.laserCooldown -= rawDt;
          if (s.laserCooldown <= 0) {
            s.laserCooldown = 0.22;
            s.lasers.push({ x: s.player.x - 16, y: FLOOR_Y - PLAYER_R - 20, life: 0.16 });
            s.lasers.push({ x: s.player.x + 16, y: FLOOR_Y - PLAYER_R - 20, life: 0.16 });
            soundFX.playLaser();
            s.items = s.items.filter((item) => {
              if (item.category === 'hazard' && Math.abs(item.x - s.player.x) < 120) {
                s.score += Math.round(120 * diffCfg.scoreMult);
                return false;
              }
              return true;
            });
          }
        }

        // Boss events
        if (s.bossEvent) {
          s.bossEvent.timer -= rawDt;
          if (s.bossEvent.timer <= 0) {
            s.bossEvent = null;
            s.bossCooldown = Math.max(8, 12 / diffCfg.spawnMult);
          }
        } else {
          s.bossCooldown -= rawDt;
          if (s.bossCooldown <= 0) {
            const bossMember = pickRandom(SQUAD_MEMBERS);
            s.bossEvent = {
              memberId: bossMember.id,
              timer: 6.5,
              duration: 6.5,
              title: bossMember.bossTitle,
              callout: bossMember.bossCallout,
            };
            soundFX.playBossAlert();
          }
        }

        // Spawn falling items & bouncing friends
        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0) {
          spawnItem();
          const pace = Math.max(0.24, (0.82 - s.time * 0.0055) / diffCfg.spawnMult);
          s.spawnTimer = s.bossEvent ? pace * 0.74 : pace;
        }

        s.rivalTimer -= dt;
        if (s.rivalTimer <= 0 && s.rivals.length < (difficulty === 'hard' ? 4 : 3)) {
          spawnRival();
          s.rivalTimer = Math.max(1.9, (4.6 - s.time * 0.025) / diffCfg.spawnMult);
        }

        // Update Player Shots (shoot down hazards AND bonk bouncing rivals!)
        for (let i = s.shots.length - 1; i >= 0; i--) {
          const shot = s.shots[i];
          shot.x += shot.vx * rawDt;
          shot.y += shot.vy * rawDt;
          let hit = false;

          // Shoot down falling hazards!
          for (let j = s.items.length - 1; j >= 0; j--) {
            const item = s.items[j];
            if (
              item.category === 'hazard' &&
              Math.hypot(shot.x - item.x, shot.y - item.y) < shot.r + item.r + 4
            ) {
              const pts = Math.round(95 * diffCfg.scoreMult);
              s.score += pts;
              s.combo += 1;
              s.maxCombo = Math.max(s.maxCombo, s.combo);
              s.hype = Math.min(100, s.hype + 6);
              s.bubbles.push({
                id: s.nextId++,
                x: item.x,
                y: item.y,
                vy: -55,
                text: `SHOT! +${pts}`,
                color: '#38BDF8',
                life: 0.7,
                maxLife: 0.7,
              });
              for (let k = 0; k < 8; k++) {
                s.particles.push({
                  x: item.x,
                  y: item.y,
                  vx: (Math.random() - 0.5) * 190,
                  vy: (Math.random() - 0.5) * 190,
                  size: 4,
                  color: '#FB923C',
                  life: 0.4,
                  maxLife: 0.4,
                  shape: 'circle',
                });
              }
              s.items.splice(j, 1);
              hit = true;
              break;
            }
          }

          // Shoot bouncing Rival Friends to BONK them!
          if (!hit) {
            for (const r of s.rivals) {
              if (!r.bonked && Math.hypot(shot.x - r.x, shot.y - r.y) < shot.r + r.r + 4) {
                bonkRival(r);
                hit = true;
                break;
              }
            }
          }

          if (hit || shot.y < -30 || shot.x < -30 || shot.x > ARENA_W + 30) {
            s.shots.splice(i, 1);
          }
        }

        // Update Falling Items
        const playerY = FLOOR_Y - PLAYER_R;
        const playerHitR = s.superTimer > 0 && heroId === 'bhaskar' ? PLAYER_R * 1.65 : PLAYER_R;

        for (let i = s.items.length - 1; i >= 0; i--) {
          const item = s.items[i];
          if (s.bossEvent?.memberId === 'bhaskar') item.vx += 240 * dt;

          if (
            s.superTimer > 0 &&
            item.category === 'snack' &&
            (heroId === 'bhaskar' || heroId === 'bishal')
          ) {
            const dx = s.player.x - item.x;
            const dy = playerY - item.y;
            const dist = Math.hypot(dx, dy) || 1;
            item.vx += (dx / dist) * 800 * rawDt;
            item.vy += (dy / dist) * 800 * rawDt;
          }

          item.x += item.vx * dt;
          item.y += item.vy * dt;
          item.vy += 150 * dt;
          item.rot += item.vrot * dt;

          if (item.x < item.r + 8) {
            item.x = item.r + 8;
            item.vx = Math.abs(item.vx) * 0.85;
          } else if (item.x > ARENA_W - item.r - 8) {
            item.x = ARENA_W - item.r - 8;
            item.vx = -Math.abs(item.vx) * 0.85;
          }

          const dist = Math.hypot(item.x - s.player.x, item.y - playerY);
          if (dist < playerHitR + item.r - 4) {
            if (item.category === 'snack') {
              s.combo += 1;
              s.maxCombo = Math.max(s.maxCombo, s.combo);
              s.snacksCollected += 1;
              const mult = (s.superTimer > 0 && heroId === 'abhilash' ? 3 : 1) * diffCfg.scoreMult;
              const gained = Math.round((item.points + Math.min(s.combo, 15) * 10) * mult);
              s.score += gained;
              if (s.superTimer <= 0) {
                s.hype = Math.min(100, s.hype + (item.kind === 'tiara' ? 18 : 10));
              }
              s.player.scaleX = 1.24;
              s.player.scaleY = 0.78;

              if (item.kind === 'chili') {
                s.rapidFireTimer = 6.5;
                soundFX.playSuper();
                s.bubbles.push({
                  id: s.nextId++,
                  x: s.player.x,
                  y: playerY - PLAYER_R - 45,
                  vy: -24,
                  text: 'MIRCHI TRIPLE-FIRE!!',
                  color: '#FB923C',
                  life: 1.6,
                  maxLife: 1.6,
                  isSpeech: true,
                });
              } else if (item.kind === 'fart_bomb') {
                // Whoopee Fart Bomb blasts EVERY hazard on screen!
                soundFX.playYawn();
                s.shakeTimer = 0.35;
                s.shakeMag = 11;
                let cleared = 0;
                s.items = s.items.filter((other) => {
                  if (other.category === 'hazard') {
                    cleared += 1;
                    return false;
                  }
                  return true;
                });
                s.rivals.forEach((r) => {
                  if (!r.bonked) bonkRival(r);
                });
                const fartBonus = Math.round((cleared * 120 + 250) * diffCfg.scoreMult);
                s.score += fartBonus;
                s.bubbles.push({
                  id: s.nextId++,
                  x: s.player.x,
                  y: playerY - PLAYER_R - 48,
                  vy: -22,
                  text: `WHOOPEE FART CLEAR! +${fartBonus}`,
                  color: '#A3E635',
                  life: 1.7,
                  maxLife: 1.7,
                  isSpeech: true,
                });
              } else {
                soundFX.playCatch(s.combo);
                s.bubbles.push({
                  id: s.nextId++,
                  x: item.x,
                  y: item.y - 12,
                  vy: -55,
                  text: `+${gained}`,
                  color: item.kind === 'tiara' ? '#F472B6' : '#FDE047',
                  life: 0.85,
                  maxLife: 0.85,
                });
              }

              s.items.splice(i, 1);
              continue;
            } else {
              if (s.invulnTimer <= 0 && s.superTimer <= 0) {
                s.lives -= 1;
                s.combo = 0;
                s.invulnTimer = 1.4;
                s.shakeTimer = 0.3;
                s.shakeMag = 11;
                s.player.scaleX = 1.45;
                s.player.scaleY = 0.58;
                soundFX.playHurt();

                if (s.bossEvent) s.nemesisId = s.bossEvent.memberId;
                const hitText =
                  item.kind === 'chappal'
                    ? 'UDTI CHAPPAL!!'
                    : item.kind === 'alarm'
                      ? '6AM ALARM!!'
                      : 'WIFI GAYA!!';
                s.bubbles.push({
                  id: s.nextId++,
                  x: s.player.x,
                  y: playerY - PLAYER_R - 38,
                  vy: -38,
                  text: hitText,
                  color: '#FB7185',
                  life: 1.35,
                  maxLife: 1.35,
                  isSpeech: true,
                });

                s.items.splice(i, 1);

                if (s.lives <= 0) {
                  s.running = false;
                  soundFX.playGameOver();
                  onGameOverRef.current({
                    mode: 'havoc',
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
                    nemesisId: s.nemesisId,
                  });
                  return;
                }
                continue;
              } else if (s.superTimer > 0) {
                s.score += Math.round(90 * diffCfg.scoreMult);
                soundFX.playBonk(4);
                s.items.splice(i, 1);
                continue;
              }
            }
          }

          if (item.y > ARENA_H + 50) {
            s.items.splice(i, 1);
          }
        }

        // Update Rival Bobbleheads
        for (let i = s.rivals.length - 1; i >= 0; i--) {
          const r = s.rivals[i];
          r.x += r.vx * dt;
          r.y += r.vy * dt;
          r.vy += 320 * dt;
          r.rot += r.vrot * dt;
          r.scaleX += (1 - r.scaleX) * Math.min(1, rawDt * 8);
          r.scaleY += (1 - r.scaleY) * Math.min(1, rawDt * 8);

          if (!r.bonked) {
            r.life -= dt;
            if (r.y > FLOOR_Y - r.r) {
              r.y = FLOOR_Y - r.r;
              r.vy = -340 - Math.random() * 95;
            }
            if (r.x < r.r + 12 && r.vx < 0) {
              r.x = r.r + 12;
              r.vx = Math.abs(r.vx);
            } else if (r.x > ARENA_W - r.r - 12 && r.vx > 0) {
              r.x = ARENA_W - r.r - 12;
              r.vx = -Math.abs(r.vx);
            }
            if (Math.hypot(r.x - s.player.x, r.y - playerY) < r.r + playerHitR - 6) {
              bonkRival(r);
            }
            if (r.life <= 0) s.rivals.splice(i, 1);
          } else {
            r.bonkTimer -= rawDt;
            if (r.bonkTimer <= 0 || r.y < -90 || r.x < -90 || r.x > ARENA_W + 90) {
              s.rivals.splice(i, 1);
            }
          }
        }

        // Particles, Bubbles, Lasers
        for (let i = s.particles.length - 1; i >= 0; i--) {
          const p = s.particles[i];
          p.x += p.vx * rawDt;
          p.y += p.vy * rawDt;
          p.vy += 180 * rawDt;
          p.life -= rawDt;
          if (p.life <= 0) s.particles.splice(i, 1);
        }
        for (let i = s.bubbles.length - 1; i >= 0; i--) {
          const b = s.bubbles[i];
          b.y += b.vy * rawDt;
          b.life -= rawDt;
          if (b.life <= 0) s.bubbles.splice(i, 1);
        }
        for (let i = s.lasers.length - 1; i >= 0; i--) {
          s.lasers[i].life -= rawDt;
          if (s.lasers[i].life <= 0) s.lasers.splice(i, 1);
        }

        hudSyncAcc += rawDt;
        if (hudSyncAcc >= 0.08) {
          hudSyncAcc = 0;
          setHud({
            score: s.score,
            combo: s.combo,
            lives: s.lives,
            hype: Math.round(s.hype),
            superActive: s.superTimer > 0,
            rapidFire: s.rapidFireTimer > 0,
            timeSec: Math.floor(s.time),
          });
        }
      }

      // === RENDER ===
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          if (canvas.width !== ARENA_W * dpr || canvas.height !== ARENA_H * dpr) {
            canvas.width = ARENA_W * dpr;
            canvas.height = ARENA_H * dpr;
          }
          ctx.save();
          ctx.scale(dpr, dpr);

          if (s.shakeTimer > 0) {
            ctx.translate(
              (Math.random() - 0.5) * s.shakeMag * 2,
              (Math.random() - 0.5) * s.shakeMag * 2
            );
          }

          const wallGrad = ctx.createLinearGradient(0, 0, 0, ARENA_H);
          wallGrad.addColorStop(0, '#161C2E');
          wallGrad.addColorStop(1, '#1E263D');
          ctx.fillStyle = wallGrad;
          ctx.fillRect(0, 0, ARENA_W, ARENA_H);

          // Spinning Ceiling Fan
          ctx.save();
          ctx.translate(ARENA_W / 2, 26);
          const fanAngle = s.time * (s.bossEvent?.memberId === 'bishal' ? 14 : 3.5);
          ctx.fillStyle = '#475569';
          ctx.fillRect(-4, -26, 8, 26);
          ctx.fillStyle = '#64748B';
          [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].forEach((offset) => {
            const bx = Math.cos(fanAngle + offset) * 115;
            ctx.beginPath();
            ctx.ellipse(bx * 0.55, 2, Math.abs(bx) * 0.45 + 14, 6, 0, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.restore();

          ctx.fillStyle = '#2A2220';
          ctx.fillRect(0, FLOOR_Y, ARENA_W, ARENA_H - FLOOR_Y);
          ctx.fillStyle = '#3F322E';
          ctx.fillRect(0, FLOOR_Y, ARENA_W, 5);

          // Boss Cameo
          if (s.bossEvent) {
            const bm = SQUAD_BY_ID[s.bossEvent.memberId];
            drawFriendSticker(ctx, bm, imagesRef.current[bm.id], 68, 70 + Math.sin(s.time * 9) * 5, 36, {
              superActive: true,
              showName: false,
              time: s.time,
            });
            ctx.save();
            ctx.font = '800 13px "Bricolage Grotesque", sans-serif';
            const txt = `${bm.name.toUpperCase()}: ${s.bossEvent.callout}`;
            const tw = ctx.measureText(txt).width;
            ctx.fillStyle = '#F8FAFC';
            drawRoundedRect(ctx, 118, 46, tw + 26, 36, 10);
            ctx.fill();
            ctx.strokeStyle = bm.accentColor;
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.fillStyle = '#0F172A';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(txt, 131, 64);
            ctx.restore();
          }

          // Hero Shots
          s.shots.forEach((shot) => {
            ctx.save();
            ctx.translate(shot.x, shot.y);
            ctx.rotate(shot.rot);
            ctx.fillStyle = hero.accentColor;
            drawRoundedRect(ctx, -14, -5, 28, 10, 5);
            ctx.fill();
            ctx.fillStyle = '#FEF08A';
            ctx.beginPath();
            ctx.arc(10, 0, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });

          // Devid Lasers
          s.lasers.forEach((l) => {
            ctx.save();
            ctx.strokeStyle = 'rgba(251, 146, 60, 0.9)';
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(l.x, l.y);
            ctx.lineTo(l.x, 0);
            ctx.stroke();
            ctx.restore();
          });

          s.items.forEach((item) => drawFallingItem(ctx, item, s.time));

          s.rivals.forEach((r) => {
            const member = SQUAD_BY_ID[r.memberId];
            drawFriendSticker(ctx, member, imagesRef.current[r.memberId], r.x, r.y, r.r, {
              scaleX: r.scaleX,
              scaleY: r.scaleY,
              angle: r.rot,
              bonked: r.bonked,
              showName: !r.bonked,
              time: s.time,
            });
            if (!r.bonked) {
              ctx.save();
              ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
              ctx.fillStyle = '#FDE047';
              ctx.textAlign = 'center';
              ctx.fillText('SHOOT / BONK!', r.x, r.y - r.r - 12);
              ctx.restore();
            }
          });

          const blinkHide = s.invulnTimer > 0 && Math.floor(s.time * 16) % 2 === 0;
          if (!blinkHide) {
            const drawR = s.superTimer > 0 && heroId === 'bhaskar' ? PLAYER_R * 1.48 : PLAYER_R;
            const py = FLOOR_Y - drawR + Math.sin(s.time * 6) * 2.5;
            drawFriendSticker(ctx, hero, imagesRef.current[heroId], s.player.x, py, drawR, {
              scaleX: s.player.scaleX,
              scaleY: s.player.scaleY,
              angle: s.superTimer > 0 && heroId === 'bishal' ? s.time * 16 : s.player.angle,
              superActive: s.superTimer > 0 || s.rapidFireTimer > 0,
              sidewaysOverride: s.superTimer > 0 && heroId === 'arnab',
              showName: true,
              time: s.time,
            });
          }

          s.particles.forEach((p) => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });

          s.bubbles.forEach((b) => {
            ctx.save();
            ctx.globalAlpha = Math.min(1, (b.life / b.maxLife) * 1.6);
            if (b.isSpeech) {
              ctx.font = '800 13px "Bricolage Grotesque", sans-serif';
              const tw = ctx.measureText(b.text).width;
              const bx = Math.max(12, Math.min(ARENA_W - tw - 32, b.x - tw / 2 - 10));
              const by = Math.max(16, b.y - 16);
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
              ctx.font = '800 17px "JetBrains Mono", monospace';
              ctx.textAlign = 'center';
              ctx.lineWidth = 4;
              ctx.strokeStyle = '#0F172A';
              ctx.strokeText(b.text, b.x, b.y);
              ctx.fillStyle = b.color;
              ctx.fillText(b.text, b.x, b.y);
            }
            ctx.restore();
          });

          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [bestScore, bonkRival, diffCfg, difficulty, fireShot, hero, heroId]);

  const mapPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * ARENA_W,
      y: ((clientY - rect.top) / rect.height) * ARENA_H,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pausedRef.current) return;
    const pt = mapPointer(e.clientX, e.clientY);
    if (!pt) return;
    stateRef.current.player.targetX = pt.x;
    stateRef.current.pointerX = pt.x;
    stateRef.current.pointerY = pt.y;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pausedRef.current) return;
    const pt = mapPointer(e.clientX, e.clientY);
    if (!pt) return;
    const s = stateRef.current;
    s.pointerDown = true;
    s.pointerX = pt.x;
    s.pointerY = pt.y;
    s.player.targetX = pt.x;

    // Direct bonk if clicking straight on a bouncing rival; otherwise fire weapon toward pointer!
    let hitRival = false;
    for (const r of s.rivals) {
      if (!r.bonked && Math.hypot(pt.x - r.x, pt.y - r.y) <= r.r + 22) {
        bonkRival(r);
        hitRival = true;
        break;
      }
    }
    if (!hitRival) {
      fireShot(pt.x, pt.y);
    }
  };

  const handlePointerUp = () => {
    stateRef.current.pointerDown = false;
  };

  const superReady = hud.hype >= 100 && !hud.superActive;

  return (
    <div className="w-full max-w-[1040px] mx-auto px-4 py-3.5 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#192033] border border-slate-700/70 rounded-xl px-4 py-3">
        <div className="flex items-center gap-3.5">
          <FaceAvatar member={hero} size="sm" />
          <div>
            <div className="flex items-center gap-2 text-sm">
              <span className="font-display font-bold text-[#F5F2EB]">{hero.name}</span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="text-xs font-semibold text-amber-400">
                {diffCfg.label} ({diffCfg.scoreMult}x)
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              {[0, 1, 2].map((idx) => (
                <Heart
                  key={idx}
                  className={`w-4 h-4 ${
                    idx < hud.lives ? 'text-rose-500 fill-rose-500' : 'text-slate-600'
                  }`}
                />
              ))}
              <span className="ml-1 text-xs font-mono tabular-nums text-slate-300">
                {hud.lives}/3 HP
              </span>
              {hud.rapidFire && (
                <span className="ml-2 text-xs font-bold text-orange-400">
                  Mirchi Rapid-Fire
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div>
            <div className="text-xs text-slate-400">Score</div>
            <div className="font-mono font-bold text-xl tabular-nums text-amber-400 leading-tight">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Combo</div>
            <div className="font-mono font-bold text-xl tabular-nums text-[#F5F2EB] leading-tight">
              {hud.combo}x
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fireShot()}
            className="px-3 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Crosshair className="w-3.5 h-3.5" />
            Fire (Click / F)
          </button>

          <button
            type="button"
            onClick={triggerTaunt}
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Megaphone className="w-3.5 h-3.5" />
            Roast (T)
          </button>

          <button
            type="button"
            onClick={triggerSuper}
            disabled={!superReady}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
              superReady
                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                : hud.superActive
                  ? 'bg-amber-500/25 text-amber-300 border border-amber-400/50 cursor-default'
                  : 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            {hud.superActive ? 'Super Active' : superReady ? 'Super (Space)' : `${hud.hype}%`}
          </button>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Resume' : 'Pause'}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={resetSimulation}
            aria-label="Restart"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="relative w-full aspect-[960/560] rounded-2xl overflow-hidden border border-slate-700/80 bg-[#141A2A] shadow-2xl">
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="w-full h-full block touch-none cursor-crosshair select-none"
        />

        {paused && (
          <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-6">
            <div className="bg-[#192033] border border-slate-700 rounded-2xl p-6 max-w-sm w-full text-center space-y-4">
              <h2 className="font-display font-bold text-2xl text-[#F5F2EB]">
                Game Paused
              </h2>
              <p className="text-sm text-slate-400">
                Move with Mouse or A/D. Click or hold F to shoot down chappals and blast roommates. Grab Mirchi for triple-fire and Fart Bombs to nuke the screen.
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

      {/* Mobile/Tablet + PC Thumb Controls Bar */}
      <div className="arcade-panel rounded-xl px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 select-none">
        <div className="flex items-center gap-2">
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
              e.currentTarget.setPointerCapture(e.pointerId);
              stateRef.current.keys.fire = true;
              fireShot();
            }}
            onPointerUp={(e) => {
              stateRef.current.keys.fire = false;
              e.currentTarget.blur();
            }}
            onPointerCancel={() => (stateRef.current.keys.fire = false)}
            onLostPointerCapture={() => (stateRef.current.keys.fire = false)}
            className="arcade-btn-secondary min-h-[44px] px-3.5 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-extrabold whitespace-nowrap shrink-0 touch-none cursor-pointer"
          >
            Hold Fire (F)
          </button>
        </div>

        <button
          type="button"
          onClick={onExitToMenu}
          className="text-xs font-bold text-slate-300 hover:text-amber-400 underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Switch Mode / Fighter
        </button>
      </div>
    </div>
  );
}
