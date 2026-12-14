import { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, Pause, Play, RotateCcw, Zap } from 'lucide-react';
import {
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
  bestScore: number;
  onGameOver: (summary: GameRunSummary) => void;
  onExitToMenu: () => void;
}

const ARENA_W = 960;
const ARENA_H = 560;
const FLOOR_Y = 508;
const PLAYER_R = 46;

type SnackKind = 'samosa' | 'chai' | 'maggi' | 'tiara';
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
  taunt: string;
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

  // Character-specific background prop
  if (member.id === 'bishal') {
    // Spinning ceiling fan blades behind Bishal's head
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
    // Fiery orange mastermind aura
    const grad = ctx.createRadialGradient(0, 0, radius * 0.6, 0, 0, radius * 1.65);
    grad.addColorStop(0, 'rgba(251, 146, 60, 0.55)');
    grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.65, 0, Math.PI * 2);
    ctx.fill();
  }

  if (member.id === 'abhilash') {
    // Twinkling royal sparkles around Abhilash's crown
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
    // Fluffy hostel pillow under horizontal Arnab
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, -radius - 12, radius * 0.45, (radius + 12) * 2, 22, 11);
    ctx.fill();
    ctx.stroke();
  }

  // Drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.arc(0, 5, radius + 3, 0, Math.PI * 2);
  ctx.fill();

  // Outer comic sticker ring
  ctx.fillStyle = superActive ? '#FDE047' : '#F8FAFC';
  ctx.beginPath();
  ctx.arc(0, 0, radius + 4.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = member.accentColor;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, radius + 2, 0, Math.PI * 2);
  ctx.stroke();

  // Clipped real photo face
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
    const drawSize = (radius * 2) * member.canvasZoom;
    const scale = drawSize / minSide;
    const dw = iw * scale;
    const dh = ih * scale;
    const offsetX = -(member.canvasCropX - 0.5) * dw;
    const offsetY = -(member.canvasCropY - 0.5) * dh;
    ctx.drawImage(img, -dw / 2 + offsetX, -dh / 2 + offsetY, dw, dh);
  } else {
    ctx.fillStyle = member.accentColor;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.fillStyle = '#0F172A';
    ctx.font = `800 ${Math.round(radius * 0.7)}px "Bricolage Grotesque", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(member.name.slice(0, 2).toUpperCase(), 0, 2);
  }

  // Tint flash if bonked
  if (bonked) {
    ctx.fillStyle = 'rgba(244, 63, 94, 0.28)';
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  }
  ctx.restore();

  // Bhaskar sonic yawn rings during super
  if (member.id === 'bhaskar' && superActive) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
    ctx.lineWidth = 3;
    const pulse = (time * 120) % 90;
    ctx.beginPath();
    ctx.arc(0, 8, radius + pulse, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Dizzy spinning stars when bonked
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

  // Crisp name tag underneath (upright)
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
    // Subtle warm glow behind collectibles
    ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, item.r + 8, 0, Math.PI * 2);
    ctx.fill();

    if (item.kind === 'samosa') {
      // Crispy golden samosa triangle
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
      // Flaky crust dots
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(-4, 2, 3, 0, Math.PI * 2);
      ctx.arc(6, 7, 2.5, 0, Math.PI * 2);
      ctx.arc(0, -6, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === 'chai') {
      // Cutting chai glass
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
      // Milky foam top
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(-13, -14, 26, 6);
      // Steam squiggles
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-5, -18);
      ctx.quadraticCurveTo(-8, -24, -4, -29);
      ctx.moveTo(5, -18);
      ctx.quadraticCurveTo(8, -24, 4, -29);
      ctx.stroke();
    } else if (item.kind === 'maggi') {
      // Midnight Maggi noodle bowl
      ctx.fillStyle = '#EF4444';
      ctx.strokeStyle = '#7F1D1D';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 2, 20, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Wavy golden noodles
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 3.5;
      for (let i = -11; i <= 11; i += 7) {
        ctx.beginPath();
        ctx.moveTo(i, 2);
        ctx.quadraticCurveTo(i - 4, -6, i + 2, -12);
        ctx.stroke();
      }
    } else if (item.kind === 'tiara') {
      // Abhilash's legendary sparkly pink & gold tiara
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
      // Pink gems
      ctx.fillStyle = '#EC4899';
      ctx.beginPath();
      ctx.arc(0, -4, 4.5, 0, Math.PI * 2);
      ctx.arc(-11, 2, 2.5, 0, Math.PI * 2);
      ctx.arc(11, 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Hazard danger halo
    ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, item.r + 7, 0, Math.PI * 2);
    ctx.fill();

    if (item.kind === 'chappal') {
      // Flying rubber chappal (slipper)
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, -12, -23, 24, 46, 12);
      ctx.fill();
      ctx.stroke();
      // White rubber strap V
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-9, 6);
      ctx.lineTo(0, -11);
      ctx.lineTo(9, 6);
      ctx.stroke();
      // Danger label
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.arc(0, -11, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === 'alarm') {
      // Vibrating 6AM Alarm Clock
      const jitter = Math.sin(time * 45) * 2.5;
      ctx.translate(jitter, 0);
      ctx.fillStyle = '#F43F5E';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 2, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Bells
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(-13, -14, 6, 0, Math.PI * 2);
      ctx.arc(13, -14, 6, 0, Math.PI * 2);
      ctx.fill();
      // White clock face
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
      // No WiFi warning box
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
  bestScore,
  onGameOver,
  onExitToMenu,
}: HostelHavocGameProps) {
  const hero = SQUAD_BY_ID[heroId];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<Partial<Record<SquadId, HTMLImageElement>>>({});

  const [paused, setPaused] = useState(false);
  const [hud, setHud] = useState({
    score: 0,
    combo: 0,
    lives: 3,
    hype: 0,
    superActive: false,
    bossTitle: null as string | null,
    bossMemberId: null as SquadId | null,
    timeSec: 0,
  });

  const pausedRef = useRef(false);
  pausedRef.current = paused;

  // Mutable simulation state stored in a ref for clean 60fps loop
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
      hopY: 0,
      vy: 0,
    },
    keys: { left: false, right: false },
    items: [] as FallingItem[],
    rivals: [] as RivalBobble[],
    bubbles: [] as FloatingBubble[],
    particles: [] as Particle[],
    lasers: [] as LaserBeam[],
    spawnTimer: 0.4,
    rivalTimer: 2.2,
    bossCooldown: 13,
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
        hopY: 0,
        vy: 0,
      },
      keys: { left: false, right: false },
      items: [],
      rivals: [],
      bubbles: [
        {
          id: 99999,
          x: ARENA_W / 2,
          y: FLOOR_Y - PLAYER_R - 45,
          vy: -18,
          text: hero.selectQuote.replace(/"/g, ''),
          color: hero.accentColor,
          life: 2.0,
          maxLife: 2.0,
          isSpeech: true,
        },
      ],
      particles: [],
      lasers: [],
      spawnTimer: 0.45,
      rivalTimer: 2.0,
      bossCooldown: 12,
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
      bossTitle: null,
      bossMemberId: null,
      timeSec: 0,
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

    if (heroId === 'bhaskar') {
      soundFX.playYawn();
    } else {
      soundFX.playSuper();
    }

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

    // Abhilash immediately converts all active hazards into Golden Tiaras!
    if (heroId === 'abhilash') {
      s.items.forEach((item) => {
        if (item.category === 'hazard') {
          item.category = 'snack';
          item.kind = 'tiara';
          item.points = 250;
          for (let i = 0; i < 6; i++) {
            s.particles.push({
              x: item.x,
              y: item.y,
              vx: (Math.random() - 0.5) * 180,
              vy: (Math.random() - 0.5) * 180,
              size: 5,
              color: i % 2 === 0 ? '#FACC15' : '#F472B6',
              life: 0.5,
              maxLife: 0.5,
              shape: 'star',
            });
          }
        }
      });
    }

    // Burst celebration particles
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

  const bonkRival = useCallback((rival: RivalBobble) => {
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
    const pts = 180 + Math.min(s.combo, 12) * 20;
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

    // Drop a bonus snack right out of the bonked friend!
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
  }, []);

  // Preload all 5 squad faces
  useEffect(() => {
    SQUAD_MEMBERS.forEach((m) => {
      const img = new Image();
      img.src = m.image;
      imagesRef.current[m.id] = img;
    });
  }, []);

  // Reset when hero changes
  useEffect(() => {
    resetSimulation();
  }, [resetSimulation]);

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const s = stateRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        s.keys.left = true;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        s.keys.right = true;
      } else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        triggerSuper();
      } else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        setPaused((prev) => !prev);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const s = stateRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        s.keys.left = false;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        s.keys.right = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [triggerSuper]);

  // Main 60fps animation loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let hudSyncAcc = 0;

    const spawnItem = () => {
      const s = stateRef.current;
      const diff = Math.min(1.85, 1 + s.time / 55);
      const bossId = s.bossEvent?.memberId;

      // Hazard ratio climbs gradually with survival time
      let hazardChance = Math.min(0.46, 0.25 + s.time * 0.0028);
      if (bossId === 'abhilash') hazardChance = 0.3;
      const isHazard = Math.random() < hazardChance && !(s.superTimer > 0 && heroId === 'abhilash');

      let kind: SnackKind | HazardKind;
      let points = 100;
      if (isHazard) {
        kind = pickRandom<HazardKind>(['chappal', 'alarm', 'nowifi']);
      } else {
        const roll = Math.random();
        if (bossId === 'abhilash' && roll < 0.45) {
          kind = 'tiara';
          points = 250;
        } else if (roll < 0.12) {
          kind = 'tiara';
          points = 250;
        } else if (roll < 0.42) {
          kind = 'maggi';
          points = 160;
        } else if (roll < 0.72) {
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
        // Fan overdrive flings items outward from center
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
        y: 120 + Math.random() * 140,
        vx: (fromLeft ? 1 : -1) * (155 + Math.random() * 110),
        vy: -130 - Math.random() * 80,
        r: 40,
        rot: 0,
        vrot: (fromLeft ? 1 : -1) * 2.2,
        scaleX: 1,
        scaleY: 1,
        bonked: false,
        bonkTimer: 0,
        life: 8.5,
        taunt: pickRandom(member.catchQuotes),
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

        // Timers
        if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - rawDt);
        if (s.superTimer > 0) s.superTimer = Math.max(0, s.superTimer - rawDt);
        if (s.shakeTimer > 0) s.shakeTimer = Math.max(0, s.shakeTimer - rawDt);

        // Player movement (always snappy at full rawDt even during Arnab slow-mo!)
        const moveSpeed = 620;
        if (s.keys.left) s.player.targetX -= moveSpeed * rawDt;
        if (s.keys.right) s.player.targetX += moveSpeed * rawDt;
        s.player.targetX = Math.max(PLAYER_R + 14, Math.min(ARENA_W - PLAYER_R - 14, s.player.targetX));

        const prevX = s.player.x;
        s.player.x += (s.player.targetX - s.player.x) * Math.min(1, rawDt * 18);
        s.player.vx = (s.player.x - prevX) / Math.max(0.001, rawDt);
        s.player.angle = Math.max(-0.22, Math.min(0.22, s.player.vx * 0.00032));

        // Squash & stretch elastic return
        s.player.scaleX += (1 - s.player.scaleX) * Math.min(1, rawDt * 11);
        s.player.scaleY += (1 - s.player.scaleY) * Math.min(1, rawDt * 11);

        // Super move active effects
        if (s.superTimer > 0) {
          if (heroId === 'devid') {
            s.laserCooldown -= rawDt;
            if (s.laserCooldown <= 0) {
              s.laserCooldown = 0.22;
              s.lasers.push({ x: s.player.x - 16, y: FLOOR_Y - PLAYER_R - 20, life: 0.16 });
              s.lasers.push({ x: s.player.x + 16, y: FLOOR_Y - PLAYER_R - 20, life: 0.16 });
              soundFX.playLaser();
              // Vaporize hazards above Devid
              s.items = s.items.filter((item) => {
                if (item.category === 'hazard' && Math.abs(item.x - s.player.x) < 120) {
                  s.score += 120;
                  s.bubbles.push({
                    id: s.nextId++,
                    x: item.x,
                    y: item.y,
                    vy: -48,
                    text: 'COOKED! +120',
                    color: '#FB923C',
                    life: 0.75,
                    maxLife: 0.75,
                  });
                  for (let k = 0; k < 8; k++) {
                    s.particles.push({
                      x: item.x,
                      y: item.y,
                      vx: (Math.random() - 0.5) * 190,
                      vy: (Math.random() - 0.5) * 190,
                      size: 5,
                      color: '#FB923C',
                      life: 0.4,
                      maxLife: 0.4,
                      shape: 'circle',
                    });
                  }
                  return false;
                }
                return true;
              });
            }
          }
          if (heroId === 'bishal') {
            // Smoke rings puff out during cyclone
            if (Math.random() < rawDt * 12) {
              s.particles.push({
                x: s.player.x + (Math.random() - 0.5) * 40,
                y: FLOOR_Y - PLAYER_R - 10,
                vx: (Math.random() - 0.5) * 120,
                vy: -90 - Math.random() * 80,
                size: 12 + Math.random() * 10,
                color: 'rgba(226, 232, 240, 0.55)',
                life: 0.8,
                maxLife: 0.8,
                shape: 'ring',
              });
            }
          }
        }

        // Boss Event scheduling
        if (s.bossEvent) {
          s.bossEvent.timer -= rawDt;
          if (s.bossEvent.timer <= 0) {
            s.bossEvent = null;
            s.bossCooldown = 12 + Math.random() * 4;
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
            if (bossMember.id === 'bhaskar') {
              soundFX.playYawn();
            }
          }
        }

        // Spawning falling snacks & hazards
        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0) {
          spawnItem();
          const pace = Math.max(0.32, 0.86 - s.time * 0.006);
          s.spawnTimer = s.bossEvent ? pace * 0.72 : pace;
        }

        // Spawning bouncing rival friend heads
        s.rivalTimer -= dt;
        if (s.rivalTimer <= 0 && s.rivals.length < 3) {
          spawnRival();
          s.rivalTimer = Math.max(2.6, 5.2 - s.time * 0.025);
        }

        // Update falling items
        const playerY = FLOOR_Y - PLAYER_R;
        const playerHitR =
          s.superTimer > 0 && heroId === 'bhaskar' ? PLAYER_R * 1.65 : PLAYER_R;

        for (let i = s.items.length - 1; i >= 0; i--) {
          const item = s.items[i];

          // Bhaskar Yawn Hurricane boss pushes everything sideways with wind
          if (s.bossEvent?.memberId === 'bhaskar') {
            item.vx += 240 * dt;
          }

          // Super vacuum pull for Bhaskar & Bishal on snacks
          if (
            s.superTimer > 0 &&
            item.category === 'snack' &&
            (heroId === 'bhaskar' || heroId === 'bishal')
          ) {
            const dx = s.player.x - item.x;
            const dy = playerY - item.y;
            const dist = Math.hypot(dx, dy) || 1;
            const pull = heroId === 'bhaskar' ? 920 : 650;
            item.vx += (dx / dist) * pull * rawDt;
            item.vy += (dy / dist) * pull * rawDt;
          }

          // Super hazard repel for Bhaskar & Bishal
          if (
            s.superTimer > 0 &&
            item.category === 'hazard' &&
            (heroId === 'bhaskar' || heroId === 'bishal')
          ) {
            const dx = item.x - s.player.x;
            const dy = item.y - playerY;
            const dist = Math.hypot(dx, dy);
            if (dist < 175) {
              item.vx = (dx / (dist || 1)) * 460;
              item.vy = -340;
            }
          }

          item.x += item.vx * dt;
          item.y += item.vy * dt;
          item.vy += 150 * dt;
          item.rot += item.vrot * dt;

          // Bounce off side walls
          if (item.x < item.r + 8) {
            item.x = item.r + 8;
            item.vx = Math.abs(item.vx) * 0.85;
          } else if (item.x > ARENA_W - item.r - 8) {
            item.x = ARENA_W - item.r - 8;
            item.vx = -Math.abs(item.vx) * 0.85;
          }

          // Player collision check
          const dist = Math.hypot(item.x - s.player.x, item.y - playerY);
          if (dist < playerHitR + item.r - 4) {
            if (item.category === 'snack') {
              s.combo += 1;
              s.maxCombo = Math.max(s.maxCombo, s.combo);
              s.snacksCollected += 1;
              const mult = s.superTimer > 0 && heroId === 'abhilash' ? 3 : 1;
              const gained = (item.points + Math.min(s.combo, 15) * 10) * mult;
              s.score += gained;
              if (s.superTimer <= 0) {
                s.hype = Math.min(100, s.hype + (item.kind === 'tiara' ? 18 : 10));
              }
              s.player.scaleX = 1.24;
              s.player.scaleY = 0.78;
              soundFX.playCatch(s.combo);

              s.bubbles.push({
                id: s.nextId++,
                x: item.x,
                y: item.y - 12,
                vy: -55,
                text: s.combo >= 5 && s.combo % 5 === 0 ? `${s.combo}x COMBO! +${gained}` : `+${gained}`,
                color: item.kind === 'tiara' ? '#F472B6' : '#FDE047',
                life: 0.85,
                maxLife: 0.85,
              });

              if (s.combo % 6 === 0) {
                s.bubbles.push({
                  id: s.nextId++,
                  x: s.player.x,
                  y: playerY - PLAYER_R - 42,
                  vy: -22,
                  text: pickRandom(hero.catchQuotes),
                  color: hero.accentColor,
                  life: 1.25,
                  maxLife: 1.25,
                  isSpeech: true,
                });
              }

              for (let k = 0; k < 8; k++) {
                s.particles.push({
                  x: item.x,
                  y: item.y,
                  vx: (Math.random() - 0.5) * 160,
                  vy: -60 - Math.random() * 120,
                  size: 4,
                  color: item.kind === 'tiara' ? '#F472B6' : '#FACC15',
                  life: 0.45,
                  maxLife: 0.45,
                  shape: 'circle',
                });
              }
              s.items.splice(i, 1);
              continue;
            } else {
              // Hazard hit!
              if (s.invulnTimer <= 0 && s.superTimer <= 0) {
                s.lives -= 1;
                s.combo = 0;
                s.invulnTimer = 1.5;
                s.shakeTimer = 0.3;
                s.shakeMag = 11;
                s.player.scaleX = 1.45;
                s.player.scaleY = 0.58;
                soundFX.playHurt();

                if (s.bossEvent) {
                  s.nemesisId = s.bossEvent.memberId;
                }

                const hitText =
                  item.kind === 'chappal'
                    ? 'FLYING CHAPPAL!!'
                    : item.kind === 'alarm'
                      ? '6AM ALARM!!'
                      : 'WIFI DISCONNECTED!!';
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

                for (let k = 0; k < 14; k++) {
                  const a = Math.random() * Math.PI * 2;
                  s.particles.push({
                    x: item.x,
                    y: item.y,
                    vx: Math.cos(a) * 180,
                    vy: Math.sin(a) * 180,
                    size: 5,
                    color: '#F43F5E',
                    life: 0.5,
                    maxLife: 0.5,
                    shape: 'circle',
                  });
                }

                s.items.splice(i, 1);

                if (s.lives <= 0) {
                  s.running = false;
                  soundFX.playGameOver();
                  const finalBest = Math.max(bestScore, s.score);
                  onGameOver({
                    mode: 'havoc',
                    heroId,
                    score: s.score,
                    bestScore: finalBest,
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
                // Smash hazard during super!
                s.score += 90;
                soundFX.playBonk(4);
                s.items.splice(i, 1);
                continue;
              }
            }
          }

          if (item.y > ARENA_H + 50) {
            if (item.category === 'snack' && s.combo > 0) {
              // Gentle combo reset only if player misses a golden tiara
              if (item.kind === 'tiara') s.combo = Math.max(0, s.combo - 2);
            }
            s.items.splice(i, 1);
          }
        }

        // Update bouncing Rival Friend Bobbleheads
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
            // Bounce off floor & walls
            if (r.y > FLOOR_Y - r.r) {
              r.y = FLOOR_Y - r.r;
              r.vy = -340 - Math.random() * 95;
              r.scaleX = 1.24;
              r.scaleY = 0.78;
            }
            if (r.x < r.r + 12 && r.vx < 0) {
              r.x = r.r + 12;
              r.vx = Math.abs(r.vx);
            } else if (r.x > ARENA_W - r.r - 12 && r.vx > 0) {
              r.x = ARENA_W - r.r - 12;
              r.vx = -Math.abs(r.vx);
            }

            // Bump bonk if player touches rival!
            const pDist = Math.hypot(r.x - s.player.x, r.y - playerY);
            if (pDist < r.r + playerHitR - 6) {
              bonkRival(r);
            }

            if (r.life <= 0) {
              s.rivals.splice(i, 1);
            }
          } else {
            r.bonkTimer -= rawDt;
            if (r.bonkTimer <= 0 || r.y < -90 || r.x < -90 || r.x > ARENA_W + 90) {
              s.rivals.splice(i, 1);
            }
          }
        }

        // Update particles, bubbles, lasers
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

        // Sync React HUD cleanly at ~12fps to avoid excessive re-renders
        hudSyncAcc += rawDt;
        if (hudSyncAcc >= 0.08) {
          hudSyncAcc = 0;
          setHud({
            score: s.score,
            combo: s.combo,
            lives: s.lives,
            hype: Math.round(s.hype),
            superActive: s.superTimer > 0,
            bossTitle: s.bossEvent?.title ?? null,
            bossMemberId: s.bossEvent?.memberId ?? null,
            timeSec: Math.floor(s.time),
          });
        }
      }

      // === RENDER ARENA ===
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

          // Screen shake offset
          if (s.shakeTimer > 0) {
            const ox = (Math.random() - 0.5) * s.shakeMag * 2;
            const oy = (Math.random() - 0.5) * s.shakeMag * 2;
            ctx.translate(ox, oy);
          }

          // 1. Midnight Hostel Wall Backdrop
          const wallGrad = ctx.createLinearGradient(0, 0, 0, ARENA_H);
          if (s.superTimer > 0 && heroId === 'devid') {
            wallGrad.addColorStop(0, '#33150A');
            wallGrad.addColorStop(1, '#1A0F14');
          } else if (s.superTimer > 0 && heroId === 'arnab') {
            wallGrad.addColorStop(0, '#1B1835');
            wallGrad.addColorStop(1, '#111524');
          } else {
            wallGrad.addColorStop(0, '#161C2E');
            wallGrad.addColorStop(1, '#1E263D');
          }
          ctx.fillStyle = wallGrad;
          ctx.fillRect(0, 0, ARENA_W, ARENA_H);

          // Subtle hostel wall tile lines
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
          ctx.lineWidth = 1;
          for (let gx = 0; gx < ARENA_W; gx += 64) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, FLOOR_Y);
            ctx.stroke();
          }

          // Hostel Window with Moon & Night Sky (left background)
          ctx.fillStyle = '#0D1322';
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 5;
          drawRoundedRect(ctx, 72, 84, 150, 128, 8);
          ctx.fill();
          ctx.stroke();
          // Moon
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(178, 124, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0D1322';
          ctx.beginPath();
          ctx.arc(185, 119, 14, 0, Math.PI * 2);
          ctx.fill();
          // Window muntins
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(147, 84);
          ctx.lineTo(147, 212);
          ctx.moveTo(72, 148);
          ctx.lineTo(222, 148);
          ctx.stroke();

          // Funny hostel wall poster (right background)
          ctx.fillStyle = '#252F48';
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 2;
          drawRoundedRect(ctx, ARENA_W - 210, 92, 134, 96, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#94A3B8';
          ctx.font = '700 11px "Bricolage Grotesque", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('HOSTEL RULES', ARENA_W - 143, 118);
          ctx.font = '500 10px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = '#64748B';
          ctx.fillText('1. No 6AM alarms', ARENA_W - 143, 140);
          ctx.fillText('2. Share Maggi', ARENA_W - 143, 156);
          ctx.fillText('3. Respect Tiara', ARENA_W - 143, 172);

          // Spinning Hostel Ceiling Fan at Top Center
          ctx.save();
          ctx.translate(ARENA_W / 2, 26);
          const fanSpeed = s.bossEvent?.memberId === 'bishal' ? 14 : 3.2;
          const fanAngle = s.time * fanSpeed;
          ctx.fillStyle = '#475569';
          ctx.fillRect(-4, -26, 8, 26);
          ctx.fillStyle = '#64748B';
          const bladeLen = 115;
          const b1 = Math.cos(fanAngle) * bladeLen;
          const b2 = Math.cos(fanAngle + (Math.PI * 2) / 3) * bladeLen;
          const b3 = Math.cos(fanAngle + (Math.PI * 4) / 3) * bladeLen;
          [b1, b2, b3].forEach((bx) => {
            ctx.beginPath();
            ctx.ellipse(bx * 0.55, 2, Math.abs(bx) * 0.45 + 14, 6, 0, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.fillStyle = '#94A3B8';
          ctx.beginPath();
          ctx.ellipse(0, 2, 18, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Wooden Hostel Floor
          ctx.fillStyle = '#2A2220';
          ctx.fillRect(0, FLOOR_Y, ARENA_W, ARENA_H - FLOOR_Y);
          ctx.fillStyle = '#3F322E';
          ctx.fillRect(0, FLOOR_Y, ARENA_W, 5);

          // Bhaskar wind lines during Yawn Hurricane boss
          if (s.bossEvent?.memberId === 'bhaskar') {
            ctx.strokeStyle = 'rgba(125, 211, 252, 0.25)';
            ctx.lineWidth = 3;
            for (let w = 0; w < 6; w++) {
              const wy = 90 + w * 70;
              const wx = ((s.time * 420 + w * 180) % (ARENA_W + 220)) - 140;
              ctx.beginPath();
              ctx.moveTo(wx, wy);
              ctx.lineTo(wx + 120, wy);
              ctx.stroke();
            }
          }

          // Boss Cameo Portrait Peeking from Top Left during Boss Event
          if (s.bossEvent) {
            const bm = SQUAD_BY_ID[s.bossEvent.memberId];
            const bImg = imagesRef.current[bm.id];
            const bob = Math.sin(s.time * 9) * 5;
            drawFriendSticker(ctx, bm, bImg, 68, 70 + bob, 36, {
              angle: Math.sin(s.time * 6) * 0.12,
              superActive: true,
              showName: false,
              time: s.time,
            });
            // Comic boss speech box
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

          // Devid's orange laser beams
          s.lasers.forEach((l) => {
            ctx.save();
            ctx.strokeStyle = 'rgba(251, 146, 60, 0.9)';
            ctx.lineWidth = 7;
            ctx.beginPath();
            ctx.moveTo(l.x, l.y);
            ctx.lineTo(l.x, 0);
            ctx.stroke();
            ctx.strokeStyle = '#FEF08A';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(l.x, l.y);
            ctx.lineTo(l.x, 0);
            ctx.stroke();
            ctx.restore();
          });

          // Falling Snacks & Hazards
          s.items.forEach((item) => drawFallingItem(ctx, item, s.time));

          // Bouncing Rival Friend Bobbleheads (CLICK TO BONK!)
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
              ctx.fillText('CLICK TO BONK!', r.x, r.y - r.r - 12);
              ctx.restore();
            }
          });

          // Player Hero Bobblehead
          const blinkHide = s.invulnTimer > 0 && Math.floor(s.time * 16) % 2 === 0;
          if (!blinkHide) {
            const drawR =
              s.superTimer > 0 && heroId === 'bhaskar' ? PLAYER_R * 1.48 : PLAYER_R;
            const py = FLOOR_Y - drawR + Math.sin(s.time * 6) * 2.5;
            const spinAngle =
              s.superTimer > 0 && heroId === 'bishal'
                ? s.time * 16
                : s.player.angle;
            drawFriendSticker(ctx, hero, imagesRef.current[heroId], s.player.x, py, drawR, {
              scaleX: s.player.scaleX,
              scaleY: s.player.scaleY,
              angle: spinAngle,
              superActive: s.superTimer > 0,
              sidewaysOverride: s.superTimer > 0 && heroId === 'arnab',
              showName: true,
              time: s.time,
            });
          }

          // Particles
          s.particles.forEach((p) => {
            const alpha = Math.max(0, p.life / p.maxLife);
            ctx.save();
            ctx.globalAlpha = alpha;
            if (p.shape === 'ring') {
              ctx.strokeStyle = p.color;
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.size * (1.8 - alpha * 0.8), 0, Math.PI * 2);
              ctx.stroke();
            } else {
              ctx.fillStyle = p.color;
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          });

          // Floating Score Popups & Comic Speech Bubbles
          s.bubbles.forEach((b) => {
            const alpha = Math.min(1, (b.life / b.maxLife) * 1.6);
            ctx.save();
            ctx.globalAlpha = alpha;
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
  }, [bestScore, bonkRival, hero, heroId, onGameOver]);

  const mapPointerToArena = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * ARENA_W;
    const y = ((clientY - rect.top) / rect.height) * ARENA_H;
    return { x, y };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pausedRef.current) return;
    const pt = mapPointerToArena(e.clientX, e.clientY);
    if (!pt) return;
    stateRef.current.player.targetX = pt.x;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pausedRef.current) return;
    const pt = mapPointerToArena(e.clientX, e.clientY);
    if (!pt) return;
    const s = stateRef.current;
    s.player.targetX = pt.x;

    // Check if user tapped/clicked on a bouncing Rival Friend to BONK them!
    for (const r of s.rivals) {
      if (!r.bonked && Math.hypot(pt.x - r.x, pt.y - r.y) <= r.r + 22) {
        bonkRival(r);
        break;
      }
    }
  };

  const superReady = hud.hype >= 100 && !hud.superActive;

  return (
    <div className="w-full max-w-[1040px] mx-auto px-4 py-4 flex flex-col gap-3">
      {/* Clean Unobtrusive Top HUD Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#192033] border border-slate-700/70 rounded-xl px-4 py-3">
        {/* Hero & Health */}
        <div className="flex items-center gap-3.5">
          <FaceAvatar member={hero} size="sm" />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-base text-[#F5F2EB]">
                {hero.name}
              </span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="text-xs text-slate-400">{hero.title}</span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              {[0, 1, 2].map((idx) => (
                <Heart
                  key={idx}
                  className={`w-4 h-4 ${
                    idx < hud.lives
                      ? 'text-rose-500 fill-rose-500'
                      : 'text-slate-600'
                  }`}
                />
              ))}
              <span className="ml-1 text-xs font-mono tabular-nums text-slate-300">
                {hud.lives}/3 HP
              </span>
            </div>
          </div>
        </div>

        {/* Score, Combo, Best */}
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
          <div className="hidden sm:block">
            <div className="text-xs text-slate-400">Best</div>
            <div className="font-mono font-bold text-base tabular-nums text-slate-300 leading-tight">
              {Math.max(bestScore, hud.score).toLocaleString()}
            </div>
          </div>
        </div>

        {/* Super Meter & Actions */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={triggerSuper}
            disabled={!superReady}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-all ${
              superReady
                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 shadow-lg shadow-amber-500/20 cursor-pointer'
                : hud.superActive
                  ? 'bg-amber-500/25 text-amber-300 border border-amber-400/50 cursor-default'
                  : 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            {hud.superActive
              ? 'Super Active'
              : superReady
                ? 'Use Super (Space)'
                : `Super ${hud.hype}%`}
          </button>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Resume game' : 'Pause game'}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={resetSimulation}
            aria-label="Restart run"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main 2D Canvas Stage */}
      <div className="relative w-full aspect-[960/560] rounded-2xl overflow-hidden border border-slate-700/80 bg-[#141A2A] shadow-2xl">
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerDown}
          className="w-full h-full block touch-none cursor-crosshair select-none"
        />

        {/* Pause Modal Overlay */}
        {paused && (
          <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-6">
            <div className="bg-[#192033] border border-slate-700 rounded-2xl p-6 max-w-sm w-full text-center space-y-4">
              <h2 className="font-display font-bold text-2xl text-[#F5F2EB]">
                Game Paused
              </h2>
              <p className="text-sm text-slate-400">
                Move with mouse, touch, or A/D keys. Catch samosas & chai, dodge flying chappals, and click bouncing friends to bonk them.
              </p>
              <div className="flex items-center justify-center gap-3 pt-1">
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

      {/* Clean Single-Line Controls Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 px-1">
        <div className="flex flex-wrap items-center gap-2">
          <span>Move: Mouse / Touch / A-D</span>
          <span aria-hidden="true">·</span>
          <span>Click bouncing friends to Bonk</span>
          <span aria-hidden="true">·</span>
          <span>Space: {hero.superName}</span>
        </div>
        <button
          type="button"
          onClick={onExitToMenu}
          className="text-slate-300 hover:text-amber-400 underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Switch Character
        </button>
      </div>
    </div>
  );
}
