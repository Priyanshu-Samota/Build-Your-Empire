import {
  BREAK_SPOTS,
  buildCorridorPath,
  CONFERENCE_SEATS,
  DESK_SLOTS,
  MEETING_SEATS,
  PANTRY_SPOTS,
  RECEPTION_SPOT,
  RESTROOM_SPOTS,
} from '../data/officeLayout';
import {
  FAYOL_PRINCIPLES,
  generateCandidate,
  generateTask,
  LEVEL_DEFINITIONS,
  nextId,
} from '../data/initialData';
import { buildSituationContext, SITUATION_CATALOG } from '../data/situations';
import {
  Candidate,
  DailyReport,
  DepartmentGoal,
  DepartmentId,
  Employee,
  EmployeeActivity,
  FayolPrincipleId,
  GameState,
  OfficeTask,
  Point,
  WorkplaceEvent,
} from '../types/game';
import { sound } from '../utils/sound';

export interface SimFeedback {
  toasts: Array<{
    title: string;
    message: string;
    kind: 'principle' | 'success' | 'warning' | 'info';
    principleNumber?: number;
  }>;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

export function getUnlockedDesks(state: GameState) {
  return DESK_SLOTS.filter((d) => {
    if (!d.department) return true;
    const dept = state.departments[d.department];
    if (!dept.unlocked) return false;
    return (d.requiredExtraDeskIndex ?? 0) <= dept.extraDesks;
  });
}

export function findFreeDesk(state: GameState, deptId: DepartmentId): string | null {
  const desks = getUnlockedDesks(state).filter((d) => d.department === deptId);
  const occupied = new Set(state.employees.map((e) => e.deskId).filter(Boolean));
  const free = desks.find((d) => !occupied.has(d.id) && !state.brokenDeskIds.includes(d.id));
  if (free) return free.id;
  const fallback = desks.find((d) => !occupied.has(d.id));
  return fallback ? fallback.id : null;
}

export function applyPrinciple(
  state: GameState,
  principleId: FayolPrincipleId,
  customImpact: string,
  feedback: SimFeedback,
  exampleLabel?: string,
  suppressToast = false,
  situationMeta?: { situationTitle: string; decisionLabel: string }
): GameState {
  const info = FAYOL_PRINCIPLES[principleId];
  const dailyPrinciplesApplied = state.dailyPrinciplesApplied.includes(principleId)
    ? state.dailyPrinciplesApplied
    : [...state.dailyPrinciplesApplied, principleId];
  const allPrinciplesApplied = state.allPrinciplesApplied.includes(principleId)
    ? state.allPrinciplesApplied
    : [...state.allPrinciplesApplied, principleId];

  const exampleText = exampleLabel ?? `Day ${state.day} · ${customImpact}`;
  const existingLog = state.principleLogs?.[principleId] ?? { count: 0, examples: [] };
  const nextExamples = existingLog.examples.includes(exampleText)
    ? existingLog.examples
    : [exampleText, ...existingLog.examples].slice(0, 8);

  const principleLogs = {
    ...state.principleLogs,
    [principleId]: {
      count: existingLog.count + 1,
      examples: nextExamples,
    },
  };

  const dailyPrincipleExamples = [
    ...(state.dailyPrincipleExamples ?? []),
    {
      principleId,
      situationTitle: situationMeta?.situationTitle ?? 'Office Management Action',
      decisionLabel: situationMeta?.decisionLabel ?? customImpact,
      example: exampleText,
    },
  ];

  if (!suppressToast) {
    feedback.toasts.push({
      title: `Principle #${info.number}: ${info.name}`,
      message: customImpact,
      kind: 'principle',
      principleNumber: info.number,
    });
  }
  sound.playPrinciple();

  return {
    ...state,
    dailyPrinciplesApplied,
    dailyPrincipleExamples,
    allPrinciplesApplied,
    principleLogs,
  };
}

export function sendEmployeeTo(
  emp: Employee,
  dest: Point,
  nextActivity: EmployeeActivity,
  durationMinutes: number,
  speech: string | null = null
): Employee {
  const waypoints = buildCorridorPath({ x: emp.x, y: emp.y }, dest);
  if (waypoints.length === 0) {
    return {
      ...emp,
      activity: nextActivity,
      activityTimer: durationMinutes,
      speechBubble: speech,
      speechTimer: speech ? 14 : 0,
    };
  }
  return {
    ...emp,
    waypoints,
    targetX: dest.x,
    targetY: dest.y,
    activity: 'walking',
    activityTimer: durationMinutes,
    // Store intended arrival activity via target coordinates + check on arrival
    speechBubble: speech,
    speechTimer: speech ? 14 : 0,
    // encode intended post-walk activity on a helper? Better: we determine by location on arrival or store cleanly.
    // Let's determine cleanly on arrival using zone checks in stepMotion!
  };
}

function inferActivityFromPosition(emp: Employee): EmployeeActivity {
  const desk = DESK_SLOTS.find((d) => d.id === emp.deskId);
  if (desk && Math.hypot(emp.x - desk.chairX, emp.y - desk.chairY) < 22) {
    return emp.currentAssignmentId ? 'working' : 'idle';
  }
  if (MEETING_SEATS.some((p) => Math.hypot(emp.x - p.x, emp.y - p.y) < 22)) return 'meeting';
  if (CONFERENCE_SEATS.some((p) => Math.hypot(emp.x - p.x, emp.y - p.y) < 22)) return 'meeting';
  if (PANTRY_SPOTS.some((p) => Math.hypot(emp.x - p.x, emp.y - p.y) < 24)) return 'pantry';
  if (BREAK_SPOTS.some((p) => Math.hypot(emp.x - p.x, emp.y - p.y) < 24)) return 'break';
  if (RESTROOM_SPOTS.some((p) => Math.hypot(emp.x - p.x, emp.y - p.y) < 24)) return 'restroom';
  return 'chatting';
}

/**
 * Smooth 60fps positional & animation step
 */
export function stepMotion(employees: Employee[], dtSeconds: number, speed: number): Employee[] {
  if (speed === 0) return employees;
  const walkSpeed = 125 * (speed === 1 ? 1 : speed === 2 ? 1.55 : 2.15);

  return employees.map((emp) => {
    if (emp.attendance === 'Absent') return emp;

    let { x, y, facing, waypoints, activity, animPhase } = emp;
    animPhase = (animPhase + dtSeconds * (activity === 'walking' ? 9 : 5.5) * Math.max(1, speed * 0.7)) % (Math.PI * 2);

    if (waypoints.length > 0) {
      const nextPt = waypoints[0];
      const dx = nextPt.x - x;
      const dy = nextPt.y - y;
      const dist = Math.hypot(dx, dy);
      const stepDist = walkSpeed * dtSeconds;

      if (dist <= stepDist + 1.5) {
        x = nextPt.x;
        y = nextPt.y;
        waypoints = waypoints.slice(1);
        if (waypoints.length === 0) {
          activity = inferActivityFromPosition({ ...emp, x, y });
          const desk = DESK_SLOTS.find((d) => d.id === emp.deskId);
          if (desk && (activity === 'working' || activity === 'idle')) {
            facing = desk.facing;
          }
        }
      } else {
        x += (dx / dist) * stepDist;
        y += (dy / dist) * stepDist;
        facing = Math.atan2(dy, dx);
        activity = 'walking';
      }
    }

    return {
      ...emp,
      x,
      y,
      facing,
      waypoints,
      activity,
      animPhase,
    };
  });
}

function computeDepartmentPerformance(state: GameState, deptId: DepartmentId): number {
  const staff = state.employees.filter((e) => e.department === deptId && e.attendance !== 'Absent');
  if (staff.length === 0) return state.departments[deptId].unlocked ? 40 : 0;
  const avgProd = staff.reduce((s, e) => s + e.productivity, 0) / staff.length;
  const avgHap = staff.reduce((s, e) => s + e.happiness, 0) / staff.length;
  const hasManager = Boolean(state.departments[deptId].managerId);
  const compBonus = (state.departments[deptId].computerLevel - 1) * 4;
  return Math.round(clamp(avgProd * 0.65 + avgHap * 0.25 + (hasManager ? 6 : 0) + compBonus, 10, 100));
}

function computeCompanyLevel(state: GameState): 1 | 2 | 3 | 4 | 5 {
  const unlockedDepts = Object.values(state.departments).filter((d) => d.unlocked).length;
  const avgProd =
    state.employees.length > 0
      ? state.employees.reduce((s, e) => s + e.productivity, 0) / state.employees.length
      : 0;

  let lvl: 1 | 2 | 3 | 4 | 5 = 1;
  ([2, 3, 4, 5] as const).forEach((candidateLvl) => {
    const req = LEVEL_DEFINITIONS[candidateLvl];
    if (
      state.balance >= req.minBalance &&
      state.reputation >= req.minRep &&
      state.employees.length >= req.minEmployees &&
      unlockedDepts >= req.minDepts &&
      avgProd >= req.minProductivity
    ) {
      lvl = candidateLvl;
    }
  });
  return lvl;
}

function maybeCreateDynamicEvent(state: GameState): WorkplaceEvent | null {
  if (state.activeEvent || state.appliedPrinciplePopup) return null;
  if (state.eventsTriggeredToday >= 3) return null;
  if (state.minuteOfDay - state.lastEventMinute < 70) return null;
  if (state.minuteOfDay > 1035) return null;

  const ctx = buildSituationContext(state);
  if (!ctx) return null;

  const recentSet = new Set((state.recentSituationIds ?? []).slice(-10));
  const lastSeenMap = state.situationLastSeenDay ?? {};
  const applied = new Set(state.allPrinciplesApplied ?? []);
  const appliedToday = new Set(state.dailyPrinciplesApplied ?? []);

  // Anti-repetition filter: respect per-situation cooldown & recent history
  let eligible = SITUATION_CATALOG.filter((tpl) => {
    if (recentSet.has(tpl.id)) return false;
    const lastDay = lastSeenMap[tpl.id];
    if (lastDay !== undefined && state.day - lastDay < tpl.cooldownDays) return false;
    return true;
  });

  if (eligible.length === 0) {
    const immediateRecent = new Set((state.recentSituationIds ?? []).slice(-3));
    eligible = SITUATION_CATALOG.filter((tpl) => !immediateRecent.has(tpl.id));
  }
  if (eligible.length === 0) {
    eligible = SITUATION_CATALOG;
  }

  const candidates = eligible.map((tpl) => {
    const built = tpl.build(ctx);
    built.triggeredAtMinute = state.minuteOfDay;

    let weight = Math.max(0.05, tpl.getWeight(ctx));

    // Avoid consecutive Critical situations on the same day or very start of Day 1
    if (built.difficulty === 'Critical') {
      if (state.lastCriticalEventDay === state.day) {
        weight *= 0.08;
      } else if (state.day === 1 && state.eventsTriggeredToday === 0) {
        weight *= 0.25;
      }
    }

    // Balance Positive / Neutral / Negative situations dynamically
    if (built.sentiment === 'Positive' && ctx.avgHappiness >= 65) {
      weight *= 1.35;
    } else if (built.sentiment === 'Positive' && state.eventsTriggeredToday >= 1) {
      weight *= 1.25;
    }

    // Prioritise unapplied Fayol principles so all 14 emerge naturally across play
    if (!applied.has(built.primaryPrincipleId)) {
      weight *= 2.4;
    } else if (!appliedToday.has(built.primaryPrincipleId)) {
      weight *= 1.35;
    }

    return { event: built, weight };
  });

  const totalWeight = candidates.reduce((sum, item) => sum + item.weight, 0);
  if (totalWeight <= 0) return candidates[0]?.event ?? null;

  let roll = Math.random() * totalWeight;
  for (const item of candidates) {
    roll -= item.weight;
    if (roll <= 0) {
      return item.event;
    }
  }
  return candidates[candidates.length - 1].event;
}

/**
 * Advances simulation by 1 virtual minute (9:00 AM = 540 .. 6:00 PM = 1080)
 */
export function stepMinute(state: GameState, feedback: SimFeedback): GameState {
  if (!state.started || state.showDailyReport || state.speed === 0) return state;

  let nextState = { ...state, minuteOfDay: state.minuteOfDay + 1 };
  let tasks = nextState.tasks.map((t) => ({ ...t }));
  let employees = nextState.employees.map((e) => ({ ...e }));

  const unlockedDepts = (Object.keys(nextState.departments) as DepartmentId[]).filter(
    (d) => nextState.departments[d].unlocked
  );

  // Mentor presence bonus per department
  const mentorDepts = new Set(
    employees
      .filter((e) => e.personality === 'Veteran Mentor' && e.attendance !== 'Absent')
      .map((e) => e.department)
  );

  // 1. Update tasks deadline & auto-assign if manager present
  tasks = tasks.map((task) => {
    if (task.status === 'completed') return task;
    const deadlineMinutesLeft = Math.max(0, task.deadlineMinutesLeft - 1);
    const status = deadlineMinutesLeft === 0 ? 'overdue' : task.status;
    return { ...task, deadlineMinutesLeft, status };
  });

  // Auto-delegation: if centralisation is not strictly centralized and dept has a manager (or employee is free)
  const allowAutoPick = nextState.policies.centralization !== 'centralized';

  employees = employees.map((emp) => {
    if (emp.attendance === 'Absent') return emp;

    let updated = { ...emp };
    if (updated.speechTimer > 0) {
      updated.speechTimer -= 1;
      if (updated.speechTimer === 0) updated.speechBubble = null;
    }

    // Ensure assigned task still exists and is active
    let currentTask = tasks.find((t) => t.id === updated.currentAssignmentId);
    if (currentTask && currentTask.status === 'completed') {
      updated.currentAssignmentId = null;
      currentTask = undefined;
    }

    // Auto-pick a pending task in same department if idle and allowed
    if (!currentTask && allowAutoPick) {
      const pending = tasks.find(
        (t) =>
          (t.status === 'pending' || t.status === 'overdue') &&
          !t.assignedEmployeeId &&
          t.department === updated.department
      );
      if (pending) {
        pending.assignedEmployeeId = updated.id;
        if (pending.status === 'pending') pending.status = 'in_progress';
        updated.currentAssignmentId = pending.id;
        currentTask = pending;
      }
    }

    // Workload calculation
    const assignedCount = tasks.filter(
      (t) => t.assignedEmployeeId === updated.id && t.status !== 'completed'
    ).length;
    const targetWorkload = clamp(
      assignedCount * 38 + (currentTask ? currentTask.difficulty * 12 : 0),
      10,
      100
    );
    updated.workload = updated.workload + (targetWorkload - updated.workload) * 0.15;

    // Stress & happiness evolution
    const stressRate =
      updated.workload > 72
        ? updated.personality === 'Pressure Sensitive'
          ? 0.45
          : 0.25
        : -0.08;
    const breakRelief =
      updated.activity === 'break'
        ? -0.55 * nextState.upgrades.breakRoomLevel
        : updated.activity === 'pantry'
        ? -0.45 * nextState.upgrades.pantryLevel
        : updated.activity === 'restroom'
        ? -0.2
        : 0;

    updated.stress = clamp(updated.stress + stressRate + breakRelief, 4, 100);

    const hapDelta =
      (updated.stress > 70 ? -0.18 : 0.04) +
      (updated.activity === 'break' || updated.activity === 'pantry' ? 0.18 : 0) +
      (updated.activity === 'chatting' ? 0.12 : 0) +
      (nextState.departments[updated.department].unlocked && mentorDepts.has(updated.department)
        ? 0.03
        : 0);
    updated.happiness = clamp(updated.happiness + hapDelta, 10, 100);

    // Productivity dynamic
    const skillMatch = updated.skills[updated.department];
    const stressPenalty = updated.stress > 65 ? (updated.stress - 65) * 0.45 : 0;
    const targetProd = clamp(
      skillMatch * 0.65 +
        updated.happiness * 0.28 +
        (updated.personality === 'High Performer' ? 10 : 0) -
        stressPenalty,
      20,
      100
    );
    updated.productivity = updated.productivity + (targetProd - updated.productivity) * 0.12;

    // Activity state machine (only switch when not walking)
    if (updated.activity !== 'walking') {
      updated.activityTimer -= 1;

      // Working progress on task
      if (updated.activity === 'working' && currentTask) {
        const deskBroken = updated.deskId && nextState.brokenDeskIds.includes(updated.deskId);
        if (!deskBroken) {
          const deptState = nextState.departments[updated.department];
          const mgrBonus = deptState.managerId ? 1.12 : 0.94;
          const compBonus = 1 + (deptState.computerLevel - 1) * 0.15;
          const matchBonus = currentTask.department === updated.department ? 1.15 : 0.72;
          const mentorBoost = mentorDepts.has(updated.department) ? 1.07 : 1;
          const rate =
            (0.65 + (updated.productivity / 100) * 1.15) *
            mgrBonus *
            compBonus *
            matchBonus *
            mentorBoost /
            (0.8 + currentTask.difficulty * 0.35);

          currentTask.progress = Math.min(100, currentTask.progress + rate);

          if (currentTask.progress >= 100) {
            currentTask.status = 'completed';
            nextState.balance += currentTask.reward;
            nextState.dailyRevenue += currentTask.reward;
            nextState.dailyTasksCompleted += 1;
            nextState.reputation = clamp(
              nextState.reputation + currentTask.reputationGain,
              0,
              100
            );
            updated.currentAssignmentId = null;
            updated.experience = Math.min(100, updated.experience + 2);
            updated.speechBubble = '✅ Done!';
            updated.speechTimer = 14;
            sound.playCash();

            feedback.toasts.push({
              title: 'Task Completed',
              message: `${updated.name} finished "${currentTask.title}" (+$${currentTask.reward.toLocaleString()})`,
              kind: 'success',
            });
          }
        } else {
          updated.speechBubble = '⚠️ Desk down';
          updated.speechTimer = 10;
        }
      }

      // Transition to next daily routine activity when timer expires
      if (updated.activityTimer <= 0) {
        const roll = Math.random();
        const desk = DESK_SLOTS.find((d) => d.id === updated.deskId);

        if (updated.stress > 68 || (updated.activity === 'working' && roll < 0.24)) {
          // Take break, pantry, restroom, meeting, or chat
          const choice = Math.random();
          if (choice < 0.32) {
            const spot = PANTRY_SPOTS[Math.floor(Math.random() * PANTRY_SPOTS.length)];
            updated = sendEmployeeTo(updated, spot, 'pantry', 14 + Math.floor(Math.random() * 10), '☕ Coffee');
          } else if (choice < 0.62) {
            const spot = BREAK_SPOTS[Math.floor(Math.random() * BREAK_SPOTS.length)];
            updated = sendEmployeeTo(updated, spot, 'break', 16 + Math.floor(Math.random() * 12), '🛋️ Break');
          } else if (choice < 0.76) {
            const spot = RESTROOM_SPOTS[Math.floor(Math.random() * RESTROOM_SPOTS.length)];
            updated = sendEmployeeTo(updated, spot, 'restroom', 8 + Math.floor(Math.random() * 6), null);
          } else if (choice < 0.9) {
            const seats = nextState.upgrades.conferenceUnlocked && Math.random() < 0.45 ? CONFERENCE_SEATS : MEETING_SEATS;
            const spot = seats[Math.floor(Math.random() * seats.length)];
            updated = sendEmployeeTo(updated, spot, 'meeting', 18 + Math.floor(Math.random() * 14), '📊 Sync');
          } else {
            // Walk to Reception or colleague
            const target = Math.random() < 0.3 ? RECEPTION_SPOT : BREAK_SPOTS[0];
            updated = sendEmployeeTo(updated, target, 'chatting', 10 + Math.floor(Math.random() * 8), '💬 Chat');
          }
        } else if (desk) {
          // Return to workstation
          const atDesk = Math.hypot(updated.x - desk.chairX, updated.y - desk.chairY) < 22;
          if (!atDesk) {
            updated = sendEmployeeTo(
              updated,
              { x: desk.chairX, y: desk.chairY },
              currentTask ? 'working' : 'idle',
              32 + Math.floor(Math.random() * 24),
              updated.personality === 'Creative Thinker' && Math.random() < 0.25 ? '💡 Idea!' : null
            );
          } else {
            updated.activity = currentTask ? 'working' : 'idle';
            updated.activityTimer = 28 + Math.floor(Math.random() * 20);
            if (updated.stress > 75) {
              updated.speechBubble = '😰 Overloaded';
              updated.speechTimer = 10;
            }
          }
        }
      }
    }

    return updated;
  });

  // Maintain healthy pipeline of pending tasks
  const openTasks = tasks.filter((t) => t.status !== 'completed');
  if (openTasks.length < Math.max(4, employees.length) && Math.random() < 0.08) {
    const dept = unlockedDepts[Math.floor(Math.random() * unlockedDepts.length)];
    tasks.push(generateTask(dept, nextState.day));
  }

  // Update department scores
  const departments = { ...nextState.departments };
  (Object.keys(departments) as DepartmentId[]).forEach((dId) => {
    departments[dId] = {
      ...departments[dId],
      performance: computeDepartmentPerformance({ ...nextState, employees }, dId),
    };
  });

  nextState = {
    ...nextState,
    employees,
    tasks,
    departments,
  };

  // Trigger dynamic workplace event occasionally
  if (Math.random() < 0.045) {
    const evt = maybeCreateDynamicEvent(nextState);
    if (evt) {
      sound.playAlert();
      if (
        evt.category === 'Leadership & Teamwork' ||
        evt.situationId.includes('unfair') ||
        evt.situationId.includes('harassment')
      ) {
        nextState.dailyConflictsOccurred += 1;
      }
      if (
        (evt.situationId === 'equipment_breakdown_desk' ||
          evt.situationId === 'office_maintenance_expense') &&
        evt.deskId &&
        !nextState.brokenDeskIds.includes(evt.deskId)
      ) {
        nextState.brokenDeskIds = [...nextState.brokenDeskIds, evt.deskId];
      }
      nextState.activeEvent = evt;
      nextState.lastEventMinute = nextState.minuteOfDay;
      nextState.eventsTriggeredToday += 1;
      nextState.recentSituationIds = [
        ...(nextState.recentSituationIds ?? []),
        evt.situationId,
      ].slice(-12);
      nextState.situationLastSeenDay = {
        ...(nextState.situationLastSeenDay ?? {}),
        [evt.situationId]: nextState.day,
      };
      if (evt.difficulty === 'Critical') {
        nextState.lastCriticalEventDay = nextState.day;
      }
    }
  }

  // Check company level progression
  const newLevel = computeCompanyLevel(nextState);
  if (newLevel > nextState.companyLevel) {
    nextState.companyLevel = newLevel;
    sound.playLevelUp();
    feedback.toasts.push({
      title: `Company Level ${newLevel} Unlocked!`,
      message:
        newLevel === 5
          ? `Business Empire reached! Your Fayol Principles Mastery Report is ready.`
          : `You are now a ${LEVEL_DEFINITIONS[newLevel].title}.`,
      kind: 'success',
    });
    if (newLevel === 5 && !nextState.activeEvent && !nextState.appliedPrinciplePopup) {
      nextState.showMasteryReport = true;
      nextState.speed = 0;
    }
  }

  // End of working day at 6:00 PM (1080)
  if (nextState.minuteOfDay >= 1080) {
    nextState = finalizeWorkday(nextState, feedback);
  }

  return nextState;
}

export function finalizeWorkday(state: GameState, feedback: SimFeedback): GameState {
  // Calculate daily payroll (monthly / 22 workdays) + office overhead
  const dailyPayroll = Math.round(
    state.employees.reduce((sum, e) => sum + e.monthlySalary / 22, 0)
  );
  const unlockedDepts = Object.values(state.departments).filter((d) => d.unlocked).length;
  const financeDiscount = state.departments.finance.unlocked ? 0.85 : 1;
  const dailyOverhead = Math.round((220 + unlockedDepts * 110) * financeDiscount);
  const totalDayExpenses = state.dailyExpenses + dailyPayroll + dailyOverhead;
  const newBalance = state.balance - dailyPayroll - dailyOverhead;

  const presentCount = state.employees.filter((e) => e.attendance === 'Present').length;
  const lateCount = state.employees.filter((e) => e.attendance === 'Late').length;
  const absentCount = state.employees.filter((e) => e.attendance === 'Absent').length;

  const avgProd =
    state.employees.length > 0
      ? Math.round(state.employees.reduce((s, e) => s + e.productivity, 0) / state.employees.length)
      : 0;
  const avgHap =
    state.employees.length > 0
      ? Math.round(state.employees.reduce((s, e) => s + e.happiness, 0) / state.employees.length)
      : 0;
  const avgStress =
    state.employees.length > 0
      ? Math.round(state.employees.reduce((s, e) => s + e.stress, 0) / state.employees.length)
      : 0;

  const pendingTasks = state.tasks.filter((t) => t.status === 'pending' || t.status === 'in_progress').length;
  const overdueTasks = state.tasks.filter((t) => t.status === 'overdue').length;

  const achievements: string[] = [];
  const improvements: string[] = [];

  if (state.dailyTasksCompleted >= 3) {
    achievements.push(`Strong execution: ${state.dailyTasksCompleted} assignments completed today.`);
  }
  if (state.dailyRevenue >= totalDayExpenses) {
    achievements.push(`Profitable day with +$${(state.dailyRevenue - totalDayExpenses).toLocaleString()} net gain.`);
  }
  if (avgHap >= 72) {
    achievements.push(`High team morale (${avgHap}% average happiness).`);
  }
  if (state.dailyPrinciplesApplied.length >= 2) {
    achievements.push(`Applied ${state.dailyPrinciplesApplied.length} Henri Fayol principles in action.`);
  }
  if (achievements.length === 0) {
    achievements.push('Kept daily office operations running through closing hour.');
  }

  if (overdueTasks > 0) {
    improvements.push(`${overdueTasks} overdue assignment(s) need priority or delegation tomorrow.`);
  }
  if (avgStress > 55) {
    improvements.push(`Average employee stress is elevated (${avgStress}%). Consider breaks or hiring help.`);
  }
  if (state.dailyRevenue < totalDayExpenses) {
    improvements.push('Expenses exceeded revenue today—focus on completing higher-value tasks.');
  }
  if (state.brokenDeskIds.length > 0) {
    improvements.push(`${state.brokenDeskIds.length} workstation(s) still require repair.`);
  }
  if (improvements.length === 0) {
    improvements.push('Consider expanding departments or upgrading computers to scale output.');
  }

  const unappliedPrinciples = (Object.keys(FAYOL_PRINCIPLES) as FayolPrincipleId[]).filter(
    (pid) => !state.allPrinciplesApplied.includes(pid)
  );

  const report: DailyReport = {
    day: state.day,
    tasksCompleted: state.dailyTasksCompleted,
    tasksPending: pendingTasks,
    tasksOverdue: overdueTasks,
    revenueEarned: state.dailyRevenue,
    totalExpenses: totalDayExpenses,
    netProfit: state.dailyRevenue - totalDayExpenses,
    avgProductivity: avgProd,
    avgHappiness: avgHap,
    avgStress: avgStress,
    attendancePresent: presentCount,
    attendanceLate: lateCount,
    attendanceAbsent: absentCount,
    conflictsResolved: state.dailyConflictsResolved,
    conflictsOccurred: state.dailyConflictsOccurred,
    departmentScores: {
      hr: state.departments.hr.performance,
      operations: state.departments.operations.performance,
      finance: state.departments.finance.performance,
      marketing: state.departments.marketing.performance,
    },
    principlesAppliedToday: state.dailyPrinciplesApplied,
    principleExamplesToday: state.dailyPrincipleExamples ?? [],
    unappliedPrinciples,
    achievements,
    improvements,
  };

  sound.playEndOfDay();
  feedback.toasts.push({
    title: '6:00 PM — End of Workday',
    message: `Day ${state.day} report generated.`,
    kind: 'info',
  });

  return {
    ...state,
    minuteOfDay: 1080,
    speed: 0,
    balance: newBalance,
    dailyExpenses: totalDayExpenses,
    lastReport: report,
    reportHistory: [...state.reportHistory.slice(-14), report],
    showDailyReport: true,
    activeEvent: null,
    appliedPrinciplePopup: null,
    resumeSpeedAfterPopup: null,
  };
}

export function startNextDay(state: GameState): GameState {
  const unlockedDepts = (Object.keys(state.departments) as DepartmentId[]).filter(
    (d) => state.departments[d].unlocked
  );

  // Reset daily employee states & seat at desks
  const employees = state.employees.map((emp) => {
    const desk = DESK_SLOTS.find((d) => d.id === emp.deskId);
    const attRoll = Math.random();
    const attendance: Employee['attendance'] =
      attRoll < (state.policies.strictDiscipline ? 0.03 : 0.06) && state.employees.length > 4
        ? 'Late'
        : 'Present';

    return {
      ...emp,
      attendance,
      stress: clamp(emp.stress - 16, 8, 100),
      trainedToday: false,
      rewardedToday: false,
      x: desk ? desk.chairX : RECEPTION_SPOT.x,
      y: desk ? desk.chairY : RECEPTION_SPOT.y,
      targetX: desk ? desk.chairX : RECEPTION_SPOT.x,
      targetY: desk ? desk.chairY : RECEPTION_SPOT.y,
      waypoints: [],
      activity: emp.currentAssignmentId ? ('working' as const) : ('idle' as const),
      activityTimer: 35,
      facing: desk ? desk.facing : 0,
      speechBubble: attendance === 'Late' ? '⏰ Late' : null,
      speechTimer: attendance === 'Late' ? 14 : 0,
    };
  });

  // Prune completed tasks and add fresh tasks for the new day
  const keptTasks = state.tasks.filter((t) => t.status !== 'completed');
  const newTasks: OfficeTask[] = [];
  for (let i = 0; i < Math.max(3, unlockedDepts.length + 1); i++) {
    const dept = unlockedDepts[i % unlockedDepts.length];
    newTasks.push(generateTask(dept, state.day + 1));
  }

  // Refresh candidates
  const candidates = Array.from({ length: 4 }, () => generateCandidate(unlockedDepts));

  return {
    ...state,
    day: state.day + 1,
    minuteOfDay: 540,
    speed: 1,
    dailyRevenue: 0,
    dailyExpenses: 0,
    dailyTasksCompleted: 0,
    dailyConflictsOccurred: 0,
    dailyConflictsResolved: 0,
    dailyPrinciplesApplied: [],
    dailyPrincipleExamples: [],
    employees,
    candidates,
    tasks: [...keptTasks, ...newTasks],
    showDailyReport: false,
    lastEventMinute: 540,
    eventsTriggeredToday: 0,
  };
}

// ==========================================
// PLAYER MANAGEMENT ACTIONS
// ==========================================

export function hireCandidateAction(
  state: GameState,
  candidateId: string,
  deptId: DepartmentId,
  feedback: SimFeedback
): GameState {
  const cand = state.candidates.find((c) => c.id === candidateId);
  if (!cand) return state;

  if (state.balance < cand.hiringFee) {
    feedback.toasts.push({
      title: 'Insufficient Funds',
      message: `Need $${cand.hiringFee.toLocaleString()} hiring fee to onboard ${cand.name}.`,
      kind: 'warning',
    });
    return state;
  }

  const freeDeskId = findFreeDesk(state, deptId);
  if (!freeDeskId) {
    feedback.toasts.push({
      title: 'No Free Desk',
      message: `${state.departments[deptId].name} has no open desk. Purchase an extra desk first.`,
      kind: 'warning',
    });
    return state;
  }

  const desk = DESK_SLOTS.find((d) => d.id === freeDeskId)!;
  const deptManagerId = state.departments[deptId].managerId;

  const newEmp: Employee = {
    id: nextId('emp'),
    name: cand.name,
    age: cand.age,
    title: cand.title,
    department: deptId,
    isManager: false,
    supervisorId: deptManagerId ?? 'owner',
    monthlySalary: cand.askingSalary,
    skills: cand.skills,
    experience: cand.experience,
    productivity: 70,
    happiness: 82,
    stress: 15,
    workload: 15,
    attendance: 'Present',
    personality: cand.personality,
    currentAssignmentId: null,
    deskId: freeDeskId,
    appearance: cand.appearance,
    x: RECEPTION_SPOT.x,
    y: RECEPTION_SPOT.y,
    targetX: desk.chairX,
    targetY: desk.chairY,
    waypoints: buildCorridorPath(RECEPTION_SPOT, { x: desk.chairX, y: desk.chairY }),
    activity: 'walking',
    activityTimer: 35,
    facing: desk.facing,
    animPhase: 0,
    speechBubble: '👋 Hello!',
    speechTimer: 18,
    trainedToday: false,
    rewardedToday: false,
  };

  const unlockedDepts = (Object.keys(state.departments) as DepartmentId[]).filter(
    (d) => state.departments[d].unlocked
  );

  let next: GameState = {
    ...state,
    balance: state.balance - cand.hiringFee,
    dailyExpenses: state.dailyExpenses + cand.hiringFee,
    employees: [...state.employees, newEmp],
    candidates: [
      ...state.candidates.filter((c) => c.id !== candidateId),
      generateCandidate(unlockedDepts),
    ],
  };

  if (cand.preferredDepartment === deptId) {
    next = applyPrinciple(
      next,
      'division_of_work',
      `${cand.name} placed in ${next.departments[deptId].name} matching their specialisation.`,
      feedback
    );
  } else {
    feedback.toasts.push({
      title: 'New Hire Onboarded',
      message: `${cand.name} joined ${next.departments[deptId].name}.`,
      kind: 'success',
    });
  }

  return next;
}

export function terminateEmployeeAction(
  state: GameState,
  employeeId: string,
  feedback: SimFeedback
): GameState {
  const target = state.employees.find((e) => e.id === employeeId);
  if (!target) return state;

  if (state.employees.length <= 2) {
    feedback.toasts.push({
      title: 'Cannot Downsize Further',
      message: 'Keep at least 2 active staff to operate the office.',
      kind: 'warning',
    });
    return state;
  }

  const severance = Math.round(target.monthlySalary * 0.25);
  const employees = state.employees
    .filter((e) => e.id !== employeeId)
    .map((e) => ({
      ...e,
      happiness: clamp(e.happiness - 6, 10, 100),
      supervisorId: e.supervisorId === employeeId ? 'owner' : e.supervisorId,
    }));

  const departments = { ...state.departments };
  if (departments[target.department].managerId === employeeId) {
    departments[target.department] = {
      ...departments[target.department],
      managerId: null,
    };
  }

  const tasks = state.tasks.map((t) =>
    t.assignedEmployeeId === employeeId && t.status !== 'completed'
      ? { ...t, assignedEmployeeId: null, status: 'pending' as const }
      : t
  );

  feedback.toasts.push({
    title: 'Employment Ended',
    message: `${target.name} departed ($${severance.toLocaleString()} severance). Team morale dipped slightly.`,
    kind: 'warning',
  });
  sound.playAlert();

  return {
    ...state,
    balance: state.balance - severance,
    dailyExpenses: state.dailyExpenses + severance,
    employees,
    departments,
    tasks,
  };
}

export function adjustSalaryAction(
  state: GameState,
  employeeId: string,
  delta: number,
  feedback: SimFeedback
): GameState {
  const target = state.employees.find((e) => e.id === employeeId);
  if (!target) return state;

  const newSalary = clamp(target.monthlySalary + delta, 1800, 14000);
  const actualDelta = newSalary - target.monthlySalary;
  if (actualDelta === 0) return state;

  const hapShift = actualDelta > 0 ? Math.min(18, Math.round(actualDelta / 45)) : -14;
  const prodShift = actualDelta > 0 ? 5 : -8;

  const employees = state.employees.map((e) =>
    e.id === employeeId
      ? {
          ...e,
          monthlySalary: newSalary,
          happiness: clamp(e.happiness + hapShift, 10, 100),
          productivity: clamp(e.productivity + prodShift, 15, 100),
          speechBubble: actualDelta > 0 ? '🎉 Raise!' : '😕 Pay cut',
          speechTimer: 16,
        }
      : e
  );

  let next = { ...state, employees };
  if (actualDelta > 0) {
    next = applyPrinciple(
      next,
      'remuneration',
      `Fair pay increase for ${target.name} boosted morale and retention.`,
      feedback
    );
  } else {
    feedback.toasts.push({
      title: 'Salary Adjusted',
      message: `${target.name}'s salary reduced to $${newSalary.toLocaleString()}/mo.`,
      kind: 'warning',
    });
  }
  return next;
}

export function assignTaskAction(
  state: GameState,
  taskId: string,
  employeeId: string,
  feedback: SimFeedback
): GameState {
  const task = state.tasks.find((t) => t.id === taskId);
  const emp = state.employees.find((e) => e.id === employeeId);
  if (!task || !emp) return state;

  const tasks = state.tasks.map((t) => {
    if (t.id === taskId) {
      return {
        ...t,
        assignedEmployeeId: employeeId,
        status: t.status === 'pending' ? ('in_progress' as const) : t.status,
      };
    }
    return t;
  });

  const desk = DESK_SLOTS.find((d) => d.id === emp.deskId);
  const employees = state.employees.map((e) => {
    if (e.id !== employeeId) return e;
    const moved =
      desk && e.activity !== 'working'
        ? sendEmployeeTo(e, { x: desk.chairX, y: desk.chairY }, 'working', 40, '📋 On it!')
        : { ...e, speechBubble: '📋 On it!', speechTimer: 12 };
    return {
      ...moved,
      currentAssignmentId: taskId,
    };
  });

  sound.playAssign();
  let next: GameState = { ...state, tasks, employees };

  if (task.department === emp.department) {
    next = applyPrinciple(
      next,
      'division_of_work',
      `${emp.name} assigned a matching ${next.departments[task.department].name} task for faster execution.`,
      feedback
    );
  } else {
    feedback.toasts.push({
      title: 'Task Assigned',
      message: `Assigned "${task.title}" to ${emp.name} (cross-department).`,
      kind: 'info',
    });
  }
  return next;
}

export function reassignDepartmentAction(
  state: GameState,
  employeeId: string,
  newDept: DepartmentId,
  feedback: SimFeedback
): GameState {
  const emp = state.employees.find((e) => e.id === employeeId);
  if (!emp || emp.department === newDept) return state;
  if (!state.departments[newDept].unlocked) return state;

  const freeDeskId = findFreeDesk(state, newDept);
  if (!freeDeskId) {
    feedback.toasts.push({
      title: 'Department Full',
      message: `${state.departments[newDept].name} needs an open desk before transferring ${emp.name}.`,
      kind: 'warning',
    });
    return state;
  }

  const desk = DESK_SLOTS.find((d) => d.id === freeDeskId)!;
  const departments = { ...state.departments };
  if (departments[emp.department].managerId === emp.id) {
    departments[emp.department] = { ...departments[emp.department], managerId: null };
  }

  const employees = state.employees.map((e) => {
    if (e.id !== employeeId) return e;
    const moved = sendEmployeeTo(e, { x: desk.chairX, y: desk.chairY }, 'idle', 35, '📦 Moving');
    return {
      ...moved,
      department: newDept,
      isManager: false,
      deskId: freeDeskId,
      supervisorId: departments[newDept].managerId ?? 'owner',
    };
  });

  let next = { ...state, employees, departments };
  if (emp.skills[newDept] >= 65) {
    next = applyPrinciple(
      next,
      'division_of_work',
      `Transferred ${emp.name} into ${departments[newDept].name} to leverage their top skill.`,
      feedback
    );
  } else {
    next = applyPrinciple(
      next,
      'order',
      `Reorganised ${emp.name} to an open workstation in ${departments[newDept].name}.`,
      feedback
    );
  }
  return next;
}

export function appointManagerAction(
  state: GameState,
  employeeId: string,
  feedback: SimFeedback
): GameState {
  const emp = state.employees.find((e) => e.id === employeeId);
  if (!emp) return state;

  const deptId = emp.department;
  const departments = {
    ...state.departments,
    [deptId]: {
      ...state.departments[deptId],
      managerId: employeeId,
    },
  };

  const employees = state.employees.map((e) => {
    if (e.department !== deptId) return e;
    if (e.id === employeeId) {
      return {
        ...e,
        isManager: true,
        supervisorId: 'owner',
        title: e.title.includes('Manager') ? e.title : `${departments[deptId].name.replace(' Department', '')} Manager`,
        monthlySalary: e.isManager ? e.monthlySalary : e.monthlySalary + 450,
        happiness: clamp(e.happiness + 14, 10, 100),
        skills: { ...e.skills, leadership: Math.min(100, e.skills.leadership + 10) },
        speechBubble: '⭐ Promoted!',
        speechTimer: 18,
      };
    }
    return {
      ...e,
      isManager: false,
      supervisorId: employeeId,
    };
  });

  let next = { ...state, departments, employees };
  next = applyPrinciple(
    next,
    'authority_responsibility',
    `${emp.name} appointed as ${departments[deptId].name} Manager with clear team accountability.`,
    feedback
  );
  return next;
}

export function trainEmployeeAction(
  state: GameState,
  employeeId: string,
  feedback: SimFeedback
): GameState {
  const emp = state.employees.find((e) => e.id === employeeId);
  if (!emp) return state;
  if (emp.trainedToday) {
    feedback.toasts.push({
      title: 'Already Trained Today',
      message: `${emp.name} has already completed a training workshop today.`,
      kind: 'info',
    });
    return state;
  }

  const cost = 450;
  if (state.balance < cost) {
    feedback.toasts.push({
      title: 'Insufficient Funds',
      message: 'Training workshop costs $450.',
      kind: 'warning',
    });
    return state;
  }

  const employees = state.employees.map((e) => {
    if (e.id !== employeeId) return e;
    const deptKey = e.department;
    return {
      ...e,
      skills: {
        ...e.skills,
        [deptKey]: Math.min(100, e.skills[deptKey] + 7),
        leadership: Math.min(100, e.skills.leadership + 4),
      },
      experience: Math.min(100, e.experience + 6),
      productivity: clamp(e.productivity + 8, 15, 100),
      happiness: clamp(e.happiness + 6, 10, 100),
      trainedToday: true,
      speechBubble: '📚 Upskilled!',
      speechTimer: 16,
    };
  });

  let next: GameState = {
    ...state,
    balance: state.balance - cost,
    dailyExpenses: state.dailyExpenses + cost,
    employees,
  };
  next = applyPrinciple(
    next,
    'stability_tenure',
    `Investing in ${emp.name}'s skills boosts long-term capability and retention.`,
    feedback
  );
  return next;
}

export function rewardEmployeeAction(
  state: GameState,
  employeeId: string,
  feedback: SimFeedback
): GameState {
  const emp = state.employees.find((e) => e.id === employeeId);
  if (!emp) return state;
  if (emp.rewardedToday) {
    feedback.toasts.push({
      title: 'Already Rewarded',
      message: `${emp.name} already received a spot bonus today.`,
      kind: 'info',
    });
    return state;
  }

  const bonus = 400;
  if (state.balance < bonus) {
    feedback.toasts.push({
      title: 'Insufficient Funds',
      message: 'Spot bonus requires $400.',
      kind: 'warning',
    });
    return state;
  }

  const employees = state.employees.map((e) =>
    e.id === employeeId
      ? {
          ...e,
          happiness: clamp(e.happiness + 14, 10, 100),
          stress: clamp(e.stress - 10, 4, 100),
          productivity: clamp(e.productivity + 6, 15, 100),
          rewardedToday: true,
          speechBubble: '🏆 Thank you!',
          speechTimer: 16,
        }
      : e
  );

  let next: GameState = {
    ...state,
    balance: state.balance - bonus,
    dailyExpenses: state.dailyExpenses + bonus,
    employees,
  };
  next = applyPrinciple(
    next,
    'remuneration',
    `Spot bonus for ${emp.name} reinforces fair recognition for strong output.`,
    feedback
  );
  return next;
}

export function sendOnBreakAction(
  state: GameState,
  employeeId: string,
  feedback: SimFeedback
): GameState {
  const emp = state.employees.find((e) => e.id === employeeId);
  if (!emp) return state;

  const spot = BREAK_SPOTS[Math.floor(Math.random() * BREAK_SPOTS.length)];
  const employees = state.employees.map((e) =>
    e.id === employeeId
      ? {
          ...sendEmployeeTo(e, spot, 'break', 22, '☕ Recharge'),
          stress: clamp(e.stress - 14, 4, 100),
          happiness: clamp(e.happiness + 8, 10, 100),
        }
      : e
  );

  sound.playAssign();
  feedback.toasts.push({
    title: 'Break Approved',
    message: `${emp.name} stepped into the Break Room to recharge (-14% stress).`,
    kind: 'info',
  });
  return { ...state, employees };
}

export function redistributeWorkloadAction(
  state: GameState,
  employeeId: string,
  feedback: SimFeedback
): GameState {
  const emp = state.employees.find((e) => e.id === employeeId);
  if (!emp) return state;

  const teammates = state.employees.filter(
    (e) => e.id !== employeeId && e.department === emp.department && e.attendance !== 'Absent'
  );
  const recipient =
    teammates.sort((a, b) => a.workload - b.workload)[0] ??
    state.employees.filter((e) => e.id !== employeeId).sort((a, b) => a.workload - b.workload)[0];

  if (!recipient) return state;

  // Move one active task if possible
  let movedTaskTitle: string | null = null;
  const tasks = state.tasks.map((t) => {
    if (!movedTaskTitle && t.assignedEmployeeId === employeeId && t.status !== 'completed') {
      movedTaskTitle = t.title;
      return { ...t, assignedEmployeeId: recipient.id };
    }
    return t;
  });

  const employees = state.employees.map((e) => {
    if (e.id === employeeId) {
      return {
        ...e,
        workload: clamp(e.workload - 25, 10, 100),
        stress: clamp(e.stress - 15, 4, 100),
        currentAssignmentId: movedTaskTitle && e.currentAssignmentId ? null : e.currentAssignmentId,
      };
    }
    if (e.id === recipient.id) {
      return {
        ...e,
        workload: clamp(e.workload + 15, 10, 100),
        speechBubble: '🤝 Got it',
        speechTimer: 12,
      };
    }
    return e;
  });

  let next = { ...state, tasks, employees };
  next = applyPrinciple(
    next,
    'equity',
    `Balanced workload between ${emp.name} and ${recipient.name} to prevent burnout.`,
    feedback
  );
  return next;
}

export function unlockDepartmentAction(
  state: GameState,
  deptId: DepartmentId,
  feedback: SimFeedback
): GameState {
  const dept = state.departments[deptId];
  if (dept.unlocked) return state;

  if (state.balance < dept.unlockCost) {
    feedback.toasts.push({
      title: 'Insufficient Funds',
      message: `Unlocking ${dept.name} requires $${dept.unlockCost.toLocaleString()}.`,
      kind: 'warning',
    });
    return state;
  }

  sound.playLevelUp();
  const nextDepts = {
    ...state.departments,
    [deptId]: { ...dept, unlocked: true, performance: 70 },
  };
  const unlockedIds = (Object.keys(nextDepts) as DepartmentId[]).filter((d) => nextDepts[d].unlocked);

  let next: GameState = {
    ...state,
    balance: state.balance - dept.unlockCost,
    dailyExpenses: state.dailyExpenses + dept.unlockCost,
    departments: nextDepts,
    tasks: [...state.tasks, generateTask(deptId, state.day, 'Medium'), generateTask(deptId, state.day, 'Low')],
    candidates: [generateCandidate([deptId]), ...state.candidates.slice(1).map(() => generateCandidate(unlockedIds))],
  };

  next = applyPrinciple(
    next,
    'division_of_work',
    `Opened ${dept.name} to expand specialised business capabilities.`,
    feedback
  );
  return next;
}

export function buyExtraDeskAction(
  state: GameState,
  deptId: DepartmentId,
  feedback: SimFeedback
): GameState {
  const dept = state.departments[deptId];
  if (!dept.unlocked || dept.extraDesks >= 2) return state;

  const cost = 1800;
  if (state.balance < cost) {
    feedback.toasts.push({
      title: 'Insufficient Funds',
      message: `Adding a workstation costs $${cost.toLocaleString()}.`,
      kind: 'warning',
    });
    return state;
  }

  let next: GameState = {
    ...state,
    balance: state.balance - cost,
    dailyExpenses: state.dailyExpenses + cost,
    departments: {
      ...state.departments,
      [deptId]: { ...dept, extraDesks: dept.extraDesks + 1 },
    },
  };
  next = applyPrinciple(
    next,
    'order',
    `Installed a new workstation in ${dept.name} ready for team growth.`,
    feedback
  );
  return next;
}

export function upgradeComputersAction(
  state: GameState,
  deptId: DepartmentId,
  feedback: SimFeedback
): GameState {
  const dept = state.departments[deptId];
  if (!dept.unlocked || dept.computerLevel >= 3) return state;

  const cost = dept.computerLevel === 1 ? 2600 : 4200;
  if (state.balance < cost) {
    feedback.toasts.push({
      title: 'Insufficient Funds',
      message: `Upgrading ${dept.name} equipment costs $${cost.toLocaleString()}.`,
      kind: 'warning',
    });
    return state;
  }

  let next: GameState = {
    ...state,
    balance: state.balance - cost,
    dailyExpenses: state.dailyExpenses + cost,
    departments: {
      ...state.departments,
      [deptId]: { ...dept, computerLevel: dept.computerLevel + 1 },
    },
  };
  next = applyPrinciple(
    next,
    'order',
    `Upgraded ${dept.name} workstations to Tier ${dept.computerLevel + 1} (+15% task speed).`,
    feedback
  );
  return next;
}

export function upgradeFacilityAction(
  state: GameState,
  facility: 'pantry' | 'breakRoom' | 'conference',
  feedback: SimFeedback
): GameState {
  if (facility === 'conference') {
    if (state.upgrades.conferenceUnlocked) return state;
    const cost = 7500;
    if (state.balance < cost) {
      feedback.toasts.push({ title: 'Insufficient Funds', message: 'Conference Area costs $7,500.', kind: 'warning' });
      return state;
    }
    let next: GameState = {
      ...state,
      balance: state.balance - cost,
      dailyExpenses: state.dailyExpenses + cost,
      reputation: clamp(state.reputation + 6, 0, 100),
      upgrades: { ...state.upgrades, conferenceUnlocked: true, officeExpanded: true },
    };
    next = applyPrinciple(
      next,
      'esprit_de_corps',
      'Built Executive Conference Area for town-halls and cross-department strategy.',
      feedback
    );
    return next;
  }

  if (facility === 'pantry') {
    if (state.upgrades.pantryLevel >= 3) return state;
    const cost = state.upgrades.pantryLevel === 1 ? 2200 : 3800;
    if (state.balance < cost) {
      feedback.toasts.push({ title: 'Insufficient Funds', message: `Pantry upgrade costs $${cost.toLocaleString()}.`, kind: 'warning' });
      return state;
    }
    sound.playCash();
    feedback.toasts.push({
      title: 'Pantry Upgraded',
      message: `Added espresso bar & snacks (Tier ${state.upgrades.pantryLevel + 1}). Faster energy recovery!`,
      kind: 'success',
    });
    return {
      ...state,
      balance: state.balance - cost,
      dailyExpenses: state.dailyExpenses + cost,
      upgrades: { ...state.upgrades, pantryLevel: state.upgrades.pantryLevel + 1 },
    };
  }

  if (state.upgrades.breakRoomLevel >= 3) return state;
  const cost = state.upgrades.breakRoomLevel === 1 ? 2400 : 4000;
  if (state.balance < cost) {
    feedback.toasts.push({ title: 'Insufficient Funds', message: `Break Room upgrade costs $${cost.toLocaleString()}.`, kind: 'warning' });
    return state;
  }
  let next: GameState = {
    ...state,
    balance: state.balance - cost,
    dailyExpenses: state.dailyExpenses + cost,
    upgrades: { ...state.upgrades, breakRoomLevel: state.upgrades.breakRoomLevel + 1 },
  };
  next = applyPrinciple(
    next,
    'esprit_de_corps',
    `Upgraded Break Room to Tier ${state.upgrades.breakRoomLevel + 1} for stronger morale & relaxation.`,
    feedback
  );
  return next;
}

export function repairDeskAction(
  state: GameState,
  deskId: string,
  feedback: SimFeedback
): GameState {
  if (!state.brokenDeskIds.includes(deskId)) return state;
  const cost = 350;
  if (state.balance < cost) {
    feedback.toasts.push({ title: 'Insufficient Funds', message: 'Repair costs $350.', kind: 'warning' });
    return state;
  }
  let next: GameState = {
    ...state,
    balance: state.balance - cost,
    dailyExpenses: state.dailyExpenses + cost,
    brokenDeskIds: state.brokenDeskIds.filter((id) => id !== deskId),
  };
  next = applyPrinciple(next, 'order', 'Repaired broken workstation so operations run cleanly.', feedback);
  return next;
}

export function setDepartmentGoalAction(
  state: GameState,
  deptId: DepartmentId,
  goal: DepartmentGoal,
  feedback: SimFeedback
): GameState {
  const departments = {
    ...state.departments,
    [deptId]: { ...state.departments[deptId], goal },
  };
  let next = { ...state, departments };
  next = applyPrinciple(
    next,
    'unity_of_direction',
    `${departments[deptId].name} aligned under a unified "${goal}" objective.`,
    feedback
  );
  return next;
}

export function setCentralizationPolicyAction(
  state: GameState,
  mode: 'centralized' | 'balanced' | 'decentralized',
  feedback: SimFeedback
): GameState {
  let next: GameState = {
    ...state,
    policies: { ...state.policies, centralization: mode },
  };
  next = applyPrinciple(
    next,
    'centralisation',
    `Decision authority set to ${mode} across management and department leads.`,
    feedback
  );
  return next;
}

export function toggleDisciplinePolicyAction(
  state: GameState,
  feedback: SimFeedback
): GameState {
  const strict = !state.policies.strictDiscipline;
  let next: GameState = {
    ...state,
    policies: { ...state.policies, strictDiscipline: strict },
  };
  next = applyPrinciple(
    next,
    'discipline',
    strict
      ? 'Formal attendance and conduct standards activated across the office.'
      : 'Flexible trust-based workplace conduct standards activated.',
    feedback
  );
  return next;
}

export function organizeTeamHuddleAction(state: GameState, feedback: SimFeedback): GameState {
  const present = state.employees.filter((e) => e.attendance !== 'Absent');
  const seats = state.upgrades.conferenceUnlocked ? CONFERENCE_SEATS : MEETING_SEATS;
  const employees = state.employees.map((e, idx) => {
    if (e.attendance === 'Absent') return e;
    const seat = seats[idx % seats.length];
    return {
      ...sendEmployeeTo(e, seat, 'meeting', 16, '🤝 Team sync!'),
      happiness: clamp(e.happiness + 7, 10, 100),
      stress: clamp(e.stress - 8, 4, 100),
    };
  });

  let next = { ...state, employees, reputation: clamp(state.reputation + 1, 0, 100) };
  if (present.length > 0) {
    next = applyPrinciple(
      next,
      'esprit_de_corps',
      'Gathered the team in a live huddle, strengthening unity and lowering stress.',
      feedback
    );
  }
  return next;
}

export function resolveEventOptionAction(
  state: GameState,
  optionId: string,
  feedback: SimFeedback
): GameState {
  const evt = state.activeEvent;
  if (!evt) return state;
  const option = evt.options.find((o) => o.id === optionId);
  if (!option) return state;

  if (option.cost && state.balance < option.cost) {
    feedback.toasts.push({
      title: 'Insufficient Funds',
      message: `This action requires $${option.cost.toLocaleString()}.`,
      kind: 'warning',
    });
    return state;
  }

  const prevSpeed = state.speed > 0 ? state.speed : 1;
  const eff = option.effects;
  const cashDelta = eff.cashDelta !== undefined ? eff.cashDelta : -(option.cost ?? 0);
  const expenseAdd = cashDelta < 0 ? Math.abs(cashDelta) : 0;
  const revenueAdd = cashDelta > 0 ? cashDelta : 0;

  let next: GameState = {
    ...state,
    balance: state.balance + cashDelta,
    dailyExpenses: state.dailyExpenses + expenseAdd,
    dailyRevenue: state.dailyRevenue + revenueAdd,
    reputation: clamp(state.reputation + (eff.reputationDelta ?? 0), 0, 100),
    activeEvent: null,
  };

  let employees = [...next.employees];
  let tasks = [...next.tasks];
  let brokenDeskIds = [...next.brokenDeskIds];
  let departments = { ...next.departments };
  let upgrades = { ...next.upgrades };
  let policies = { ...next.policies };
  let candidates = [...next.candidates];

  const targetDept: DepartmentId = evt.department ?? employees.find((e) => e.id === evt.employeeId)?.department ?? 'operations';
  const scope = eff.scope ?? (evt.employeeId ? 'employee' : evt.department ? 'department' : 'all');

  const isTargetEmployee = (e: Employee): boolean => {
    if (scope === 'all') return true;
    if (scope === 'department') return e.department === targetDept;
    return (
      e.id === evt.employeeId ||
      (evt.secondaryEmployeeId !== undefined && e.id === evt.secondaryEmployeeId)
    );
  };

  // Apply stat deltas & salary/attendance updates across targeted scope
  employees = employees.map((e) => {
    if (!isTargetEmployee(e)) return e;
    const isPrimary = e.id === evt.employeeId;
    return {
      ...e,
      happiness: clamp(e.happiness + (eff.happinessDelta ?? 0), 10, 100),
      stress: clamp(e.stress + (eff.stressDelta ?? 0), 4, 100),
      productivity: clamp(e.productivity + (eff.productivityDelta ?? 0), 15, 100),
      workload: clamp(e.workload + (eff.workloadDelta ?? 0), 10, 100),
      monthlySalary: isPrimary && eff.salaryDelta
        ? clamp(e.monthlySalary + eff.salaryDelta, 1800, 16000)
        : e.monthlySalary,
      attendance: isPrimary && eff.markTargetPresent ? 'Present' : e.attendance,
    };
  });

  if (eff.markTargetAbsent && evt.employeeId) {
    const presentCount = employees.filter((e) => e.attendance !== 'Absent').length;
    if (presentCount > 1) {
      employees = employees.map((e) =>
        e.id === evt.employeeId
          ? { ...e, attendance: 'Absent', speechBubble: '🤒 Out sick', speechTimer: 16 }
          : e
      );
    }
  }

  if (eff.resolveConflict) {
    next.dailyConflictsResolved += 1;
  }

  if (eff.promoteTarget && evt.employeeId) {
    const targetEmp = employees.find((e) => e.id === evt.employeeId);
    if (targetEmp) {
      const deptId = targetEmp.department;
      departments = {
        ...departments,
        [deptId]: { ...departments[deptId], managerId: targetEmp.id },
      };
      employees = employees.map((e) => {
        if (e.department !== deptId) return e;
        if (e.id === targetEmp.id) {
          return {
            ...e,
            isManager: true,
            supervisorId: 'owner',
            title: e.title.includes('Manager')
              ? e.title
              : `${departments[deptId].name.replace(' Department', '')} Manager`,
            skills: { ...e.skills, leadership: Math.min(100, e.skills.leadership + 8) },
            speechBubble: '⭐ Promoted!',
            speechTimer: 16,
          };
        }
        return { ...e, isManager: false, supervisorId: targetEmp.id };
      });
    }
  }

  if (eff.replaceDeptManager) {
    const deptStaff = employees.filter(
      (e) => e.department === targetDept && e.id !== evt.employeeId && e.attendance !== 'Absent'
    );
    const replacement = deptStaff.sort((a, b) => b.skills.leadership - a.skills.leadership)[0];
    if (replacement) {
      departments = {
        ...departments,
        [targetDept]: { ...departments[targetDept], managerId: replacement.id },
      };
      employees = employees.map((e) => {
        if (e.department !== targetDept) return e;
        if (e.id === replacement.id) {
          return {
            ...e,
            isManager: true,
            supervisorId: 'owner',
            title: `${departments[targetDept].name.replace(' Department', '')} Manager`,
          };
        }
        return {
          ...e,
          isManager: false,
          supervisorId: replacement.id,
          title: e.title.replace(' Manager', ' Specialist'),
        };
      });
    } else {
      departments = {
        ...departments,
        [targetDept]: { ...departments[targetDept], managerId: null },
      };
      employees = employees.map((e) =>
        e.department === targetDept ? { ...e, isManager: false, supervisorId: 'owner' } : e
      );
    }
  }

  if (eff.redistributeLoad && evt.employeeId) {
    const teammates = employees.filter(
      (e) => e.id !== evt.employeeId && e.attendance !== 'Absent'
    );
    const recipient = teammates.sort((a, b) => a.workload - b.workload)[0];
    let movedTask = false;
    if (recipient) {
      tasks = tasks.map((t) => {
        if (!movedTask && t.assignedEmployeeId === evt.employeeId && t.status !== 'completed') {
          movedTask = true;
          return { ...t, assignedEmployeeId: recipient.id };
        }
        return t;
      });
      employees = employees.map((e) => {
        if (e.id === evt.employeeId) {
          return {
            ...e,
            currentAssignmentId: movedTask ? null : e.currentAssignmentId,
            speechBubble: '😌 Rebalanced',
            speechTimer: 14,
          };
        }
        if (e.id === recipient.id) {
          return {
            ...e,
            workload: clamp(e.workload + 12, 10, 100),
            speechBubble: '🤝 Happy to help',
            speechTimer: 14,
          };
        }
        return e;
      });
    }
  }

  if (eff.sendOnBreak && evt.employeeId) {
    const spot = BREAK_SPOTS[Math.floor(Math.random() * BREAK_SPOTS.length)];
    employees = employees.map((e) =>
      e.id === evt.employeeId ? sendEmployeeTo(e, spot, 'break', 22, '☕ Recharge') : e
    );
  }

  if (eff.repairAllDesks) {
    brokenDeskIds = [];
  }

  if (eff.upgradeDeptComputers) {
    const curLvl = departments[targetDept].computerLevel;
    if (curLvl < 3) {
      departments = {
        ...departments,
        [targetDept]: { ...departments[targetDept], computerLevel: curLvl + 1 },
      };
    }
  }

  if (eff.expandConference && !upgrades.conferenceUnlocked) {
    upgrades = { ...upgrades, conferenceUnlocked: true, officeExpanded: true };
  }

  if (eff.unlockNextDept) {
    const lockedId = (Object.keys(departments) as DepartmentId[]).find(
      (d) => !departments[d].unlocked
    );
    if (lockedId) {
      departments = {
        ...departments,
        [lockedId]: { ...departments[lockedId], unlocked: true, performance: 72 },
      };
      tasks.push(generateTask(lockedId, next.day, 'Medium'), generateTask(lockedId, next.day, 'Low'));
    }
  }

  if (eff.setCentralization) {
    policies = { ...policies, centralization: eff.setCentralization };
  }

  if (eff.setDiscipline) {
    policies = { ...policies, strictDiscipline: true };
  }

  if (eff.hireSupport) {
    const tempState: GameState = { ...next, employees, departments, brokenDeskIds };
    const free = findFreeDesk(tempState, targetDept);
    if (free && candidates.length > 0) {
      const cand = candidates[0];
      const desk = DESK_SLOTS.find((d) => d.id === free)!;
      employees.push({
        id: nextId('emp'),
        name: cand.name,
        age: cand.age,
        title: cand.title,
        department: targetDept,
        isManager: false,
        supervisorId: departments[targetDept].managerId ?? 'owner',
        monthlySalary: cand.askingSalary,
        skills: cand.skills,
        experience: cand.experience,
        productivity: 72,
        happiness: 84,
        stress: 14,
        workload: 20,
        attendance: 'Present',
        personality: cand.personality,
        currentAssignmentId: null,
        deskId: free,
        appearance: cand.appearance,
        x: RECEPTION_SPOT.x,
        y: RECEPTION_SPOT.y,
        targetX: desk.chairX,
        targetY: desk.chairY,
        waypoints: buildCorridorPath(RECEPTION_SPOT, { x: desk.chairX, y: desk.chairY }),
        activity: 'walking',
        activityTimer: 30,
        facing: desk.facing,
        animPhase: 0,
        speechBubble: '👋 Ready!',
        speechTimer: 16,
        trainedToday: false,
        rewardedToday: false,
      });
      const unlockedIds = (Object.keys(departments) as DepartmentId[]).filter(
        (d) => departments[d].unlocked
      );
      candidates = [...candidates.slice(1), generateCandidate(unlockedIds)];
    }
  }

  if (eff.spawnTask) {
    const taskDept =
      eff.spawnTask.department && departments[eff.spawnTask.department].unlocked
        ? eff.spawnTask.department
        : targetDept;
    const spawned = generateTask(
      taskDept,
      next.day,
      eff.spawnTask.priority,
      Boolean(eff.spawnTask.urgent)
    );
    if (eff.spawnTask.rewardOverride) {
      spawned.reward = eff.spawnTask.rewardOverride;
    }
    tasks.unshift(spawned);
  }

  if (eff.removeTargetEmployee && evt.employeeId && employees.length > 2) {
    const departingId = evt.employeeId;
    employees = employees
      .filter((e) => e.id !== departingId)
      .map((e) => ({
        ...e,
        supervisorId: e.supervisorId === departingId ? 'owner' : e.supervisorId,
      }));
    if (departments[targetDept].managerId === departingId) {
      departments = {
        ...departments,
        [targetDept]: { ...departments[targetDept], managerId: null },
      };
    }
    tasks = tasks.map((t) =>
      t.assignedEmployeeId === departingId && t.status !== 'completed'
        ? { ...t, assignedEmployeeId: null, status: 'pending' as const }
        : t
    );
  }

  const recentDecisionTags = eff.decisionTag
    ? [...(next.recentDecisionTags ?? []), eff.decisionTag].slice(-10)
    : next.recentDecisionTags ?? [];

  next = {
    ...next,
    employees,
    tasks,
    brokenDeskIds,
    departments,
    upgrades,
    policies,
    candidates,
    recentDecisionTags,
    speed: 0,
    resumeSpeedAfterPopup: prevSpeed,
    appliedPrinciplePopup: {
      principleId: option.principleId,
      secondaryPrincipleId: option.secondaryPrincipleId,
      situationTitle: evt.title,
      category: evt.category,
      choiceLabel: option.label,
      explanation: option.decisionExplanation,
      outcomes: option.outcomePoints,
    },
  };

  const exampleEntry = `Day ${next.day} · ${evt.title}: ${option.label}`;
  const meta = { situationTitle: evt.title, decisionLabel: option.label };
  next = applyPrinciple(next, option.principleId, option.label, feedback, exampleEntry, true, meta);
  if (option.secondaryPrincipleId) {
    next = applyPrinciple(
      next,
      option.secondaryPrincipleId,
      option.label,
      feedback,
      exampleEntry,
      true,
      meta
    );
  }
  return next;
}

