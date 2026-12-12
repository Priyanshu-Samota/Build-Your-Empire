import React, { useState } from 'react';
import {
  BookMarked,
  Building2,
  CheckCircle2,
  ClipboardList,
  Compass,
  Plus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { FAYOL_PRINCIPLES, LEVEL_DEFINITIONS } from '../data/initialData';
import {
  DepartmentGoal,
  DepartmentId,
  FayolPrincipleId,
  GameState,
} from '../types/game';

export type DockTab = 'staff' | 'tasks' | 'departments' | 'upgrades' | 'principles' | null;

interface ManagementDockProps {
  activeTab: DockTab;
  onChangeTab: (tab: DockTab) => void;
  gameState: GameState;
  onSelectEmployee: (empId: string) => void;
  onHireCandidate: (candidateId: string, deptId: DepartmentId) => void;
  onAssignTask: (taskId: string, empId: string) => void;
  onUnlockDept: (deptId: DepartmentId) => void;
  onBuyExtraDesk: (deptId: DepartmentId) => void;
  onUpgradeComputers: (deptId: DepartmentId) => void;
  onUpgradeFacility: (facility: 'pantry' | 'breakRoom' | 'conference') => void;
  onSetDeptGoal: (deptId: DepartmentId, goal: DepartmentGoal) => void;
  onSetCentralization: (mode: 'centralized' | 'balanced' | 'decentralized') => void;
  onToggleDiscipline: () => void;
  onOpenMasteryReport: () => void;
}

export const ManagementDock: React.FC<ManagementDockProps> = ({
  activeTab,
  onChangeTab,
  gameState,
  onSelectEmployee,
  onHireCandidate,
  onAssignTask,
  onUnlockDept,
  onBuyExtraDesk,
  onUpgradeComputers,
  onUpgradeFacility,
  onSetDeptGoal,
  onSetCentralization,
  onToggleDiscipline,
  onOpenMasteryReport,
}) => {
  const [hireTargetDept, setHireTargetDept] = useState<Record<string, DepartmentId>>({});

  const openTasks = gameState.tasks.filter((t) => t.status !== 'completed');
  const completedTasks = gameState.tasks.filter((t) => t.status === 'completed');
  const unlockedDepts = (Object.keys(gameState.departments) as DepartmentId[]).filter(
    (d) => gameState.departments[d].unlocked
  );

  const tabs: Array<{ id: Exclude<DockTab, null>; label: string; icon: React.ReactNode; meta?: string }> = [
    { id: 'staff', label: 'Staff & Hire', icon: <Users className="w-4 h-4" />, meta: `${gameState.employees.length}` },
    { id: 'tasks', label: 'Tasks', icon: <ClipboardList className="w-4 h-4" />, meta: `${openTasks.length}` },
    { id: 'departments', label: 'Departments', icon: <Compass className="w-4 h-4" /> },
    { id: 'upgrades', label: 'Expansion', icon: <Building2 className="w-4 h-4" /> },
    {
      id: 'principles',
      label: '14 Principles',
      icon: <BookMarked className="w-4 h-4" />,
      meta: `${gameState.allPrinciplesApplied.length}/14`,
    },
  ];

  return (
    <>
      {/* Bottom Floating Navigation Dock */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 bg-white/95 border border-slate-200 rounded-xl shadow-lg p-1.5 flex items-center gap-1 max-w-[96vw] overflow-x-auto">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onChangeTab(isActive ? null : tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.meta && (
                <span
                  className={`font-mono-tabular text-[11px] ${
                    isActive ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {tab.meta}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Left Management Drawer */}
      {activeTab && (
        <aside className="absolute top-0 left-0 bottom-0 w-full sm:w-[420px] bg-white border-r border-slate-200 z-25 shadow-xl flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-slate-900">
              {tabs.find((t) => t.id === activeTab)?.label}
            </h2>
            <button
              onClick={() => onChangeTab(null)}
              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
              aria-label="Close panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5 pb-20">
            {/* TAB: STAFF & HIRE */}
            {activeTab === 'staff' && (
              <>
                <div>
                  <h3 className="text-xs font-semibold text-slate-900 mb-2.5">
                    Active Employees ({gameState.employees.length})
                  </h3>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                    {gameState.employees.map((emp) => (
                      <button
                        key={emp.id}
                        onClick={() => onSelectEmployee(emp.id)}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            {emp.name}
                            {emp.isManager ? ' · Manager' : ''}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {emp.title} · {gameState.departments[emp.department].name.replace(' Department', '')}
                          </div>
                        </div>
                        <div className="text-right font-mono-tabular text-xs shrink-0">
                          <div className="font-semibold text-slate-800">
                            {Math.round(emp.productivity)}% prod
                          </div>
                          <div className={emp.stress > 65 ? 'text-rose-600' : 'text-slate-500'}>
                            {Math.round(emp.stress)}% stress
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <h3 className="text-xs font-semibold text-slate-900 mb-2.5">
                    Recruitment Candidates
                  </h3>
                  <div className="space-y-3">
                    {gameState.candidates.map((cand) => {
                      const chosenDept = hireTargetDept[cand.id] ?? cand.preferredDepartment;
                      const validDept = unlockedDepts.includes(chosenDept)
                        ? chosenDept
                        : unlockedDepts[0];
                      return (
                        <div
                          key={cand.id}
                          className="p-3.5 border border-slate-200 rounded-lg space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-sm font-semibold text-slate-900">{cand.name}</div>
                              <div className="text-xs text-slate-500">
                                {cand.title} · {cand.personality} · Exp {cand.experience}
                              </div>
                            </div>
                            <div className="text-right font-mono-tabular text-xs">
                              <div className="font-semibold text-slate-900">
                                ${cand.askingSalary.toLocaleString()}/mo
                              </div>
                              <div className="text-slate-500">
                                Fee ${cand.hiringFee.toLocaleString()}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 text-xs text-slate-600 font-mono-tabular">
                            <span>HR {cand.skills.hr}</span>
                            <span>·</span>
                            <span>Ops {cand.skills.operations}</span>
                            <span>·</span>
                            <span>Fin {cand.skills.finance}</span>
                            <span>·</span>
                            <span>Mkt {cand.skills.marketing}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            <select
                              value={validDept}
                              onChange={(e) =>
                                setHireTargetDept((prev) => ({
                                  ...prev,
                                  [cand.id]: e.target.value as DepartmentId,
                                }))
                              }
                              className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                            >
                              {unlockedDepts.map((d) => (
                                <option key={d} value={d}>
                                  {gameState.departments[d].name.replace(' Department', '')}
                                </option>
                              ))}
                            </select>
                            <button
                              onClick={() => onHireCandidate(cand.id, validDept)}
                              className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 whitespace-nowrap"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>Hire</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* TAB: TASKS */}
            {activeTab === 'tasks' && (
              <>
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span>Active & Pending Assignments ({openTasks.length})</span>
                    <span className="font-mono-tabular">Completed: {completedTasks.length}</span>
                  </div>

                  {openTasks.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-500 border border-slate-200 rounded-lg">
                      All tasks completed! New assignments arrive throughout the day.
                    </div>
                  ) : (
                    openTasks.map((task) => {
                      const assignee = gameState.employees.find(
                        (e) => e.id === task.assignedEmployeeId
                      );
                      return (
                        <div
                          key={task.id}
                          className="p-3.5 border border-slate-200 rounded-lg space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-sm font-semibold text-slate-900">
                                {task.title}
                              </div>
                              <div className="text-xs text-slate-500 mt-0.5">
                                {gameState.departments[task.department].name.replace(' Department', '')} ·{' '}
                                {task.priority} Priority ·{' '}
                                <span
                                  className={
                                    task.status === 'overdue' ? 'text-rose-600 font-semibold' : ''
                                  }
                                >
                                  {task.status === 'overdue'
                                    ? 'Overdue'
                                    : `${task.deadlineMinutesLeft}m left`}
                                </span>
                              </div>
                            </div>
                            <div className="text-right font-mono-tabular text-xs font-semibold text-emerald-700 shrink-0">
                              +${task.reward.toLocaleString()}
                            </div>
                          </div>

                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-sky-600 transition-all duration-200"
                              style={{ width: `${Math.round(task.progress)}%` }}
                            />
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs text-slate-600 truncate">
                              {assignee ? `Assigned: ${assignee.name}` : 'Unassigned'}
                            </span>
                            <select
                              value={task.assignedEmployeeId ?? ''}
                              onChange={(e) => {
                                if (e.target.value) onAssignTask(task.id, e.target.value);
                              }}
                              className="px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md max-w-[175px]"
                            >
                              <option value="">Assign staff...</option>
                              {gameState.employees.map((emp) => (
                                <option key={emp.id} value={emp.id}>
                                  {emp.name} ({emp.department.toUpperCase()})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            )}

            {/* TAB: DEPARTMENTS & POLICIES */}
            {activeTab === 'departments' && (
              <>
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-slate-900">Management Policies</h3>
                  <div className="p-3.5 border border-slate-200 rounded-lg space-y-3">
                    <div>
                      <div className="text-xs font-medium text-slate-700 mb-1.5">
                        Decision Authority (Centralisation)
                      </div>
                      <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg">
                        {(['centralized', 'balanced', 'decentralized'] as const).map((mode) => (
                          <button
                            key={mode}
                            onClick={() => onSetCentralization(mode)}
                            className={`px-2 py-1.5 text-xs font-semibold rounded-md capitalize transition-colors ${
                              gameState.policies.centralization === mode
                                ? 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <div>
                        <div className="text-xs font-medium text-slate-800">
                          Strict Attendance & Discipline
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Reduces tardiness across departments
                        </div>
                      </div>
                      <button
                        onClick={onToggleDiscipline}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                          gameState.policies.strictDiscipline
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {gameState.policies.strictDiscipline ? 'Active' : 'Standard'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <h3 className="text-xs font-semibold text-slate-900">Department Overview</h3>
                  {(Object.keys(gameState.departments) as DepartmentId[]).map((deptId) => {
                    const dept = gameState.departments[deptId];
                    const staff = gameState.employees.filter((e) => e.department === deptId);
                    const mgr = gameState.employees.find((e) => e.id === dept.managerId);

                    return (
                      <div
                        key={deptId}
                        className="p-3.5 border border-slate-200 rounded-lg space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-sm font-semibold text-slate-900">{dept.name}</div>
                            <div className="text-xs text-slate-500">
                              {dept.unlocked
                                ? `${staff.length} staff · Manager: ${mgr ? mgr.name : 'Unassigned'}`
                                : `Locked · Unlock cost $${dept.unlockCost.toLocaleString()}`}
                            </div>
                          </div>
                          {dept.unlocked ? (
                            <span className="font-mono-tabular text-sm font-bold text-slate-900">
                              {dept.performance}%
                            </span>
                          ) : (
                            <button
                              onClick={() => onUnlockDept(deptId)}
                              className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg"
                            >
                              Unlock
                            </button>
                          )}
                        </div>

                        {dept.unlocked && (
                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                            <span className="text-xs text-slate-600">Focus Objective</span>
                            <select
                              value={dept.goal}
                              onChange={(e) =>
                                onSetDeptGoal(deptId, e.target.value as DepartmentGoal)
                              }
                              className="px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md"
                            >
                              <option value="Balanced">Balanced</option>
                              <option value="Growth">Growth</option>
                              <option value="Quality">Quality</option>
                              <option value="Efficiency">Efficiency</option>
                            </select>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* TAB: OFFICE UPGRADES & EXPANSION */}
            {activeTab === 'upgrades' && (
              <>
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                  <div className="font-semibold text-slate-900">
                    Next Company Tier Requirements
                  </div>
                  {gameState.companyLevel < 5 ? (
                    (() => {
                      const nextLvl = (gameState.companyLevel + 1) as 2 | 3 | 4 | 5;
                      const req = LEVEL_DEFINITIONS[nextLvl];
                      return (
                        <div className="text-slate-600 font-mono-tabular space-y-0.5">
                          <div>Target: Lv {nextLvl} {req.title}</div>
                          <div>
                            Balance ${req.minBalance.toLocaleString()} · Rep {req.minRep} · Staff {req.minEmployees} · Depts {req.minDepts}
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="text-emerald-700 font-semibold">
                      Maximum Level Reached: Business Empire!
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-slate-900">Facility Expansions</h3>

                  <div className="p-3.5 border border-slate-200 rounded-lg flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        Conference Area Wing
                      </div>
                      <div className="text-xs text-slate-500">
                        {gameState.upgrades.conferenceUnlocked
                          ? 'Built · Boosts large strategy meetings'
                          : 'Unlocks executive conference wing (+6 Reputation)'}
                      </div>
                    </div>
                    <button
                      onClick={() => onUpgradeFacility('conference')}
                      disabled={gameState.upgrades.conferenceUnlocked}
                      className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-semibold rounded-lg whitespace-nowrap"
                    >
                      {gameState.upgrades.conferenceUnlocked ? 'Built' : 'Build $7,500'}
                    </button>
                  </div>

                  <div className="p-3.5 border border-slate-200 rounded-lg flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        Pantry Espresso & Snacks (Tier {gameState.upgrades.pantryLevel}/3)
                      </div>
                      <div className="text-xs text-slate-500">
                        Faster stress recovery during pantry visits
                      </div>
                    </div>
                    <button
                      onClick={() => onUpgradeFacility('pantry')}
                      disabled={gameState.upgrades.pantryLevel >= 3}
                      className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-semibold rounded-lg whitespace-nowrap"
                    >
                      {gameState.upgrades.pantryLevel >= 3
                        ? 'Maxed'
                        : `Upgrade $${gameState.upgrades.pantryLevel === 1 ? '2,200' : '3,800'}`}
                    </button>
                  </div>

                  <div className="p-3.5 border border-slate-200 rounded-lg flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-900">
                        Break Room Lounge (Tier {gameState.upgrades.breakRoomLevel}/3)
                      </div>
                      <div className="text-xs text-slate-500">
                        Upgrades recreation table & boosts happiness
                      </div>
                    </div>
                    <button
                      onClick={() => onUpgradeFacility('breakRoom')}
                      disabled={gameState.upgrades.breakRoomLevel >= 3}
                      className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-semibold rounded-lg whitespace-nowrap"
                    >
                      {gameState.upgrades.breakRoomLevel >= 3
                        ? 'Maxed'
                        : `Upgrade $${gameState.upgrades.breakRoomLevel === 1 ? '2,400' : '4,000'}`}
                    </button>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <h3 className="text-xs font-semibold text-slate-900">
                    Department Desks & Equipment
                  </h3>
                  {unlockedDepts.map((deptId) => {
                    const dept = gameState.departments[deptId];
                    const pcCost = dept.computerLevel === 1 ? 2600 : 4200;
                    return (
                      <div
                        key={deptId}
                        className="p-3.5 border border-slate-200 rounded-lg space-y-2.5"
                      >
                        <div className="text-sm font-semibold text-slate-900">{dept.name}</div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => onBuyExtraDesk(deptId)}
                            disabled={dept.extraDesks >= 2}
                            className="flex-1 px-2.5 py-2 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 flex items-center justify-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>
                              {dept.extraDesks >= 2 ? 'Max Desks' : 'Desk ($1,800)'}
                            </span>
                          </button>
                          <button
                            onClick={() => onUpgradeComputers(deptId)}
                            disabled={dept.computerLevel >= 3}
                            className="flex-1 px-2.5 py-2 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50"
                          >
                            {dept.computerLevel >= 3
                              ? 'PC Tier 3 (Max)'
                              : `PC Tier ${dept.computerLevel + 1} ($${pcCost.toLocaleString()})`}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* TAB: FAYOL 14 PRINCIPLES */}
            {activeTab === 'principles' && (
              <div className="space-y-3">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs flex items-center justify-between gap-2">
                  <div>
                    <div className="text-slate-900 font-semibold">
                      14 Principles Progress
                    </div>
                    <div className="font-mono-tabular text-slate-600">
                      {gameState.allPrinciplesApplied.length} / 14 Applied
                    </div>
                  </div>
                  <button
                    onClick={onOpenMasteryReport}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    Mastery Report
                  </button>
                </div>
                {(Object.keys(FAYOL_PRINCIPLES) as FayolPrincipleId[]).map((pid) => {
                  const p = FAYOL_PRINCIPLES[pid];
                  const applied = gameState.allPrinciplesApplied.includes(pid);
                  const log = gameState.principleLogs?.[pid];
                  return (
                    <div
                      key={pid}
                      className={`p-3 rounded-lg border ${
                        applied
                          ? 'bg-emerald-50/50 border-emerald-200'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {p.number}. {p.name}
                        </span>
                        {applied ? (
                          <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1 whitespace-nowrap">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              Applied{log && log.count > 1 ? ` (${log.count}x)` : ''}
                            </span>
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">Pending</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{p.summary}</p>
                      {applied && log && log.examples.length > 0 ? (
                        <div className="mt-2 pt-2 border-t border-emerald-200/70 space-y-1">
                          <div className="text-[11px] font-semibold text-emerald-900">
                            Decisions demonstrating this principle:
                          </div>
                          {log.examples.slice(0, 2).map((ex, idx) => (
                            <div key={idx} className="text-[11px] text-slate-700">
                              • {ex}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-sky-700 mt-1">Tip: {p.gameplayTip}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      )}
    </>
  );
};
