import { RotateCcw, Trophy, Users } from 'lucide-react';
import {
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
  const roastQuote =
    nemesis.roastQuotes[summary.score % nemesis.roastQuotes.length];

  return (
    <div className="w-full max-w-3xl mx-auto px-4 py-8">
      <div className="bg-[#192033] border border-slate-700/80 rounded-2xl p-6 sm:p-8 space-y-6">
        {/* Top Award Banner */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-5 pb-6 border-b border-slate-700/70">
          <div className="flex items-center gap-4">
            <FaceAvatar member={hero} size="lg" />
            <div>
              <div className="text-xs text-amber-400 font-semibold">
                {summary.mode === 'havoc' ? 'Hostel Havoc Report Card' : 'Whack-a-Bro Blitz Report Card'}
                {summary.isNewBest ? ' · New Personal Best' : ''}
              </div>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#F5F2EB] mt-0.5">
                {award.title}
              </h2>
              <p className="text-sm text-slate-400 mt-1 max-w-md">
                {award.subtitle}
              </p>
            </div>
          </div>

          <div className="text-center sm:text-right shrink-0">
            <div className="text-xs text-slate-400">Final Score</div>
            <div className="font-mono font-extrabold text-4xl tabular-nums text-amber-400">
              {summary.score.toLocaleString()}
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-400 mt-1 flex items-center justify-center sm:justify-end gap-1.5">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              Best: {summary.bestScore.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Clean Key Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-[#111520] rounded-xl p-3.5 border border-slate-800">
            <div className="text-xs text-slate-400">Max Combo</div>
            <div className="font-mono font-bold text-xl tabular-nums text-[#F5F2EB] mt-0.5">
              {summary.maxCombo}x
            </div>
          </div>
          <div className="bg-[#111520] rounded-xl p-3.5 border border-slate-800">
            <div className="text-xs text-slate-400">Total Bonks</div>
            <div className="font-mono font-bold text-xl tabular-nums text-[#F5F2EB] mt-0.5">
              {summary.totalBonks}
            </div>
          </div>
          <div className="bg-[#111520] rounded-xl p-3.5 border border-slate-800">
            <div className="text-xs text-slate-400">Snacks & Tiaras</div>
            <div className="font-mono font-bold text-xl tabular-nums text-[#F5F2EB] mt-0.5">
              {summary.snacksCollected}
            </div>
          </div>
          <div className="bg-[#111520] rounded-xl p-3.5 border border-slate-800">
            <div className="text-xs text-slate-400">Time Survived</div>
            <div className="font-mono font-bold text-xl tabular-nums text-[#F5F2EB] mt-0.5">
              {summary.survivalSeconds}s
            </div>
          </div>
        </div>

        {/* All 5 Friends Bonk Breakdown */}
        <div className="space-y-3">
          <h3 className="font-display font-bold text-sm text-slate-300">
            Squad Bonk Tally
          </h3>
          <div className="grid grid-cols-5 gap-2.5 sm:gap-3">
            {SQUAD_MEMBERS.map((member) => {
              const count = summary.bonksByFriend[member.id] ?? 0;
              const isHero = member.id === summary.heroId && summary.mode === 'havoc';
              return (
                <div
                  key={member.id}
                  className="bg-[#111520] border border-slate-800 rounded-xl p-2.5 flex flex-col items-center text-center gap-1.5"
                >
                  <FaceAvatar member={member} size="sm" />
                  <div className="text-xs font-semibold text-[#F5F2EB] truncate w-full">
                    {member.name}
                  </div>
                  <div className="font-mono text-xs tabular-nums text-amber-400 font-bold">
                    {isHero ? 'Hero' : `${count} bonks`}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Squad Roast Quote */}
        <div className="bg-[#111520] border border-slate-800 rounded-xl p-4 flex items-center gap-4">
          <FaceAvatar member={nemesis} size="sm" />
          <div className="text-sm text-slate-200 leading-relaxed">
            {roastQuote}
          </div>
        </div>

        {/* Clear Action Row */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onBackToMenu}
            className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Users className="w-4 h-4" />
            Switch Character
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="px-6 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
}
