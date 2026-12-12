import React from 'react';
import { Award, CheckCircle2, Circle, X } from 'lucide-react';
import { FAYOL_PRINCIPLES, LEVEL_DEFINITIONS } from '../data/initialData';
import { FayolPrincipleId, GameState } from '../types/game';

interface MasteryReportModalProps {
  gameState: GameState;
  onClose: () => void;
}

export const MasteryReportModal: React.FC<MasteryReportModalProps> = ({
  gameState,
  onClose,
}) => {
  const principleIds = Object.keys(FAYOL_PRINCIPLES) as FayolPrincipleId[];
  const appliedCount = gameState.allPrinciplesApplied.length;
  const totalApplications = principleIds.reduce(
    (sum, pid) => sum + (gameState.principleLogs?.[pid]?.count ?? 0),
    0
  );
  const masteryPct = Math.round((appliedCount / 14) * 100);

  const avgHappiness =
    gameState.employees.length > 0
      ? Math.round(
          gameState.employees.reduce((s, e) => s + e.happiness, 0) /
            gameState.employees.length
        )
      : 0;
  const avgProductivity =
    gameState.employees.length > 0
      ? Math.round(
          gameState.employees.reduce((s, e) => s + e.productivity, 0) /
            gameState.employees.length
        )
      : 0;

  const masteryTier =
    appliedCount === 14 && totalApplications >= 20
      ? 'Executive Fayol Master'
      : appliedCount >= 11
      ? 'Senior Management Strategist'
      : appliedCount >= 6
      ? 'Developing People Leader'
      : 'Emerging Office Manager';

  const masteredPrinciples = principleIds.filter(
    (pid) => (gameState.principleLogs?.[pid]?.count ?? 0) >= 2
  );
  const unappliedPrinciples = principleIds.filter(
    (pid) => !gameState.allPrinciplesApplied.includes(pid)
  );

  return (
    <div className="fixed inset-0 z-55 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-sky-700">
                Day {gameState.day} · {LEVEL_DEFINITIONS[gameState.companyLevel].title}
              </div>
              <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-900 truncate">
                Fayol&apos;s Principles Mastery Report
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg transition-colors shrink-0"
            aria-label="Close Mastery Report"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 border border-slate-200 rounded-xl">
              <div className="text-xs text-slate-500">Leadership Tier</div>
              <div className="font-display font-bold text-sm text-slate-900 mt-1">
                {masteryTier}
              </div>
            </div>
            <div className="p-4 border border-slate-200 rounded-xl">
              <div className="text-xs text-slate-500">Principles Applied</div>
              <div className="font-mono-tabular font-bold text-xl text-sky-700 mt-0.5">
                {appliedCount} / 14{' '}
                <span className="text-xs font-medium text-slate-500">({masteryPct}%)</span>
              </div>
            </div>
            <div className="p-4 border border-slate-200 rounded-xl">
              <div className="text-xs text-slate-500">Total Decisions Logged</div>
              <div className="font-mono-tabular font-bold text-xl text-slate-900 mt-0.5">
                {totalApplications}
              </div>
            </div>
            <div className="p-4 border border-slate-200 rounded-xl">
              <div className="text-xs text-slate-500">Organisation Health</div>
              <div className="font-mono-tabular font-bold text-sm text-emerald-700 mt-1">
                {avgProductivity}% prod · {avgHappiness}% happy
              </div>
            </div>
          </div>

          {/* Strengths & Next Growth Focus */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-xl space-y-1.5">
              <div className="text-xs font-semibold text-emerald-900">
                Strongest Demonstrated Habits ({masteredPrinciples.length})
              </div>
              {masteredPrinciples.length > 0 ? (
                <p className="text-xs text-slate-700 leading-relaxed">
                  Repeatedly practiced:{' '}
                  {masteredPrinciples
                    .map((pid) => `#${FAYOL_PRINCIPLES[pid].number} ${FAYOL_PRINCIPLES[pid].name}`)
                    .join(', ')}
                  .
                </p>
              ) : (
                <p className="text-xs text-slate-600">
                  Apply principles multiple times across workplace situations and office actions to master them.
                </p>
              )}
            </div>

            <div className="p-4 bg-sky-50/70 border border-sky-200 rounded-xl space-y-1.5">
              <div className="text-xs font-semibold text-sky-900">
                Remaining Principles to Practice ({unappliedPrinciples.length})
              </div>
              {unappliedPrinciples.length > 0 ? (
                <p className="text-xs text-slate-700 leading-relaxed">
                  Next focus:{' '}
                  {unappliedPrinciples
                    .slice(0, 5)
                    .map((pid) => `#${FAYOL_PRINCIPLES[pid].number} ${FAYOL_PRINCIPLES[pid].name}`)
                    .join(', ')}
                  {unappliedPrinciples.length > 5
                    ? ` (+${unappliedPrinciples.length - 5} more)`
                    : ''}
                  .
                </p>
              ) : (
                <p className="text-xs text-emerald-800 font-medium">
                  Outstanding! You have demonstrated every one of Henri Fayol&apos;s 14 Principles in active management gameplay.
                </p>
              )}
            </div>
          </div>

          {/* Complete 14-Principle Breakdown */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              All 14 Principles — Situations &amp; Management Decisions
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {principleIds.map((pid) => {
                const info = FAYOL_PRINCIPLES[pid];
                const log = gameState.principleLogs?.[pid] ?? { count: 0, examples: [] };
                const applied = gameState.allPrinciplesApplied.includes(pid);
                const statusLabel =
                  log.count >= 2
                    ? `Mastered (${log.count}x)`
                    : applied
                    ? `Applied (${Math.max(1, log.count)}x)`
                    : 'Not Yet Applied';

                return (
                  <div
                    key={pid}
                    className={`p-3.5 rounded-xl border space-y-2 ${
                      log.count >= 2
                        ? 'bg-emerald-50/60 border-emerald-300'
                        : applied
                        ? 'bg-sky-50/50 border-sky-200'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {applied ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                        )}
                        <span className="text-xs font-bold text-slate-900 truncate">
                          #{info.number} {info.name}
                        </span>
                      </div>
                      <span
                        className={`font-mono-tabular text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                          log.count >= 2
                            ? 'text-emerald-700'
                            : applied
                            ? 'text-sky-700'
                            : 'text-slate-400'
                        }`}
                      >
                        {statusLabel}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{info.summary}</p>

                    {log.examples.length > 0 ? (
                      <div className="pt-2 border-t border-slate-200/80 space-y-1 text-[11px] text-slate-700">
                        <div className="font-semibold text-slate-800">
                          Situations &amp; Decisions:
                        </div>
                        {log.examples.slice(0, 3).map((ex, idx) => (
                          <div key={idx}>• {ex}</div>
                        ))}
                      </div>
                    ) : (
                      <div className="pt-1.5 border-t border-slate-100 text-[11px] text-sky-700">
                        How to apply: {info.gameplayTip}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            Company Balance:{' '}
            <span className="font-mono-tabular font-semibold text-slate-900">
              ${gameState.balance.toLocaleString()}
            </span>{' '}
            · Reputation{' '}
            <span className="font-mono-tabular font-semibold text-slate-900">
              {Math.round(gameState.reputation)}
            </span>
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            Back to Office
          </button>
        </div>
      </div>
    </div>
  );
};
