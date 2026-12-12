import React, { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, TrendingUp } from 'lucide-react';
import { FAYOL_PRINCIPLES } from '../data/initialData';
import { DailyReport, DepartmentId, FayolPrincipleId, GameState } from '../types/game';

interface DailyReportModalProps {
  report: DailyReport;
  gameState: GameState;
  onNextDay: () => void;
  onOpenMasteryReport: () => void;
}

export const DailyReportModal: React.FC<DailyReportModalProps> = ({
  report,
  gameState,
  onNextDay,
  onOpenMasteryReport,
}) => {
  const [viewMode, setViewMode] = useState<'summary' | 'principles'>('summary');
  const deptIds = (Object.keys(gameState.departments) as DepartmentId[]).filter(
    (id) => gameState.departments[id].unlocked
  );

  const unappliedPrinciples =
    report.unappliedPrinciples ??
    (Object.keys(FAYOL_PRINCIPLES) as FayolPrincipleId[]).filter(
      (pid) => !gameState.allPrinciplesApplied.includes(pid)
    );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50">
          <div>
            <div className="text-xs font-semibold text-sky-700">
              6:00 PM · End of Workday Summary
            </div>
            <h2 className="font-display font-bold text-2xl text-slate-900">
              Day {report.day} Performance Report
            </h2>
          </div>
          <div className="text-right font-mono-tabular">
            <div className="text-xs text-slate-500">Company Balance</div>
            <div className="text-xl font-bold text-slate-900">
              ${gameState.balance.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* View Toggle + Mastery Report Button */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
              <button
                onClick={() => setViewMode('summary')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'summary'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Daily Performance
              </button>
              <button
                onClick={() => setViewMode('principles')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'principles'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>14 Principles Report ({gameState.allPrinciplesApplied.length}/14)</span>
              </button>
            </div>

            <button
              onClick={onOpenMasteryReport}
              className="px-3.5 py-1.5 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Open Mastery Report
            </button>
          </div>

          {viewMode === 'principles' ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-600">
                Complete record of Henri Fayol&apos;s 14 Principles of Management and the workplace decisions you made to demonstrate them.
              </p>
              <div className="grid sm:grid-cols-2 gap-3">
                {(Object.keys(FAYOL_PRINCIPLES) as FayolPrincipleId[]).map((pid) => {
                  const p = FAYOL_PRINCIPLES[pid];
                  const applied = gameState.allPrinciplesApplied.includes(pid);
                  const log = gameState.principleLogs?.[pid];
                  return (
                    <div
                      key={pid}
                      className={`p-3.5 rounded-xl border space-y-1.5 ${
                        applied
                          ? 'bg-emerald-50/50 border-emerald-200'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          #{p.number} {p.name}
                        </span>
                        <span
                          className={`text-xs font-semibold whitespace-nowrap ${
                            applied ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {applied ? `Applied${log && log.count > 1 ? ` (${log.count}x)` : ''}` : 'Not Yet Applied'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{p.summary}</p>
                      {applied && log && log.examples.length > 0 ? (
                        <div className="pt-1.5 border-t border-emerald-200/70 space-y-0.5 text-[11px] text-slate-700">
                          {log.examples.slice(0, 2).map((ex, i) => (
                            <div key={i}>• {ex}</div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-sky-700">Tip: {p.gameplayTip}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              {/* Financial & Task Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 border border-slate-200 rounded-xl">
                  <div className="text-xs text-slate-500">Revenue Earned</div>
                  <div className="font-mono-tabular font-bold text-lg text-emerald-700 mt-0.5">
                    +${report.revenueEarned.toLocaleString()}
                  </div>
                </div>
                <div className="p-3.5 border border-slate-200 rounded-xl">
                  <div className="text-xs text-slate-500">Total Expenses</div>
                  <div className="font-mono-tabular font-bold text-lg text-rose-600 mt-0.5">
                    -${report.totalExpenses.toLocaleString()}
                  </div>
                </div>
                <div className="p-3.5 border border-slate-200 rounded-xl">
                  <div className="text-xs text-slate-500">Net Result</div>
                  <div
                    className={`font-mono-tabular font-bold text-lg mt-0.5 ${
                      report.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {report.netProfit >= 0 ? '+' : '-'}$
                    {Math.abs(report.netProfit).toLocaleString()}
                  </div>
                </div>
                <div className="p-3.5 border border-slate-200 rounded-xl">
                  <div className="text-xs text-slate-500">Tasks Completed</div>
                  <div className="font-mono-tabular font-bold text-lg text-slate-900 mt-0.5">
                    {report.tasksCompleted}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      ({report.tasksPending} open · {report.tasksOverdue} overdue)
                    </span>
                  </div>
                </div>
              </div>

              {/* Workforce & Department Metrics */}
              <div className="grid sm:grid-cols-2 gap-5">
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900">Workforce Health</h3>
                  <div className="border border-slate-200 rounded-xl p-4 space-y-2.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Average Productivity</span>
                      <span className="font-mono-tabular font-bold text-slate-900">
                        {report.avgProductivity}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Employee Happiness</span>
                      <span className="font-mono-tabular font-bold text-emerald-700">
                        {report.avgHappiness}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Average Stress Level</span>
                      <span
                        className={`font-mono-tabular font-bold ${
                          report.avgStress > 60 ? 'text-rose-600' : 'text-slate-900'
                        }`}
                      >
                        {report.avgStress}%
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-slate-100">
                      <span className="text-slate-600">Attendance</span>
                      <span className="font-mono-tabular text-slate-900">
                        {report.attendancePresent} Present · {report.attendanceLate} Late ·{' '}
                        {report.attendanceAbsent} Absent
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Workplace Conflicts</span>
                      <span className="font-mono-tabular text-slate-900">
                        {report.conflictsResolved}/{report.conflictsOccurred} resolved
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900">Department Performance</h3>
                  <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                    {deptIds.map((deptId) => {
                      const score = report.departmentScores[deptId];
                      return (
                        <div key={deptId} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="font-medium text-slate-700">
                              {gameState.departments[deptId].name}
                            </span>
                            <span className="font-mono-tabular font-bold text-slate-900">
                              {score}%
                            </span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${score}%`,
                                backgroundColor: gameState.departments[deptId].color,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Principles Applied Today & Situation/Decision Context */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  Management Principles Applied Today ({report.principlesAppliedToday.length})
                </h3>
                {report.principlesAppliedToday.length > 0 ? (
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {report.principlesAppliedToday.map((pid) => {
                      const p = FAYOL_PRINCIPLES[pid];
                      const matches =
                        report.principleExamplesToday?.filter((e) => e.principleId === pid) ?? [];
                      const latest = matches[matches.length - 1];
                      return (
                        <div
                          key={pid}
                          className="px-3.5 py-2.5 bg-sky-50 border border-sky-200 rounded-lg text-xs space-y-1"
                        >
                          <div className="font-semibold text-slate-900">
                            #{p.number} {p.name}
                          </div>
                          <div className="text-slate-600">{p.summary}</div>
                          {latest && (
                            <div className="text-[11px] text-sky-900 pt-1 border-t border-sky-200/70">
                              {latest.situationTitle
                                ? `${latest.situationTitle} → ${latest.decisionLabel}`
                                : latest.example}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-xs text-slate-500">
                    No principles logged today. Assign matching tasks, appoint managers, or resolve workplace situations tomorrow.
                  </div>
                )}

                {/* Principles Not Yet Applied */}
                {unappliedPrinciples.length > 0 && (
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="text-xs font-semibold text-slate-900">
                      Principles Not Yet Applied ({unappliedPrinciples.length}/14 remaining)
                    </div>
                    <div className="grid sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
                      {unappliedPrinciples.map((pid) => {
                        const p = FAYOL_PRINCIPLES[pid];
                        return (
                          <div key={pid} className="text-slate-600">
                            <span className="font-semibold text-slate-800">
                              #{p.number} {p.name}:
                            </span>{' '}
                            {p.gameplayTip}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Achievements & Areas for Improvement */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-xl space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Positive Achievements</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {report.achievements.map((a, i) => (
                      <li key={i}>• {a}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 bg-amber-50/60 border border-amber-200 rounded-xl space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                    <TrendingUp className="w-4 h-4" />
                    <span>Areas to Improve</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {report.improvements.map((imp, i) => (
                      <li key={i}>• {imp}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            Progress auto-saved · Principles demonstrated:{' '}
            <span className="font-mono-tabular font-semibold text-slate-800">
              {gameState.allPrinciplesApplied.length}/14
            </span>
          </div>
          <button
            onClick={onNextDay}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Start Next Working Day</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
