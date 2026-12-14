import { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, RotateCcw, Timer } from 'lucide-react';
import {
  GameRunSummary,
  SQUAD_BY_ID,
  SQUAD_MEMBERS,
  SquadId,
} from '../data/squad';
import { soundFX } from '../utils/sound';
import { FaceAvatar } from './FaceAvatar';

interface WhackABroGameProps {
  heroId: SquadId;
  bestScore: number;
  onGameOver: (summary: GameRunSummary) => void;
  onExitToMenu: () => void;
}

type HoleBehavior = 'bonk' | 'feed_bhaskar' | 'royal_abhilash' | 'dont_wake';

interface HoleSlot {
  index: number;
  spotName: string;
  active: boolean;
  memberId: SquadId | null;
  behavior: HoleBehavior;
  expiresAt: number;
  hitState: 'none' | 'bonked' | 'mistake';
  reactionText: string;
  popupScore: string;
}

const HOSTEL_SPOTS = [
  'Top Bunk',
  'Ceiling Fan',
  'Door Peephole',
  'Study Desk',
  'Hostel Window',
  'Pillow Fort',
  'Maggi Kettle',
  'WiFi Router',
  'Balcony Ledge',
];

const ROUND_SECONDS = 45;

function createEmptyHoles(): HoleSlot[] {
  return HOSTEL_SPOTS.map((spotName, index) => ({
    index,
    spotName,
    active: false,
    memberId: null,
    behavior: 'bonk',
    expiresAt: 0,
    hitState: 'none',
    reactionText: '',
    popupScore: '',
  }));
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function WhackABroGame({
  heroId,
  bestScore,
  onGameOver,
  onExitToMenu,
}: WhackABroGameProps) {
  const [holes, setHoles] = useState<HoleSlot[]>(createEmptyHoles);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lastAnnouncement, setLastAnnouncement] = useState(
    'Click friends to Bonk, feed Bhaskar, and avoid waking sleeping bros!'
  );

  const statsRef = useRef({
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
    nemesisId: 'arnab' as SquadId,
    finished: false,
  });

  const resetGame = useCallback(() => {
    statsRef.current = {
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
      nemesisId: 'arnab',
      finished: false,
    };
    setHoles(createEmptyHoles());
    setTimeLeft(ROUND_SECONDS);
    setScore(0);
    setCombo(0);
    setLastAnnouncement(
      'Click friends to Bonk, feed Bhaskar, and avoid waking sleeping bros!'
    );
  }, []);

  // Countdown clock
  useEffect(() => {
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (!statsRef.current.finished) {
            statsRef.current.finished = true;
            soundFX.playSuper();
            const st = statsRef.current;
            onGameOver({
              mode: 'whack',
              heroId,
              score: st.score,
              bestScore: Math.max(bestScore, st.score),
              isNewBest: st.score > bestScore && st.score > 0,
              maxCombo: st.maxCombo,
              snacksCollected: st.snacksCollected,
              totalBonks: st.totalBonks,
              bonksByFriend: { ...st.bonksByFriend },
              survivalSeconds: ROUND_SECONDS,
              nemesisId: st.nemesisId,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [bestScore, heroId, onGameOver]);

  // Spawner & expiration tick
  useEffect(() => {
    const tick = window.setInterval(() => {
      if (statsRef.current.finished) return;
      const now = Date.now();
      const isFever = timeLeft <= 12;

      setHoles((prev) => {
        const next = prev.map((slot) => {
          if (slot.active && now >= slot.expiresAt) {
            return {
              ...slot,
              active: false,
              memberId: null,
              hitState: 'none' as const,
              reactionText: '',
              popupScore: '',
            };
          }
          return slot;
        });

        const activeCount = next.filter((h) => h.active && h.hitState === 'none').length;
        const maxActive = isFever ? 4 : 3;

        if (activeCount < maxActive && Math.random() < (isFever ? 0.78 : 0.58)) {
          const empty = next.filter((h) => !h.active);
          if (empty.length > 0) {
            const chosen = pickRandom(empty);
            const roll = Math.random();
            let memberId: SquadId;
            let behavior: HoleBehavior;
            let durationMs: number;

            if (roll < 0.17) {
              // Bhaskar Mega-Yawn Samosa Feed!
              memberId = 'bhaskar';
              behavior = 'feed_bhaskar';
              durationMs = isFever ? 1200 : 1550;
            } else if (roll < 0.3) {
              // Abhilash Royal Tiara Bonus!
              memberId = 'abhilash';
              behavior = 'royal_abhilash';
              durationMs = isFever ? 1100 : 1450;
            } else if (roll < 0.45) {
              // DO NOT WAKE sleeping trap (usually sideways Arnab or chill Bishal)
              memberId = Math.random() < 0.7 ? 'arnab' : 'bishal';
              behavior = 'dont_wake';
              durationMs = isFever ? 1300 : 1650;
            } else {
              // Classic slapstick BONK any of the 5 friends!
              memberId = pickRandom(SQUAD_MEMBERS).id;
              behavior = 'bonk';
              durationMs = isFever ? 1150 : 1550;
            }

            next[chosen.index] = {
              ...chosen,
              active: true,
              memberId,
              behavior,
              expiresAt: now + durationMs,
              hitState: 'none',
              reactionText: '',
              popupScore: '',
            };
          }
        }
        return next;
      });
    }, 260);

    return () => window.clearInterval(tick);
  }, [timeLeft]);

  const handleHoleClick = (slotIndex: number) => {
    if (statsRef.current.finished) return;
    const isFever = timeLeft <= 12;

    setHoles((prev) => {
      const slot = prev[slotIndex];
      if (!slot.active || !slot.memberId || slot.hitState !== 'none') return prev;

      const member = SQUAD_BY_ID[slot.memberId];
      const st = statsRef.current;
      const now = Date.now();
      const mult = isFever ? 2 : 1;

      let hitState: 'bonked' | 'mistake' = 'bonked';
      let reactionText = '';
      let popupScore = '';

      if (slot.behavior === 'dont_wake') {
        hitState = 'mistake';
        st.combo = 0;
        st.score = Math.max(0, st.score - 150);
        st.nemesisId = member.id;
        reactionText =
          member.id === 'arnab'
            ? 'LET ME SLEEP BRO!!'
            : 'DO NOT DISTURB!!';
        popupScore = '-150';
        soundFX.playHurt();
        setLastAnnouncement(`Oops! You woke up ${member.name} (-150 pts)`);
      } else if (slot.behavior === 'feed_bhaskar') {
        st.combo += 1;
        st.maxCombo = Math.max(st.maxCombo, st.combo);
        st.snacksCollected += 1;
        st.totalBonks += 1;
        st.bonksByFriend[member.id] += 1;
        const pts = (220 + Math.min(st.combo, 10) * 15) * mult;
        st.score += pts;
        reactionText = 'CHOMP!! MORE SAMOSAS!';
        popupScore = `+${pts}`;
        soundFX.playYawn();
        setLastAnnouncement(`Fed Bhaskar mid-yawn! +${pts}`);
      } else if (slot.behavior === 'royal_abhilash') {
        st.combo += 1;
        st.maxCombo = Math.max(st.maxCombo, st.combo);
        st.snacksCollected += 1;
        st.totalBonks += 1;
        st.bonksByFriend[member.id] += 1;
        const pts = (250 + Math.min(st.combo, 10) * 15) * mult;
        st.score += pts;
        reactionText = 'ROYAL TIARA APPROVED!';
        popupScore = `+${pts}`;
        soundFX.playSuper();
        setLastAnnouncement(`Paid Tiara Respect to Abhilash! +${pts}`);
      } else {
        st.combo += 1;
        st.maxCombo = Math.max(st.maxCombo, st.combo);
        st.totalBonks += 1;
        st.bonksByFriend[member.id] += 1;
        const pts = (110 + Math.min(st.combo, 12) * 15) * mult;
        st.score += pts;
        reactionText = pickRandom(member.bonkQuotes);
        popupScore = `+${pts}`;
        soundFX.playBonk(st.combo);
        setLastAnnouncement(`Bonked ${member.name}: "${reactionText}"`);
      }

      setScore(st.score);
      setCombo(st.combo);

      const copy = [...prev];
      copy[slotIndex] = {
        ...slot,
        hitState,
        reactionText,
        popupScore,
        expiresAt: now + 460,
      };
      return copy;
    });
  };

  const isFever = timeLeft <= 12;

  return (
    <div className="w-full max-w-[960px] mx-auto px-4 py-4 flex flex-col gap-4">
      {/* Unobtrusive Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[#192033] border border-slate-700/70 rounded-xl px-5 py-3.5">
        <div className="flex items-center gap-6">
          <div>
            <div className="text-xs text-slate-400">Score</div>
            <div className="font-mono font-bold text-2xl tabular-nums text-amber-400 leading-tight">
              {score.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Combo</div>
            <div className="font-mono font-bold text-2xl tabular-nums text-[#F5F2EB] leading-tight">
              {combo}x
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400 flex items-center gap-1">
              <Timer className="w-3.5 h-3.5" />
              Time Left
            </div>
            <div
              className={`font-mono font-bold text-2xl tabular-nums leading-tight ${
                isFever ? 'text-rose-400' : 'text-[#F5F2EB]'
              }`}
            >
              {timeLeft}s
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isFever && (
            <div className="flex items-center gap-1.5 text-sm font-display font-bold text-amber-300">
              <Flame className="w-4 h-4 text-rose-400" />
              <span>3AM Fever 2x Points</span>
            </div>
          )}
          <button
            type="button"
            onClick={resetGame}
            className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restart
          </button>
          <button
            type="button"
            onClick={onExitToMenu}
            className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            Menu
          </button>
        </div>
      </div>

      {/* Live Comedy Ticker */}
      <div className="text-sm text-slate-300 text-center min-h-[22px] font-medium">
        {lastAnnouncement}
      </div>

      {/* 3x3 Hostel Windows / Spots Grid */}
      <div
        className={`grid grid-cols-3 gap-3 sm:gap-4 p-4 sm:p-5 rounded-2xl border transition-colors ${
          isFever
            ? 'bg-[#211926] border-rose-500/50'
            : 'bg-[#161C2E] border-slate-700/80'
        }`}
      >
        {holes.map((slot) => {
          const member = slot.memberId ? SQUAD_BY_ID[slot.memberId] : null;
          const isDontWake = slot.behavior === 'dont_wake';
          const isSpecial =
            slot.behavior === 'feed_bhaskar' || slot.behavior === 'royal_abhilash';

          return (
            <button
              key={slot.index}
              type="button"
              onClick={() => handleHoleClick(slot.index)}
              className={`relative h-36 sm:h-44 rounded-xl border-2 flex flex-col items-center justify-center p-2 transition-all select-none overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer ${
                !slot.active
                  ? 'bg-[#111520] border-slate-800 hover:border-slate-700'
                  : slot.hitState === 'bonked'
                    ? 'bg-emerald-950/60 border-amber-400'
                    : slot.hitState === 'mistake'
                      ? 'bg-rose-950/80 border-rose-500'
                      : isDontWake
                        ? 'bg-[#251520] border-rose-500/85 hover:bg-[#2F1827]'
                        : isSpecial
                          ? 'bg-[#262116] border-amber-400 hover:bg-[#312917]'
                          : 'bg-[#1E263D] border-slate-600 hover:border-amber-300'
              }`}
            >
              {/* Spot location label */}
              <span className="absolute top-2 left-2.5 text-[11px] font-medium text-slate-500">
                {slot.spotName}
              </span>

              {slot.active && member ? (
                <div
                  className={`flex flex-col items-center justify-center gap-1.5 ${
                    slot.hitState !== 'none' ? 'animate-bonk' : ''
                  }`}
                >
                  <div className="relative">
                    <FaceAvatar
                      member={member}
                      size="lg"
                      keepSideways={isDontWake && member.id === 'arnab'}
                      className={
                        slot.hitState === 'bonked'
                          ? 'scale-x-125 scale-y-75 opacity-85'
                          : ''
                      }
                    />
                    {slot.popupScore && (
                      <span
                        className={`absolute -top-2 -right-3 font-mono font-extrabold text-base px-1.5 py-0.5 rounded bg-slate-950/90 border ${
                          slot.hitState === 'mistake'
                            ? 'text-rose-400 border-rose-500'
                            : 'text-amber-300 border-amber-400'
                        }`}
                      >
                        {slot.popupScore}
                      </span>
                    )}
                  </div>

                  {slot.hitState !== 'none' ? (
                    <span className="font-display font-bold text-xs sm:text-sm text-amber-300 text-center leading-tight max-w-full truncate px-1">
                      {slot.reactionText}
                    </span>
                  ) : (
                    <div className="text-center leading-tight">
                      <div className="font-display font-bold text-sm text-[#F5F2EB]">
                        {member.name}
                      </div>
                      <div
                        className={`text-[11px] font-bold tracking-wide ${
                          isDontWake
                            ? 'text-rose-400'
                            : isSpecial
                              ? 'text-amber-300'
                              : 'text-sky-300'
                        }`}
                      >
                        {slot.behavior === 'dont_wake'
                          ? 'SLEEPING! DO NOT CLICK'
                          : slot.behavior === 'feed_bhaskar'
                            ? 'FEED SAMOSA! +220'
                            : slot.behavior === 'royal_abhilash'
                              ? 'CROWN BONUS! +250'
                              : 'BONK! +110'}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <span className="text-xs text-slate-600 font-medium">
                  Quiet...
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Clear Rules Legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-400">
        <span className="text-sky-300 font-medium">Bonk Pranksters (+110)</span>
        <span aria-hidden="true">·</span>
        <span className="text-amber-300 font-medium">Feed Yawning Bhaskar (+220)</span>
        <span aria-hidden="true">·</span>
        <span className="text-pink-300 font-medium">Abhilash Tiara Bonus (+250)</span>
        <span aria-hidden="true">·</span>
        <span className="text-rose-400 font-medium">Skip Sleeping Bros (-150)</span>
      </div>
    </div>
  );
}
