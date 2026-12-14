import { useEffect, useState } from 'react';
import { Play, Trophy, Volume2, VolumeX, Zap } from 'lucide-react';
import {
  GameRunSummary,
  SQUAD_BY_ID,
  SQUAD_MEMBERS,
  SquadId,
} from './data/squad';
import { MEME_CLIPS, soundFX } from './utils/sound';
import { FaceAvatar } from './components/FaceAvatar';
import { HostelHavocGame } from './components/HostelHavocGame';
import { WhackABroGame } from './components/WhackABroGame';
import { SquadReportCard } from './components/SquadReportCard';

type GameState = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';
type GameMode = 'havoc' | 'whack';
type MenuSection = 'play' | 'soundboard';

interface BestScores {
  havoc: number;
  whack: number;
}

const STORAGE_KEY = 'squad_chaos_best_scores_v1';

function loadBestScores(): BestScores {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { havoc: 0, whack: 0 };
    const parsed = JSON.parse(raw) as Partial<BestScores>;
    return {
      havoc: typeof parsed.havoc === 'number' ? parsed.havoc : 0,
      whack: typeof parsed.whack === 'number' ? parsed.whack : 0,
    };
  } catch {
    return { havoc: 0, whack: 0 };
  }
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [mode, setMode] = useState<GameMode>('havoc');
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
      // ignore storage quota error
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

  return (
    <div className="min-h-screen flex flex-col bg-[#111520] text-[#F5F2EB]">
      {/* Strict 3-Zone Top Bar */}
      <header className="w-full border-b border-slate-800/90 bg-[#111520]/95 sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              handleBackToMenu();
              setMenuSection('play');
            }}
            className="font-display font-extrabold text-xl tracking-tight text-[#F5F2EB] hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Squad Chaos
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400">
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
              Hostel Havoc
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

          {/* Zone 3: 1 primary utility action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={toggleMute}
              className="px-3.5 py-2 rounded-lg bg-[#1B2235] hover:bg-slate-800 border border-slate-700/80 text-xs font-semibold text-slate-200 flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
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

      {/* Main Content View */}
      <main className="flex-1 flex flex-col">
        {gameState === 'PLAYING' && mode === 'havoc' && (
          <HostelHavocGame
            key={`havoc-${selectedHero}-${runKey}`}
            heroId={selectedHero}
            bestScore={bestScores.havoc}
            onGameOver={handleGameOver}
            onExitToMenu={handleBackToMenu}
          />
        )}

        {gameState === 'PLAYING' && mode === 'whack' && (
          <WhackABroGame
            key={`whack-${selectedHero}-${runKey}`}
            heroId={selectedHero}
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

        {gameState === 'TITLE_MENU' && menuSection === 'soundboard' && (
          <section className="w-full max-w-[1100px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F2EB]">
                  Squad SFX Soundboard
                </h1>
                <p className="text-sm text-slate-400 mt-1.5">
                  All 15 custom meme sound effects loaded locally and wired directly into bonks, hits, boss waves, and supers.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => soundFX.stopVoice()}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Stop Audio
                </button>
                <button
                  type="button"
                  onClick={() => setMenuSection('play')}
                  className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Back to Game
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
                    className="flex items-center gap-3.5 p-3.5 rounded-xl bg-[#192033] hover:bg-[#222B44] border border-slate-700/70 hover:border-amber-400/70 text-left transition-all cursor-pointer"
                  >
                    <FaceAvatar member={owner} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="font-display font-bold text-sm text-[#F5F2EB] truncate">
                        {clip.label}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Assigned to {owner.name} · Tap to play
                      </div>
                    </div>
                    <Volume2 className="w-4 h-4 text-amber-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {gameState === 'TITLE_MENU' && menuSection === 'play' && (
          <div className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 py-7 sm:py-10 space-y-8">
            {/* Hero Title & Mode Switcher */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Left: Game Pitch, Mode Selector, Primary CTA */}
              <div className="lg:col-span-7 flex flex-col justify-between gap-6">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-medium">
                    <span>5 Playable Roommates</span>
                    <span aria-hidden="true">·</span>
                    <span>15 Custom Meme SFXs</span>
                    <span aria-hidden="true">·</span>
                    <span>2 Arcade Modes</span>
                  </div>

                  <h1 className="font-display font-extrabold text-4xl sm:text-5xl text-[#F5F2EB] tracking-tight leading-[1.08]">
                    Midnight Hostel Havoc with the Whole Squad.
                  </h1>

                  <p className="text-base text-slate-300 max-w-xl leading-relaxed">
                    Pick Bishal, Bhaskar, Arnab, Abhilash, or Devid. Dodge flying chappals and 6AM alarms, bonk bouncing roommates for meme reactions, and unleash each friend&apos;s absurd signature superpower.
                  </p>
                </div>

                {/* Segmented Game Mode Selector */}
                <div className="space-y-4">
                  <div className="inline-flex items-center gap-1 p-1 bg-[#192033] border border-slate-700/80 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setMode('havoc')}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        mode === 'havoc'
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Hostel Havoc Arena
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('whack')}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        mode === 'whack'
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Whack-a-Bro Blitz (45s)
                    </button>
                  </div>

                  <p className="text-sm text-slate-400 max-w-lg">
                    {mode === 'havoc'
                      ? 'Move across the hostel room to catch hot samosas, cutting chai, and golden tiaras while clicking bouncing friends to bonk them.'
                      : 'Fast 45-second reflex frenzy! Bonk pranksters popping out of 9 hostel spots, feed Bhaskar mid-yawn, and avoid waking sleeping Arnab.'}
                  </p>

                  {/* Single Focal Primary CTA + High Score */}
                  <div className="flex flex-wrap items-center gap-5 pt-1">
                    <button
                      type="button"
                      onClick={() => handleStartGame(mode)}
                      className="px-7 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-display font-extrabold text-base flex items-center gap-2.5 shadow-lg shadow-amber-500/20 whitespace-nowrap shrink-0 transition-all cursor-pointer"
                    >
                      <Play className="w-5 h-5 fill-slate-950" />
                      <span>Start Game as {activeHero.name}</span>
                    </button>

                    <div className="flex items-center gap-2 text-sm text-slate-300">
                      <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Best Score:</span>
                      <span className="font-mono font-bold tabular-nums text-[#F5F2EB]">
                        {(mode === 'havoc' ? bestScores.havoc : bestScores.whack).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: Selected Fighter Spotlight Card */}
              <div className="lg:col-span-5 bg-[#192033] border border-slate-700/80 rounded-2xl p-6 flex flex-col justify-between gap-5">
                <div className="flex items-center gap-5">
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
                    <div className="text-xs font-semibold text-amber-400">
                      Selected Fighter
                    </div>
                    <h2 className="font-display font-extrabold text-3xl text-[#F5F2EB] leading-tight mt-0.5">
                      {activeHero.name}
                    </h2>
                    <div className="text-sm text-slate-300 font-medium">
                      {activeHero.title}
                    </div>
                    <p className="text-xs text-slate-400 italic mt-2">
                      {activeHero.selectQuote}
                    </p>
                  </div>
                </div>

                {/* Signature Super Move Box */}
                <div className="bg-[#111520] border border-slate-800 rounded-xl p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Super Move · {activeHero.superName}</span>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {activeHero.superDescription}
                  </p>
                </div>

                {/* Comedy Stat Bars */}
                <div className="grid grid-cols-3 gap-3 pt-1">
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>Chaos</span>
                      <span className="font-mono tabular-nums text-slate-200">
                        {activeHero.chaosStat}/10
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-400"
                        style={{ width: `${activeHero.chaosStat * 10}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>Sleep</span>
                      <span className="font-mono tabular-nums text-slate-200">
                        {activeHero.sleepStat}/10
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-sky-400"
                        style={{ width: `${activeHero.sleepStat * 10}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>Drama</span>
                      <span className="font-mono tabular-nums text-slate-200">
                        {activeHero.dramaStat}/10
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-pink-400"
                        style={{ width: `${activeHero.dramaStat * 10}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Full 5-Friend Interactive Fighter Roster */}
            <section className="space-y-3.5 pt-2 border-t border-slate-800/90">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display font-bold text-xl text-[#F5F2EB]">
                  Choose Your Fighter
                </h2>
                <span className="text-xs text-slate-400">
                  Click any face to preview their signature SFX · All 5 appear in every match
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                {SQUAD_MEMBERS.map((member, index) => {
                  const isSelected = member.id === selectedHero;
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => handleSelectHero(member.id, index)}
                      className={`group rounded-2xl p-4 border text-left flex flex-col items-center text-center gap-3 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                        isSelected
                          ? 'bg-[#202942] border-amber-400 shadow-lg shadow-amber-500/10'
                          : 'bg-[#171D2F] border-slate-800 hover:border-slate-600 hover:bg-[#1C243A]'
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
                        <div className="font-display font-bold text-base text-[#F5F2EB]">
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

            {/* Mobile Quick Link to SFX Board */}
            <div className="md:hidden flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setMenuSection('soundboard')}
                className="text-xs font-semibold text-amber-400 underline underline-offset-4 cursor-pointer"
              >
                Open 15-Clip SFX Soundboard
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
