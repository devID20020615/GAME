import { useEffect, useState } from 'react';
import {
  Crosshair,
  Flame,
  Hammer,
  Play,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  DIFFICULTIES,
  Difficulty,
  GameMode,
  GameRunSummary,
  SQUAD_BY_ID,
  SQUAD_MEMBERS,
  SquadId,
} from './data/squad';
import { MEME_CLIPS, soundFX } from './utils/sound';
import { FaceAvatar } from './components/FaceAvatar';
import { SquadBrawlGame } from './components/SquadBrawlGame';
import { HostelHavocGame } from './components/HostelHavocGame';
import { WhackABroGame } from './components/WhackABroGame';
import { SquadReportCard } from './components/SquadReportCard';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';
type MenuSection = 'play' | 'soundboard';

interface BestScores {
  brawl: number;
  havoc: number;
  whack: number;
}

const STORAGE_KEY = 'squad_chaos_best_scores_v2';

function loadBestScores(): BestScores {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { brawl: 0, havoc: 0, whack: 0 };
    const parsed = JSON.parse(raw) as Partial<BestScores>;
    return {
      brawl: typeof parsed.brawl === 'number' ? parsed.brawl : 0,
      havoc: typeof parsed.havoc === 'number' ? parsed.havoc : 0,
      whack: typeof parsed.whack === 'number' ? parsed.whack : 0,
    };
  } catch {
    return { brawl: 0, havoc: 0, whack: 0 };
  }
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [mode, setMode] = useState<GameMode>('brawl');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [menuSection, setMenuSection] = useState<MenuSection>('play');
  const [selectedHero, setSelectedHero] = useState<SquadId>('bishal');
  const [muted, setMuted] = useState(false);
  const [bestScores, setBestScores] = useState<BestScores>(loadBestScores);
  const [lastSummary, setLastSummary] = useState<GameRunSummary | null>(null);
  const [runKey, setRunKey] = useState(1);
  const [bonkedPreviewId, setBonkedPreviewId] = useState<SquadId | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bestScores));
    } catch {
      // ignore storage quota errors
    }
  }, [bestScores]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundFX.setMuted(next);
  };

  const handleSelectHero = (id: SquadId, index: number) => {
    setSelectedHero(id);
    setBonkedPreviewId(id);
    soundFX.playSelect(index);
    window.setTimeout(() => {
      setBonkedPreviewId((cur) => (cur === id ? null : cur));
    }, 260);
  };

  const handleStartGame = (targetMode?: GameMode) => {
    const chosenMode = targetMode ?? mode;
    setMode(chosenMode);
    setRunKey((k) => k + 1);
    setGameState('PLAYING');
    soundFX.playSuper();
  };

  const handleGameOver = (summary: GameRunSummary) => {
    setLastSummary(summary);
    setBestScores((prev) => ({
      ...prev,
      [summary.mode]: Math.max(prev[summary.mode], summary.score),
    }));
    setGameState('GAME_OVER');
  };

  const handleBackToMenu = () => {
    soundFX.stopVoice();
    setGameState('TITLE_MENU');
  };

  const activeHero = SQUAD_BY_ID[selectedHero];
  const activeDiff = DIFFICULTIES[difficulty];

  return (
    <div className="min-h-screen flex flex-col text-[#F5F2EB]">
      {/* Strict 3-Zone Arcade Top Bar (Compact on Mobile <= 15% VH) */}
      <header className="w-full border-b-2 border-slate-800 bg-[#101420]/95 sticky top-0 z-30">
        <div className="max-w-[1220px] mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              handleBackToMenu();
              setMenuSection('play');
            }}
            className="font-display font-extrabold text-lg sm:text-xl tracking-tight text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sweetmaranis
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-bold text-slate-400">
            <button
              type="button"
              onClick={() => {
                setMode('brawl');
                setMenuSection('play');
                if (gameState !== 'TITLE_MENU') handleBackToMenu();
              }}
              className={`hover:text-[#F5F2EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                menuSection === 'play' && mode === 'brawl'
                  ? 'text-[#F5F2EB] underline underline-offset-8 decoration-amber-400 decoration-2'
                  : ''
              }`}
            >
              1v1 Brawl
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('havoc');
                setMenuSection('play');
                if (gameState !== 'TITLE_MENU') handleBackToMenu();
              }}
              className={`hover:text-[#F5F2EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                menuSection === 'play' && mode === 'havoc'
                  ? 'text-[#F5F2EB] underline underline-offset-8 decoration-amber-400 decoration-2'
                  : ''
              }`}
            >
              Hostel Shooter
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('whack');
                setMenuSection('play');
                if (gameState !== 'TITLE_MENU') handleBackToMenu();
              }}
              className={`hover:text-[#F5F2EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                menuSection === 'play' && mode === 'whack'
                  ? 'text-[#F5F2EB] underline underline-offset-8 decoration-amber-400 decoration-2'
                  : ''
              }`}
            >
              Whack-a-Bro
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuSection('soundboard');
                if (gameState !== 'TITLE_MENU') handleBackToMenu();
              }}
              className={`hover:text-[#F5F2EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                menuSection === 'soundboard'
                  ? 'text-[#F5F2EB] underline underline-offset-8 decoration-amber-400 decoration-2'
                  : ''
              }`}
            >
              SFX Board
            </button>
          </nav>

          {/* Zone 3: 1 primary utility control */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={toggleMute}
              className="arcade-btn-secondary min-h-[40px] px-3.5 py-2 rounded-lg bg-[#192035] hover:bg-slate-800 border-2 border-slate-700 text-xs font-bold text-slate-100 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {muted ? (
                <>
                  <VolumeX className="w-4 h-4 text-rose-400" />
                  <span>Sound Off</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-amber-400" />
                  <span>Sound On</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {gameState === 'PLAYING' && mode === 'brawl' && (
          <SquadBrawlGame
            key={`brawl-${selectedHero}-${difficulty}-${runKey}`}
            heroId={selectedHero}
            difficulty={difficulty}
            bestScore={bestScores.brawl}
            onGameOver={handleGameOver}
            onExitToMenu={handleBackToMenu}
          />
        )}

        {gameState === 'PLAYING' && mode === 'havoc' && (
          <HostelHavocGame
            key={`havoc-${selectedHero}-${difficulty}-${runKey}`}
            heroId={selectedHero}
            difficulty={difficulty}
            bestScore={bestScores.havoc}
            onGameOver={handleGameOver}
            onExitToMenu={handleBackToMenu}
          />
        )}

        {gameState === 'PLAYING' && mode === 'whack' && (
          <WhackABroGame
            key={`whack-${selectedHero}-${difficulty}-${runKey}`}
            heroId={selectedHero}
            difficulty={difficulty}
            bestScore={bestScores.whack}
            onGameOver={handleGameOver}
            onExitToMenu={handleBackToMenu}
          />
        )}

        {gameState === 'GAME_OVER' && lastSummary && (
          <SquadReportCard
            summary={lastSummary}
            onPlayAgain={() => handleStartGame(lastSummary.mode)}
            onBackToMenu={handleBackToMenu}
          />
        )}

        {/* 15-Clip Custom SFX Soundboard */}
        {gameState === 'TITLE_MENU' && menuSection === 'soundboard' && (
          <section className="w-full max-w-[1120px] mx-auto px-3 sm:px-6 py-6 sm:py-9 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F2EB]">
                  Squad SFX Soundboard
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                  Tap any button to blast your 15 custom meme SFXs. All 15 fire automatically during fights, shots, bonks, and roasts.
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => soundFX.stopVoice()}
                  className="arcade-btn-secondary min-h-[42px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border-2 border-slate-700 text-slate-200 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Stop Audio
                </button>
                <button
                  type="button"
                  onClick={() => setMenuSection('play')}
                  className="arcade-btn-primary min-h-[42px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Back to Arcade
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {MEME_CLIPS.map((clip, idx) => {
                const owner = SQUAD_MEMBERS[idx % SQUAD_MEMBERS.length];
                return (
                  <button
                    key={clip.id}
                    type="button"
                    onClick={() => soundFX.playClipByIndex(idx, { force: true })}
                    className="arcade-panel hover:border-amber-400 active:translate-y-0.5 rounded-xl p-3.5 flex items-center gap-3.5 text-left transition-all cursor-pointer min-h-[68px]"
                  >
                    <FaceAvatar member={owner} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="font-display font-bold text-sm text-[#F5F2EB] truncate">
                        {clip.label}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {owner.name} · Tap to play
                      </div>
                    </div>
                    <Volume2 className="w-4 h-4 text-amber-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Main Arcade Lobby & Character Select */}
        {gameState === 'TITLE_MENU' && menuSection === 'play' && (
          <div className="w-full max-w-[1180px] mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-7">
            {/* Top Split: Arcade Controls & Selected Fighter Card */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
              {/* Left 7 Cols: Title, Mode Picker, Difficulty Picker, Big Play CTA */}
              <div className="lg:col-span-7 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300/90 font-bold">
                    <span>5 Playable Roommates</span>
                    <span aria-hidden="true">·</span>
                    <span>Fight, Fire &amp; Roast</span>
                    <span aria-hidden="true">·</span>
                    <span>15 Meme SFXs</span>
                  </div>

                  <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-[#F5F2EB] tracking-tight leading-[1.06]">
                    Slap, Shoot &amp; Roast the Whole Hostel Squad.
                  </h1>

                  <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
                    Pick Bishal, Bhaskar, Arnab, Abhilash, or Devid. Throw flying chappal dropkicks, fire smoke rockets and pink tiaras, drop fart bombs, and trash-talk your friends in 3 arcade modes.
                  </p>
                </div>

                {/* Mode Picker (3 Game Modes) */}
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-slate-400">
                      1. Pick Game Mode
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setMode('brawl')}
                        className={`min-h-[54px] px-3.5 py-2.5 rounded-xl border-2 text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                          mode === 'brawl'
                            ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-[0_4px_0_#B45309]'
                            : 'bg-[#182035] text-slate-200 border-slate-700 hover:border-slate-500'
                        }`}
                      >
                        <Swords className="w-5 h-5 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-display font-extrabold text-sm leading-tight truncate">
                            1v1 Squad Brawl
                          </div>
                          <div
                            className={`text-[11px] truncate ${
                              mode === 'brawl' ? 'text-slate-900 font-semibold' : 'text-slate-400'
                            }`}
                          >
                            Fight, Fire &amp; KO all 4
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setMode('havoc')}
                        className={`min-h-[54px] px-3.5 py-2.5 rounded-xl border-2 text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                          mode === 'havoc'
                            ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-[0_4px_0_#B45309]'
                            : 'bg-[#182035] text-slate-200 border-slate-700 hover:border-slate-500'
                        }`}
                      >
                        <Crosshair className="w-5 h-5 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-display font-extrabold text-sm leading-tight truncate">
                            Hostel Shooter
                          </div>
                          <div
                            className={`text-[11px] truncate ${
                              mode === 'havoc' ? 'text-slate-900 font-semibold' : 'text-slate-400'
                            }`}
                          >
                            Shoot chappals &amp; catch loot
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setMode('whack')}
                        className={`min-h-[54px] px-3.5 py-2.5 rounded-xl border-2 text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                          mode === 'whack'
                            ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-[0_4px_0_#B45309]'
                            : 'bg-[#182035] text-slate-200 border-slate-700 hover:border-slate-500'
                        }`}
                      >
                        <Hammer className="w-5 h-5 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-display font-extrabold text-sm leading-tight truncate">
                            Whack-a-Bro
                          </div>
                          <div
                            className={`text-[11px] truncate ${
                              mode === 'whack' ? 'text-slate-900 font-semibold' : 'text-slate-400'
                            }`}
                          >
                            45s slap &amp; feed blitz
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Difficulty Selector: Normal / Medium / Hard */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-slate-400">
                      2. Select Difficulty
                    </div>
                    <div className="grid grid-cols-3 gap-2 max-w-md">
                      {(['normal', 'medium', 'hard'] as Difficulty[]).map((d) => {
                        const cfg = DIFFICULTIES[d];
                        const active = difficulty === d;
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setDifficulty(d)}
                            className={`min-h-[46px] px-3 py-2 rounded-xl border-2 text-center transition-all cursor-pointer ${
                              active
                                ? d === 'hard'
                                  ? 'bg-rose-500 text-white border-rose-400 shadow-[0_3px_0_#9F1239]'
                                  : d === 'medium'
                                    ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-[0_3px_0_#B45309]'
                                    : 'bg-emerald-400 text-slate-950 border-emerald-300 shadow-[0_3px_0_#047857]'
                                : 'bg-[#182035] text-slate-300 border-slate-700 hover:border-slate-500'
                            }`}
                          >
                            <div className="font-display font-extrabold text-sm leading-tight whitespace-nowrap">
                              {cfg.label}
                            </div>
                            <div
                              className={`text-[11px] leading-tight mt-0.5 ${
                                active ? 'opacity-90 font-semibold' : 'text-slate-400'
                              }`}
                            >
                              {cfg.scoreMult}x pts
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Dominant Single Primary CTA + High Score */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-1">
                    <button
                      type="button"
                      onClick={() => handleStartGame(mode)}
                      className="arcade-btn-primary min-h-[54px] px-7 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-base sm:text-lg flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Play className="w-5 h-5 fill-slate-950" />
                      <span>
                        Play as {activeHero.name} · {activeDiff.label}
                      </span>
                    </button>

                    <div className="flex items-center justify-between sm:justify-start gap-4 text-sm text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>Best:</span>
                        <span className="font-mono font-bold tabular-nums text-[#F5F2EB]">
                          {bestScores[mode].toLocaleString()}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setMenuSection('soundboard')}
                        className="md:hidden text-xs font-bold text-amber-400 underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        15 SFX Board
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right 5 Cols: Selected Fighter Comic Spotlight */}
              <div className="lg:col-span-5 arcade-panel rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div className="flex items-center gap-4 sm:gap-5">
                  <div
                    className={
                      bonkedPreviewId === activeHero.id
                        ? 'animate-bonk'
                        : 'animate-bobble'
                    }
                  >
                    <FaceAvatar member={activeHero} size="xl" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-amber-400">
                      Active Fighter
                    </div>
                    <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#F5F2EB] leading-tight mt-0.5">
                      {activeHero.name}
                    </h2>
                    <div className="text-sm text-slate-300 font-semibold">
                      {activeHero.title}
                    </div>
                    <p className="text-xs text-amber-200/90 italic mt-1.5 leading-snug">
                      {activeHero.selectQuote}
                    </p>
                  </div>
                </div>

                {/* Weapon & Super Move Loadout */}
                <div className="grid grid-cols-1 gap-2.5">
                  <div className="bg-[#101420] border-2 border-slate-800 rounded-xl p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-sky-400">
                      <Flame className="w-3.5 h-3.5" />
                      <span>Firing Weapon · {activeHero.weaponName}</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {activeHero.tagline}
                    </p>
                  </div>

                  <div className="bg-[#101420] border-2 border-slate-800 rounded-xl p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                      <Zap className="w-3.5 h-3.5" />
                      <span>Ultimate Move · {activeHero.superName}</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {activeHero.superDescription}
                    </p>
                  </div>
                </div>

                {/* Stat Meters */}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>Chaos</span>
                      <span className="font-mono tabular-nums text-slate-200 font-bold">
                        {activeHero.chaosStat}/10
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{ width: `${activeHero.chaosStat * 10}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>Sleep</span>
                      <span className="font-mono tabular-nums text-slate-200 font-bold">
                        {activeHero.sleepStat}/10
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-sky-400"
                        style={{ width: `${activeHero.sleepStat * 10}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>Drama</span>
                      <span className="font-mono tabular-nums text-slate-200 font-bold">
                        {activeHero.dramaStat}/10
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-pink-400"
                        style={{ width: `${activeHero.dramaStat * 10}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Full 5-Friend Interactive Fighter Select Roster */}
            <section className="space-y-3 pt-4 border-t-2 border-slate-800">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display font-extrabold text-xl text-[#F5F2EB]">
                  3. Choose Your Fighter
                </h2>
                <span className="text-xs text-slate-400">
                  Tap any friend to hear their meme SFX · All 5 appear in every game mode
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                {SQUAD_MEMBERS.map((member, index) => {
                  const isSelected = member.id === selectedHero;
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => handleSelectHero(member.id, index)}
                      className={`group rounded-2xl p-3.5 sm:p-4 border-2 text-center flex flex-col items-center gap-2.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                        isSelected
                          ? 'bg-[#222C47] border-amber-400 shadow-[0_5px_0_#B45309] -translate-y-0.5'
                          : 'bg-[#171E32] border-slate-700/80 shadow-[0_4px_0_#090C14] hover:border-slate-500 hover:-translate-y-0.5'
                      }`}
                    >
                      <div
                        className={`transition-transform duration-200 group-hover:scale-105 ${
                          bonkedPreviewId === member.id ? 'animate-bonk' : ''
                        }`}
                      >
                        <FaceAvatar member={member} size="lg" />
                      </div>
                      <div className="space-y-0.5 w-full">
                        <div className="font-display font-extrabold text-base text-[#F5F2EB]">
                          {member.name}
                        </div>
                        <div className="text-xs text-slate-400 truncate">
                          {member.title}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
