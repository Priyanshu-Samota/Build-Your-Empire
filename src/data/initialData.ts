import {
  Candidate,
  DepartmentId,
  DepartmentState,
  Employee,
  EmployeeAppearance,
  FayolPrincipleId,
  FayolPrincipleInfo,
  GameState,
  OfficeTask,
  PersonalityTrait,
  TaskDifficulty,
  TaskPriority,
} from '../types/game';
import { DESK_SLOTS } from './officeLayout';

export const FAYOL_PRINCIPLES: Record<FayolPrincipleId, FayolPrincipleInfo> = {
  division_of_work: {
    id: 'division_of_work',
    number: 1,
    name: 'Division of Work',
    summary: 'Assign employees according to their skills and specialisations.',
    gameplayTip: 'Assign tasks to matching departments or transfer specialists into their strongest field.',
  },
  authority_responsibility: {
    id: 'authority_responsibility',
    number: 2,
    name: 'Authority & Responsibility',
    summary: 'Give managers authority paired with accountability for department outcomes.',
    gameplayTip: 'Appoint Department Managers to lead teams and boost execution speed.',
  },
  discipline: {
    id: 'discipline',
    number: 3,
    name: 'Discipline',
    summary: 'Maintain attendance, clear workplace standards, and professional conduct.',
    gameplayTip: 'Address absenteeism or uphold fair workplace rules when conduct slips.',
  },
  unity_of_command: {
    id: 'unity_of_command',
    number: 4,
    name: 'Unity of Command',
    summary: 'Ensure each employee receives instructions from one direct supervisor.',
    gameplayTip: 'Resolve conflicting instructions by assigning a single clear reporting line.',
  },
  unity_of_direction: {
    id: 'unity_of_direction',
    number: 5,
    name: 'Unity of Direction',
    summary: 'Align each department around a unified objective and coordinated plan.',
    gameplayTip: 'Set a clear Department Focus so teams pull in the same direction.',
  },
  subordination_interest: {
    id: 'subordination_interest',
    number: 6,
    name: 'Subordination of Individual Interest',
    summary: 'Prioritise company and team objectives over conflicting personal demands.',
    gameplayTip: 'Step in on urgent client needs or personal disputes to keep company goals first.',
  },
  remuneration: {
    id: 'remuneration',
    number: 7,
    name: 'Remuneration',
    summary: 'Provide fair salaries and meaningful performance rewards.',
    gameplayTip: 'Grant earned raises, bonuses, or fair pay adjustments to sustain morale.',
  },
  centralisation: {
    id: 'centralisation',
    number: 8,
    name: 'Centralisation',
    summary: 'Balance strategic control at the top with autonomy for department managers.',
    gameplayTip: 'Adjust Centralisation policy to match your company size and leadership.',
  },
  scalar_chain: {
    id: 'scalar_chain',
    number: 9,
    name: 'Scalar Chain',
    summary: 'Maintain a transparent hierarchy and clear communication channels.',
    gameplayTip: 'Connect staff through department managers and clear escalation paths.',
  },
  order: {
    id: 'order',
    number: 10,
    name: 'Order',
    summary: 'Organise people, workstations, and equipment in the right place.',
    gameplayTip: 'Keep every employee seated at a working desk and repair broken hardware promptly.',
  },
  equity: {
    id: 'equity',
    number: 11,
    name: 'Equity',
    summary: 'Treat employees with fairness, kindness, and consistency.',
    gameplayTip: 'Balance workloads evenly and resolve workplace disputes impartially.',
  },
  stability_tenure: {
    id: 'stability_tenure',
    number: 12,
    name: 'Stability of Tenure',
    summary: 'Retain experienced talent and prevent disruptive turnover.',
    gameplayTip: 'Support at-risk staff, invest in training, and keep stress manageable.',
  },
  initiative: {
    id: 'initiative',
    number: 13,
    name: 'Initiative',
    summary: 'Encourage employees to propose and execute fresh improvements.',
    gameplayTip: 'Back creative employee ideas and let staff innovate on the job.',
  },
  esprit_de_corps: {
    id: 'esprit_de_corps',
    number: 14,
    name: 'Esprit de Corps',
    summary: 'Foster teamwork, trust, and shared pride across the workplace.',
    gameplayTip: 'Sponsor team huddles, cross-dept collaborations, and supportive breaks.',
  },
};

export const LEVEL_DEFINITIONS: Record<
  1 | 2 | 3 | 4 | 5,
  {
    title: string;
    minBalance: number;
    minRep: number;
    minEmployees: number;
    minDepts: number;
    minProductivity: number;
  }
> = {
  1: {
    title: 'Small Startup',
    minBalance: 0,
    minRep: 0,
    minEmployees: 1,
    minDepts: 2,
    minProductivity: 0,
  },
  2: {
    title: 'Growing Business',
    minBalance: 35000,
    minRep: 55,
    minEmployees: 6,
    minDepts: 2,
    minProductivity: 60,
  },
  3: {
    title: 'Established Company',
    minBalance: 60000,
    minRep: 68,
    minEmployees: 8,
    minDepts: 3,
    minProductivity: 66,
  },
  4: {
    title: 'Corporate Organisation',
    minBalance: 100000,
    minRep: 80,
    minEmployees: 11,
    minDepts: 4,
    minProductivity: 72,
  },
  5: {
    title: 'Business Empire',
    minBalance: 160000,
    minRep: 90,
    minEmployees: 14,
    minDepts: 4,
    minProductivity: 78,
  },
};

const SKIN_TONES = ['#F7D5BA', '#E8B896', '#C98A63', '#8D5524', '#FDE2C8'];
const HAIR_COLORS = ['#1E293B', '#451A03', '#92400E', '#D97706', '#6B7280', '#7C2D12'];
const HAIR_STYLES: EmployeeAppearance['hairStyle'][] = ['short', 'bob', 'long', 'curly', 'bun'];
const SHIRT_COLORS: Record<DepartmentId, string[]> = {
  hr: ['#F43F5E', '#FB7185', '#E11D48', '#FDA4AF'],
  operations: ['#0284C7', '#38BDF8', '#0369A1', '#0EA5E9'],
  finance: ['#059669', '#10B981', '#047857', '#34D399'],
  marketing: ['#D97706', '#F59E0B', '#B45309', '#FBBF24'],
};
const PANTS_COLORS = ['#1E293B', '#334155', '#475569', '#1E3A8A'];

const FIRST_NAMES = [
  'Noah', 'Priya', 'Liam', 'Chloe', 'Mateo', 'Hannah', 'Kenji', 'Amara',
  'Lucas', 'Zara', 'Ethan', 'Nadia', 'Oliver', 'Mei', 'Daniel', 'Sienna',
  'Victor', 'Aisha', 'Caleb', 'Tessa',
];
const LAST_NAMES = [
  'Bennett', 'Sharma', 'Nakamura', 'Rivera', 'Kowalski', 'Okafor', 'Jensen', 'Wu',
  'Alvarez', 'Haddad', 'Foster', 'Sato', 'Brooks', 'Ndiaye', 'Kim', 'Mercer',
];

const PERSONALITIES: PersonalityTrait[] = [
  'High Performer',
  'Creative Thinker',
  'Veteran Mentor',
  'Team Player',
  'Pressure Sensitive',
];

let uidCounter = 100;
export function nextId(prefix: string): string {
  uidCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidCounter}`;
}

export function randomAppearance(dept: DepartmentId): EmployeeAppearance {
  return {
    skinColor: SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)],
    hairColor: HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)],
    hairStyle: HAIR_STYLES[Math.floor(Math.random() * HAIR_STYLES.length)],
    shirtColor: SHIRT_COLORS[dept][Math.floor(Math.random() * SHIRT_COLORS[dept].length)],
    pantsColor: PANTS_COLORS[Math.floor(Math.random() * PANTS_COLORS.length)],
    hasGlasses: Math.random() < 0.35,
  };
}

export function generateCandidate(unlockedDepts: DepartmentId[]): Candidate {
  const dept = unlockedDepts[Math.floor(Math.random() * unlockedDepts.length)];
  const first = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
  const last = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)];
  const experience = 20 + Math.floor(Math.random() * 68);
  const personality = PERSONALITIES[Math.floor(Math.random() * PERSONALITIES.length)];

  const baseSkill = 42 + Math.floor(experience * 0.45);
  const skills = {
    hr: dept === 'hr' ? Math.min(96, baseSkill + 18) : 30 + Math.floor(Math.random() * 35),
    operations: dept === 'operations' ? Math.min(96, baseSkill + 18) : 30 + Math.floor(Math.random() * 35),
    finance: dept === 'finance' ? Math.min(96, baseSkill + 18) : 28 + Math.floor(Math.random() * 32),
    marketing: dept === 'marketing' ? Math.min(96, baseSkill + 18) : 28 + Math.floor(Math.random() * 35),
    leadership: 32 + Math.floor(experience * 0.5),
  };

  const titles: Record<DepartmentId, string[]> = {
    hr: ['HR Coordinator', 'Talent Specialist', 'People Partner'],
    operations: ['Operations Analyst', 'Project Coordinator', 'Systems Specialist'],
    finance: ['Financial Analyst', 'Accountant', 'Budget Planner'],
    marketing: ['Brand Strategist', 'Growth Marketer', 'Campaign Lead'],
  };

  const askingSalary = 2800 + Math.round((experience * 35 + Math.random() * 600) / 100) * 100;

  return {
    id: nextId('cand'),
    name: `${first} ${last}`,
    age: 23 + Math.floor(Math.random() * 24),
    title: titles[dept][Math.floor(Math.random() * titles[dept].length)],
    preferredDepartment: dept,
    askingSalary,
    hiringFee: Math.round(askingSalary * 0.45),
    skills,
    experience,
    personality,
    appearance: randomAppearance(dept),
  };
}

const TASK_TEMPLATES: Record<
  DepartmentId,
  Array<{ title: string; difficulty: TaskDifficulty; reward: number; rep: number }>
> = {
  hr: [
    { title: 'Employee Wellness Review', difficulty: 1, reward: 1200, rep: 2 },
    { title: 'Structured Onboarding Playbook', difficulty: 2, reward: 1900, rep: 3 },
    { title: 'Cross-Team Training Workshop', difficulty: 2, reward: 2200, rep: 4 },
    { title: 'Talent Retention Audit', difficulty: 3, reward: 2900, rep: 5 },
  ],
  operations: [
    { title: 'Client Workflow Rollout', difficulty: 1, reward: 1800, rep: 2 },
    { title: 'Vendor Logistics Sprint', difficulty: 2, reward: 2800, rep: 3 },
    { title: 'Process Bottleneck Overhaul', difficulty: 2, reward: 3200, rep: 4 },
    { title: 'Enterprise Delivery Milestone', difficulty: 3, reward: 4600, rep: 5 },
  ],
  finance: [
    { title: 'Monthly Cashflow Forecast', difficulty: 1, reward: 2100, rep: 2 },
    { title: 'Department Budget Reconciliation', difficulty: 2, reward: 3100, rep: 3 },
    { title: 'Margin Optimization Audit', difficulty: 3, reward: 4400, rep: 4 },
  ],
  marketing: [
    { title: 'Digital Brand Spotlight', difficulty: 1, reward: 1900, rep: 4 },
    { title: 'Customer Acquisition Campaign', difficulty: 2, reward: 3400, rep: 5 },
    { title: 'Flagship Product Launch', difficulty: 3, reward: 5200, rep: 7 },
  ],
};

export function generateTask(
  dept: DepartmentId,
  day: number,
  priorityOverride?: TaskPriority,
  urgentClient?: boolean
): OfficeTask {
  const pool = TASK_TEMPLATES[dept];
  const tpl = pool[Math.floor(Math.random() * pool.length)];
  const priorities: TaskPriority[] = ['Low', 'Medium', 'High'];
  const priority = priorityOverride ?? priorities[Math.floor(Math.random() * priorities.length)];
  const deadlineMap: Record<TaskPriority, number> = {
    Low: 420,
    Medium: 300,
    High: 210,
    Urgent: 150,
  };

  return {
    id: nextId('task'),
    title: urgentClient ? `Urgent: ${tpl.title}` : tpl.title,
    department: dept,
    difficulty: tpl.difficulty,
    priority,
    progress: 0,
    reward: urgentClient ? Math.round(tpl.reward * 1.45) : tpl.reward,
    reputationGain: urgentClient ? tpl.rep + 2 : tpl.rep,
    deadlineMinutesLeft: deadlineMap[priority],
    assignedEmployeeId: null,
    status: 'pending',
    isClientUrgent: urgentClient,
    createdDay: day,
  };
}

export function createEmptyPrincipleLogs(): Record<
  FayolPrincipleId,
  { count: number; examples: string[] }
> {
  return {
    division_of_work: { count: 0, examples: [] },
    authority_responsibility: { count: 0, examples: [] },
    discipline: { count: 0, examples: [] },
    unity_of_command: { count: 0, examples: [] },
    unity_of_direction: { count: 0, examples: [] },
    subordination_interest: { count: 0, examples: [] },
    remuneration: { count: 0, examples: [] },
    centralisation: { count: 0, examples: [] },
    scalar_chain: { count: 0, examples: [] },
    order: { count: 0, examples: [] },
    equity: { count: 0, examples: [] },
    stability_tenure: { count: 0, examples: [] },
    initiative: { count: 0, examples: [] },
    esprit_de_corps: { count: 0, examples: [] },
  };
}

export function createInitialGameState(): GameState {
  const hrDesk1 = DESK_SLOTS.find((d) => d.id === 'hr-d1')!;
  const hrDesk2 = DESK_SLOTS.find((d) => d.id === 'hr-d2')!;
  const opsDesk1 = DESK_SLOTS.find((d) => d.id === 'ops-d1')!;
  const opsDesk2 = DESK_SLOTS.find((d) => d.id === 'ops-d2')!;
  const opsDesk3 = DESK_SLOTS.find((d) => d.id === 'ops-d3')!;

  const starterEmployees: Employee[] = [
    {
      id: 'emp-1',
      name: 'Maya Lin',
      age: 31,
      title: 'HR Lead',
      department: 'hr',
      isManager: true,
      supervisorId: 'owner',
      monthlySalary: 4200,
      skills: { hr: 84, operations: 48, finance: 44, marketing: 55, leadership: 76 },
      experience: 64,
      productivity: 78,
      happiness: 80,
      stress: 22,
      workload: 35,
      attendance: 'Present',
      personality: 'Team Player',
      currentAssignmentId: null,
      deskId: hrDesk1.id,
      appearance: {
        skinColor: '#F7D5BA',
        hairColor: '#1E293B',
        hairStyle: 'bun',
        shirtColor: '#E11D48',
        pantsColor: '#1E293B',
        hasGlasses: true,
      },
      x: hrDesk1.chairX,
      y: hrDesk1.chairY,
      targetX: hrDesk1.chairX,
      targetY: hrDesk1.chairY,
      waypoints: [],
      activity: 'working',
      activityTimer: 45,
      facing: hrDesk1.facing,
      animPhase: 0.4,
      speechBubble: null,
      speechTimer: 0,
      trainedToday: false,
      rewardedToday: false,
    },
    {
      id: 'emp-2',
      name: 'Arjun Patel',
      age: 39,
      title: 'Senior People Coordinator',
      department: 'hr',
      isManager: false,
      supervisorId: 'emp-1',
      monthlySalary: 3700,
      skills: { hr: 76, operations: 58, finance: 52, marketing: 45, leadership: 72 },
      experience: 78,
      productivity: 74,
      happiness: 75,
      stress: 26,
      workload: 30,
      attendance: 'Present',
      personality: 'Veteran Mentor',
      currentAssignmentId: null,
      deskId: hrDesk2.id,
      appearance: {
        skinColor: '#C98A63',
        hairColor: '#1E293B',
        hairStyle: 'short',
        shirtColor: '#FB7185',
        pantsColor: '#334155',
        hasGlasses: false,
      },
      x: hrDesk2.chairX,
      y: hrDesk2.chairY,
      targetX: hrDesk2.chairX,
      targetY: hrDesk2.chairY,
      waypoints: [],
      activity: 'working',
      activityTimer: 55,
      facing: hrDesk2.facing,
      animPhase: 1.8,
      speechBubble: null,
      speechTimer: 0,
      trainedToday: false,
      rewardedToday: false,
    },
    {
      id: 'emp-3',
      name: 'Elena Vance',
      age: 29,
      title: 'Lead Operations Analyst',
      department: 'operations',
      isManager: true,
      supervisorId: 'owner',
      monthlySalary: 4600,
      skills: { hr: 42, operations: 88, finance: 64, marketing: 40, leadership: 70 },
      experience: 68,
      productivity: 86,
      happiness: 74,
      stress: 30,
      workload: 45,
      attendance: 'Present',
      personality: 'High Performer',
      currentAssignmentId: null,
      deskId: opsDesk1.id,
      appearance: {
        skinColor: '#FDE2C8',
        hairColor: '#7C2D12',
        hairStyle: 'long',
        shirtColor: '#0284C7',
        pantsColor: '#1E293B',
        hasGlasses: true,
      },
      x: opsDesk1.chairX,
      y: opsDesk1.chairY,
      targetX: opsDesk1.chairX,
      targetY: opsDesk1.chairY,
      waypoints: [],
      activity: 'working',
      activityTimer: 50,
      facing: opsDesk1.facing,
      animPhase: 3.1,
      speechBubble: null,
      speechTimer: 0,
      trainedToday: false,
      rewardedToday: false,
    },
    {
      id: 'emp-4',
      name: 'Marcus Cole',
      age: 27,
      title: 'Operations Designer',
      department: 'operations',
      isManager: false,
      supervisorId: 'emp-3',
      monthlySalary: 3500,
      skills: { hr: 50, operations: 74, finance: 41, marketing: 69, leadership: 52 },
      experience: 48,
      productivity: 72,
      happiness: 78,
      stress: 20,
      workload: 30,
      attendance: 'Present',
      personality: 'Creative Thinker',
      currentAssignmentId: null,
      deskId: opsDesk2.id,
      appearance: {
        skinColor: '#8D5524',
        hairColor: '#1E293B',
        hairStyle: 'curly',
        shirtColor: '#38BDF8',
        pantsColor: '#1E3A8A',
        hasGlasses: false,
      },
      x: opsDesk2.chairX,
      y: opsDesk2.chairY,
      targetX: opsDesk2.chairX,
      targetY: opsDesk2.chairY,
      waypoints: [],
      activity: 'working',
      activityTimer: 40,
      facing: opsDesk2.facing,
      animPhase: 4.5,
      speechBubble: null,
      speechTimer: 0,
      trainedToday: false,
      rewardedToday: false,
    },
    {
      id: 'emp-5',
      name: 'Sofia Morales',
      age: 24,
      title: 'Operations Associate',
      department: 'operations',
      isManager: false,
      supervisorId: 'emp-3',
      monthlySalary: 3000,
      skills: { hr: 54, operations: 66, finance: 45, marketing: 50, leadership: 44 },
      experience: 30,
      productivity: 68,
      happiness: 76,
      stress: 24,
      workload: 25,
      attendance: 'Present',
      personality: 'Pressure Sensitive',
      currentAssignmentId: null,
      deskId: opsDesk3.id,
      appearance: {
        skinColor: '#E8B896',
        hairColor: '#451A03',
        hairStyle: 'bob',
        shirtColor: '#0EA5E9',
        pantsColor: '#334155',
        hasGlasses: false,
      },
      x: opsDesk3.chairX,
      y: opsDesk3.chairY,
      targetX: opsDesk3.chairX,
      targetY: opsDesk3.chairY,
      waypoints: [],
      activity: 'working',
      activityTimer: 35,
      facing: opsDesk3.facing,
      animPhase: 2.2,
      speechBubble: null,
      speechTimer: 0,
      trainedToday: false,
      rewardedToday: false,
    },
  ];

  const departments: Record<DepartmentId, DepartmentState> = {
    hr: {
      id: 'hr',
      name: 'HR Department',
      unlocked: true,
      unlockCost: 0,
      managerId: 'emp-1',
      performance: 76,
      goal: 'Balanced',
      computerLevel: 1,
      extraDesks: 0,
      color: '#E11D48',
      bgTint: '#FFF1F2',
    },
    operations: {
      id: 'operations',
      name: 'Operations Department',
      unlocked: true,
      unlockCost: 0,
      managerId: 'emp-3',
      performance: 78,
      goal: 'Balanced',
      computerLevel: 1,
      extraDesks: 0,
      color: '#0284C7',
      bgTint: '#F0F9FF',
    },
    finance: {
      id: 'finance',
      name: 'Finance Department',
      unlocked: false,
      unlockCost: 8500,
      managerId: null,
      performance: 0,
      goal: 'Balanced',
      computerLevel: 1,
      extraDesks: 0,
      color: '#059669',
      bgTint: '#ECFDF5',
    },
    marketing: {
      id: 'marketing',
      name: 'Marketing Department',
      unlocked: false,
      unlockCost: 9500,
      managerId: null,
      performance: 0,
      goal: 'Balanced',
      computerLevel: 1,
      extraDesks: 0,
      color: '#D97706',
      bgTint: '#FEF3C7',
    },
  };

  const t1 = generateTask('hr', 1, 'Medium');
  t1.assignedEmployeeId = 'emp-1';
  t1.status = 'in_progress';
  const t2 = generateTask('operations', 1, 'High');
  t2.assignedEmployeeId = 'emp-3';
  t2.status = 'in_progress';
  const t3 = generateTask('operations', 1, 'Medium');
  t3.assignedEmployeeId = 'emp-4';
  t3.status = 'in_progress';
  const t4 = generateTask('hr', 1, 'Low');
  const t5 = generateTask('operations', 1, 'Medium');

  starterEmployees[0].currentAssignmentId = t1.id;
  starterEmployees[2].currentAssignmentId = t2.id;
  starterEmployees[3].currentAssignmentId = t3.id;

  return {
    started: false,
    day: 1,
    minuteOfDay: 540, // 9:00 AM
    speed: 1,
    balance: 28000,
    reputation: 50,
    companyLevel: 1,
    companyName: 'Apex Ventures',
    dailyRevenue: 0,
    dailyExpenses: 0,
    dailyTasksCompleted: 0,
    dailyConflictsOccurred: 0,
    dailyConflictsResolved: 0,
    dailyPrinciplesApplied: [],
    dailyPrincipleExamples: [],
    allPrinciplesApplied: [],
    principleLogs: createEmptyPrincipleLogs(),
    recentSituationIds: [],
    situationLastSeenDay: {},
    recentDecisionTags: [],
    lastCriticalEventDay: 0,
    employees: starterEmployees,
    candidates: [
      generateCandidate(['hr', 'operations']),
      generateCandidate(['hr', 'operations']),
      generateCandidate(['hr', 'operations']),
      generateCandidate(['hr', 'operations']),
    ],
    departments,
    tasks: [t1, t2, t3, t4, t5],
    activeEvent: null,
    appliedPrinciplePopup: null,
    resumeSpeedAfterPopup: null,
    showMasteryReport: false,
    brokenDeskIds: [],
    upgrades: {
      officeExpanded: false,
      conferenceUnlocked: false,
      pantryLevel: 1,
      breakRoomLevel: 1,
      secondMeetingUnlocked: false,
    },
    policies: {
      centralization: 'balanced',
      strictDiscipline: false,
      fairPayStandard: true,
    },
    lastReport: null,
    reportHistory: [],
    showDailyReport: false,
    lastEventMinute: 540,
    eventsTriggeredToday: 0,
    soundEnabled: true,
    soundVolume: 0.45,
  };
}
