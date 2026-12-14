import { Crown, RotateCcw, Trophy, Users } from 'lucide-react';
import {
  DIFFICULTIES,
  GameRunSummary,
  SQUAD_BY_ID,
  SQUAD_MEMBERS,
  getFunnyAwardTitle,
} from '../data/squad';
import { FaceAvatar } from './FaceAvatar';

interface SquadReportCardProps {
  summary: GameRunSummary;
  onPlayAgain: () => void;
  onBackToMenu: () => void;
}

export function SquadReportCard({
  summary,
  onPlayAgain,
  onBackToMenu,
}: SquadReportCardProps) {
  const hero = SQUAD_BY_ID[summary.heroId];
  const nemesis = SQUAD_BY_ID[summary.nemesisId];
  const award = getFunnyAwardTitle(summary);
  const diffLabel = DIFFICULTIES[summary.difficulty].label;
  const roastQuote =
    nemesis.roastQuotes[summary.score % nemesis.roastQuotes.length];

  const modeTitle =
    summary.mode === 'brawl'
      ? 'Squad Brawl 1v1'
      : summary.mode === 'havoc'
        ? 'Hostel Shooter Havoc'
        : 'Whack-a-Bro Blitz';

  return (
    <div className="w-full max-w-3xl mx-auto px-3 sm:px-6 py-6 sm:py-8">
      <div className="arcade-panel rounded-2xl p-5 sm:p-8 space-y-6">
        {/* Top Award Banner */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-5 pb-6 border-b-2 border-slate-700/70">
          <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4">
            <div className="relative">
              <FaceAvatar member={hero} size="lg" />
              {summary.victory && (
                <div className="absolute -top-3 -right-2 w-8 h-8 rounded-full bg-amber-400 border-2 border-slate-950 flex items-center justify-center">
                  <Crown className="w-4 h-4 text-slate-950" />
                </div>
              )}
            </div>
            <div>
              <div className="text-xs text-amber-400 font-bold">
                {modeTitle} · {diffLabel}
                {summary.isNewBest ? ' · New Best Score' : ''}
              </div>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#F5F2EB] mt-1">
                {award.title}
              </h2>
              <p className="text-sm text-slate-300 mt-1 max-w-md">
                {award.subtitle}
              </p>
            </div>
          </div>

          <div className="text-center sm:text-right shrink-0 bg-[#101420] border-2 border-slate-700 rounded-xl px-5 py-3">
            <div className="text-xs text-slate-400 font-semibold">Final Score</div>
            <div className="font-mono font-extrabold text-3xl sm:text-4xl tabular-nums text-amber-400">
              {summary.score.toLocaleString()}
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-400 mt-1 flex items-center justify-center sm:justify-end gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              Best: {summary.bestScore.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Key Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-[#101420] rounded-xl p-3.5 border-2 border-slate-800">
            <div className="text-xs text-slate-400">Max Combo</div>
            <div className="font-mono font-extrabold text-xl tabular-nums text-amber-300 mt-0.5">
              {summary.maxCombo}x
            </div>
          </div>
          <div className="bg-[#101420] rounded-xl p-3.5 border-2 border-slate-800">
            <div className="text-xs text-slate-400">Hits & Bonks</div>
            <div className="font-mono font-extrabold text-xl tabular-nums text-[#F5F2EB] mt-0.5">
              {summary.totalBonks}
            </div>
          </div>
          <div className="bg-[#101420] rounded-xl p-3.5 border-2 border-slate-800">
            <div className="text-xs text-slate-400">
              {summary.mode === 'brawl' ? 'KOs Scored' : 'Loot Grabbed'}
            </div>
            <div className="font-mono font-extrabold text-xl tabular-nums text-[#F5F2EB] mt-0.5">
              {summary.mode === 'brawl' ? `${summary.roundsWon ?? 0}/4` : summary.snacksCollected}
            </div>
          </div>
          <div className="bg-[#101420] rounded-xl p-3.5 border-2 border-slate-800">
            <div className="text-xs text-slate-400">Time</div>
            <div className="font-mono font-extrabold text-xl tabular-nums text-[#F5F2EB] mt-0.5">
              {summary.survivalSeconds}s
            </div>
          </div>
        </div>

        {/* All 5 Friends Breakdown */}
        <div className="space-y-2.5">
          <h3 className="font-display font-bold text-sm text-slate-300">
            Squad Damage & Bonk Tally
          </h3>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
            {SQUAD_MEMBERS.map((member) => {
              const count = summary.bonksByFriend[member.id] ?? 0;
              const isHero = member.id === summary.heroId && summary.mode !== 'whack';
              return (
                <div
                  key={member.id}
                  className="bg-[#101420] border-2 border-slate-800 rounded-xl p-2.5 flex flex-col items-center text-center gap-1.5"
                >
                  <FaceAvatar member={member} size="sm" />
                  <div className="text-xs font-bold text-[#F5F2EB] truncate w-full">
                    {member.name}
                  </div>
                  <div className="font-mono text-xs tabular-nums text-amber-400 font-bold">
                    {isHero ? 'You' : `${count} hits`}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Savage Squad Roast Box */}
        <div className="bg-[#101420] border-2 border-rose-500/40 rounded-xl p-4 flex items-center gap-4">
          <FaceAvatar member={nemesis} size="sm" />
          <div className="text-sm text-slate-200 leading-relaxed font-medium">
            {roastQuote}
          </div>
        </div>

        {/* Tactile Arcade Action Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onBackToMenu}
            className="arcade-btn-secondary min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Users className="w-4 h-4" />
            Change Mode / Fighter
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="arcade-btn-primary min-h-[44px] px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Rematch Now
          </button>
        </div>
      </div>
    </div>
  );
}
