import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Coffee,
  RefreshCw,
  Shield,
  UserMinus,
  X,
} from 'lucide-react';
import { DepartmentId, Employee, GameState } from '../types/game';

interface EmployeeDrawerProps {
  employee: Employee;
  gameState: GameState;
  onClose: () => void;
  onAdjustSalary: (empId: string, delta: number) => void;
  onAssignTask: (taskId: string, empId: string) => void;
  onReassignDept: (empId: string, deptId: DepartmentId) => void;
  onAppointManager: (empId: string) => void;
  onTrain: (empId: string) => void;
  onReward: (empId: string) => void;
  onSendBreak: (empId: string) => void;
  onRedistribute: (empId: string) => void;
  onTerminate: (empId: string) => void;
}

function MeterRow({ label, value, tone }: { label: string; value: number; tone: 'sky' | 'emerald' | 'amber' | 'rose' }) {
  const colors = {
    sky: 'bg-sky-600',
    emerald: 'bg-emerald-600',
    amber: 'bg-amber-500',
    rose: 'bg-rose-600',
  };
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-slate-600 font-medium">{label}</span>
        <span className="font-mono-tabular font-semibold text-slate-900">{Math.round(value)}%</span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-200 ${colors[tone]}`}
          style={{ width: `${Math.max(3, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}

export const EmployeeDrawer: React.FC<EmployeeDrawerProps> = ({
  employee,
  gameState,
  onClose,
  onAdjustSalary,
  onAssignTask,
  onReassignDept,
  onAppointManager,
  onTrain,
  onReward,
  onSendBreak,
  onRedistribute,
  onTerminate,
}) => {
  const [confirmFire, setConfirmFire] = useState(false);

  const openTasks = gameState.tasks.filter((t) => t.status !== 'completed');
  const currentTask = gameState.tasks.find((t) => t.id === employee.currentAssignmentId);
  const supervisor =
    employee.supervisorId === 'owner'
      ? 'Office Manager (You)'
      : gameState.employees.find((e) => e.id === employee.supervisorId)?.name ?? 'Office Manager (You)';
  const unlockedDepts = (Object.keys(gameState.departments) as DepartmentId[]).filter(
    (d) => gameState.departments[d].unlocked
  );

  return (
    <aside className="w-full sm:w-[390px] bg-white border-l border-slate-200 h-full flex flex-col z-20 shadow-lg shrink-0">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-11 h-11 rounded-full border-2 border-slate-900 flex items-center justify-center font-display font-bold text-white shrink-0"
            style={{ backgroundColor: employee.appearance.shirtColor }}
          >
            {employee.name
              .split(' ')
              .map((n) => n[0])
              .join('')}
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-bold text-lg text-slate-900 truncate">
              {employee.name}
            </h2>
            <p className="text-xs text-slate-600 truncate">
              {employee.title} · {gameState.departments[employee.department].name}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              Age {employee.age} · {employee.personality} · {employee.attendance}
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          aria-label="Close profile"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* Core Performance Meters */}
        <div className="space-y-3">
          <MeterRow label="Productivity" value={employee.productivity} tone="sky" />
          <MeterRow label="Happiness" value={employee.happiness} tone="emerald" />
          <MeterRow
            label="Stress Level"
            value={employee.stress}
            tone={employee.stress > 65 ? 'rose' : 'amber'}
          />
          <MeterRow
            label="Workload"
            value={employee.workload}
            tone={employee.workload > 70 ? 'rose' : 'sky'}
          />
        </div>

        {/* Reporting & Compensation */}
        <div className="pt-3 border-t border-slate-100 space-y-2.5 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-500">Direct Supervisor</span>
            <span className="font-semibold text-slate-900">{supervisor}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Experience</span>
            <span className="font-mono-tabular font-semibold text-slate-900">
              {employee.experience} / 100
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Monthly Salary</span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onAdjustSalary(employee.id, -250)}
                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded text-slate-700 font-mono-tabular font-semibold"
              >
                -$250
              </button>
              <span className="font-mono-tabular font-bold text-slate-900 min-w-[68px] text-center">
                ${employee.monthlySalary.toLocaleString()}
              </span>
              <button
                onClick={() => onAdjustSalary(employee.id, 250)}
                className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded font-mono-tabular font-semibold"
              >
                +$250
              </button>
            </div>
          </div>
        </div>

        {/* Skills */}
        <div className="pt-3 border-t border-slate-100">
          <h3 className="text-xs font-semibold text-slate-900 mb-2.5">Skill Specialisations</h3>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
            {(Object.keys(employee.skills) as Array<keyof typeof employee.skills>).map((sk) => (
              <div key={sk} className="flex justify-between items-center">
                <span className="capitalize text-slate-600">{sk}</span>
                <span className="font-mono-tabular font-semibold text-slate-900">
                  {employee.skills[sk]}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Task Assignment */}
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <label className="block text-xs font-semibold text-slate-900">
            Current Assignment
          </label>
          {currentTask ? (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs">
              <div className="font-semibold text-slate-900">{currentTask.title}</div>
              <div className="text-slate-500 mt-1 flex justify-between font-mono-tabular">
                <span>{gameState.departments[currentTask.department].name}</span>
                <span>{Math.round(currentTask.progress)}% done</span>
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-500">No active assignment</div>
          )}

          <select
            value=""
            onChange={(e) => {
              if (e.target.value) onAssignTask(e.target.value, employee.id);
            }}
            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="">Assign a task to {employee.name.split(' ')[0]}...</option>
            {openTasks.map((t) => (
              <option key={t.id} value={t.id}>
                [{t.department.toUpperCase()}] {t.title} ({Math.round(t.progress)}%)
              </option>
            ))}
          </select>
        </div>

        {/* Department Reassignment */}
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <label className="block text-xs font-semibold text-slate-900">
            Department Placement
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {unlockedDepts.map((deptId) => (
              <button
                key={deptId}
                onClick={() => onReassignDept(employee.id, deptId)}
                disabled={employee.department === deptId}
                className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  employee.department === deptId
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {gameState.departments[deptId].name.replace(' Department', '')}
              </button>
            ))}
          </div>
        </div>

        {/* Management Actions */}
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <h3 className="text-xs font-semibold text-slate-900 mb-2">Managerial Actions</h3>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onAppointManager(employee.id)}
              disabled={employee.isManager}
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-800 flex items-center gap-1.5"
            >
              <Shield className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span className="truncate">{employee.isManager ? 'Dept Manager' : 'Make Manager'}</span>
            </button>

            <button
              onClick={() => onTrain(employee.id)}
              disabled={employee.trainedToday}
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-800 flex items-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              <span className="truncate">Train ($450)</span>
            </button>

            <button
              onClick={() => onReward(employee.id)}
              disabled={employee.rewardedToday}
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-800 flex items-center gap-1.5"
            >
              <Award className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">Bonus ($400)</span>
            </button>

            <button
              onClick={() => onSendBreak(employee.id)}
              className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 flex items-center gap-1.5"
            >
              <Coffee className="w-3.5 h-3.5 text-purple-600 shrink-0" />
              <span className="truncate">Send on Break</span>
            </button>

            <button
              onClick={() => onRedistribute(employee.id)}
              className="col-span-2 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>Redistribute Workload to Teammate</span>
            </button>
          </div>
        </div>

        {/* Terminate */}
        <div className="pt-3 border-t border-slate-100">
          {!confirmFire ? (
            <button
              onClick={() => setConfirmFire(true)}
              className="w-full px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg flex items-center justify-center gap-1.5 transition-colors"
            >
              <UserMinus className="w-3.5 h-3.5" />
              <span>Terminate Employment</span>
            </button>
          ) : (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg space-y-2">
              <p className="text-xs text-rose-900 font-medium">
                Confirm termination? Costs{' '}
                <span className="font-mono-tabular font-bold">
                  ${Math.round(employee.monthlySalary * 0.25).toLocaleString()}
                </span>{' '}
                severance and reduces team morale.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    onTerminate(employee.id);
                    onClose();
                  }}
                  className="flex-1 px-3 py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-md"
                >
                  Confirm
                </button>
                <button
                  onClick={() => setConfirmFire(false)}
                  className="flex-1 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded-md"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
