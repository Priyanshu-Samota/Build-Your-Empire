export type DepartmentId = 'hr' | 'operations' | 'finance' | 'marketing';

export type RoomId =
  | 'reception'
  | 'managers_cabin'
  | 'hr'
  | 'operations'
  | 'finance'
  | 'marketing'
  | 'meeting_room'
  | 'conference_area'
  | 'break_room'
  | 'pantry'
  | 'restrooms';

export type PersonalityTrait =
  | 'High Performer'
  | 'Creative Thinker'
  | 'Veteran Mentor'
  | 'Team Player'
  | 'Pressure Sensitive';

export type EmployeeActivity =
  | 'working'
  | 'walking'
  | 'meeting'
  | 'chatting'
  | 'break'
  | 'pantry'
  | 'restroom'
  | 'idle';

export type SkillSet = {
  hr: number;
  operations: number;
  finance: number;
  marketing: number;
  leadership: number;
};

export interface EmployeeAppearance {
  skinColor: string;
  hairColor: string;
  hairStyle: 'short' | 'bob' | 'long' | 'curly' | 'bun';
  shirtColor: string;
  pantsColor: string;
  hasGlasses: boolean;
}

export interface Point {
  x: number;
  y: number;
}

export interface Employee {
  id: string;
  name: string;
  age: number;
  title: string;
  department: DepartmentId;
  isManager: boolean;
  supervisorId: string | null; // 'owner' or dept manager id
  monthlySalary: number;
  skills: SkillSet;
  experience: number; // 0-100
  productivity: number; // 0-100
  happiness: number; // 0-100
  stress: number; // 0-100
  workload: number; // 0-100
  attendance: 'Present' | 'Late' | 'Absent';
  personality: PersonalityTrait;
  currentAssignmentId: string | null;
  deskId: string | null;
  appearance: EmployeeAppearance;

  // Simulation runtime state
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  waypoints: Point[];
  activity: EmployeeActivity;
  activityTimer: number; // virtual minutes remaining in current activity
  facing: number; // radians
  animPhase: number;
  speechBubble: string | null;
  speechTimer: number;
  trainedToday: boolean;
  rewardedToday: boolean;
}

export interface Candidate {
  id: string;
  name: string;
  age: number;
  title: string;
  preferredDepartment: DepartmentId;
  askingSalary: number;
  hiringFee: number;
  skills: SkillSet;
  experience: number;
  personality: PersonalityTrait;
  appearance: EmployeeAppearance;
}

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type TaskDifficulty = 1 | 2 | 3;

export interface OfficeTask {
  id: string;
  title: string;
  department: DepartmentId;
  difficulty: TaskDifficulty;
  priority: TaskPriority;
  progress: number; // 0-100
  reward: number;
  reputationGain: number;
  deadlineMinutesLeft: number; // virtual minutes until due
  assignedEmployeeId: string | null;
  status: 'pending' | 'in_progress' | 'completed' | 'overdue';
  isClientUrgent?: boolean;
  createdDay: number;
}

export type DepartmentGoal = 'Balanced' | 'Growth' | 'Quality' | 'Efficiency';

export interface DepartmentState {
  id: DepartmentId;
  name: string;
  unlocked: boolean;
  unlockCost: number;
  managerId: string | null;
  performance: number; // 0-100
  goal: DepartmentGoal;
  computerLevel: number; // 1-3
  extraDesks: number; // 0-4
  color: string;
  bgTint: string;
}

export type FayolPrincipleId =
  | 'division_of_work'
  | 'authority_responsibility'
  | 'discipline'
  | 'unity_of_command'
  | 'unity_of_direction'
  | 'subordination_interest'
  | 'remuneration'
  | 'centralisation'
  | 'scalar_chain'
  | 'order'
  | 'equity'
  | 'stability_tenure'
  | 'initiative'
  | 'esprit_de_corps';

export interface FayolPrincipleInfo {
  id: FayolPrincipleId;
  number: number;
  name: string;
  summary: string;
  gameplayTip: string;
}

export type SituationCategory =
  | 'Employee Management'
  | 'Leadership & Teamwork'
  | 'Finance & Resources'
  | 'Client & Business'
  | 'Ethics & Culture'
  | 'Office Operations'
  | 'Growth & Strategy';

export type SituationDifficulty = 'Minor' | 'Moderate' | 'Critical';
export type SituationSentiment = 'Positive' | 'Neutral' | 'Negative';

export interface EventEffect {
  cashDelta?: number;
  reputationDelta?: number;
  happinessDelta?: number; // applied to target employee or all staff if scope='all'
  stressDelta?: number;
  productivityDelta?: number;
  workloadDelta?: number;
  salaryDelta?: number;
  scope?: 'employee' | 'department' | 'all';
  resolveConflict?: boolean;
  spawnTask?: {
    department?: DepartmentId;
    priority: TaskPriority;
    urgent?: boolean;
    rewardOverride?: number;
  };
  hireSupport?: boolean;
  promoteTarget?: boolean;
  replaceDeptManager?: boolean;
  removeTargetEmployee?: boolean;
  markTargetAbsent?: boolean;
  markTargetPresent?: boolean;
  repairAllDesks?: boolean;
  upgradeDeptComputers?: boolean;
  unlockNextDept?: boolean;
  expandConference?: boolean;
  setCentralization?: 'centralized' | 'balanced' | 'decentralized';
  setDiscipline?: boolean;
  sendOnBreak?: boolean;
  redistributeLoad?: boolean;
  decisionTag?: string;
}

export interface WorkplaceEventOption {
  id: string;
  label: string;
  impactPreview: string;
  cost?: number;
  principleId: FayolPrincipleId;
  secondaryPrincipleId?: FayolPrincipleId;
  decisionExplanation: string;
  outcomePoints: string[];
  effects: EventEffect;
}

export interface WorkplaceEvent {
  id: string;
  situationId: string;
  category: SituationCategory;
  difficulty: SituationDifficulty;
  sentiment: SituationSentiment;
  title: string;
  description: string;
  primaryPrincipleId: FayolPrincipleId;
  secondaryPrincipleId?: FayolPrincipleId;
  principleExplanation: string;
  employeeId?: string;
  secondaryEmployeeId?: string;
  department?: DepartmentId;
  deskId?: string;
  options: WorkplaceEventOption[];
  triggeredAtMinute: number;
}

export interface AppliedPrinciplePopup {
  principleId: FayolPrincipleId;
  secondaryPrincipleId?: FayolPrincipleId;
  situationTitle: string;
  category: SituationCategory;
  choiceLabel: string;
  explanation: string;
  outcomes: string[];
}

export interface PrinciplePracticeLog {
  count: number;
  examples: string[];
}

export interface ToastNotification {
  id: string;
  title: string;
  message: string;
  kind: 'principle' | 'success' | 'warning' | 'info';
  principleNumber?: number;
  createdAt: number;
}

export interface DailyReport {
  day: number;
  tasksCompleted: number;
  tasksPending: number;
  tasksOverdue: number;
  revenueEarned: number;
  totalExpenses: number;
  netProfit: number;
  avgProductivity: number;
  avgHappiness: number;
  avgStress: number;
  attendancePresent: number;
  attendanceLate: number;
  attendanceAbsent: number;
  conflictsResolved: number;
  conflictsOccurred: number;
  departmentScores: Record<DepartmentId, number>;
  principlesAppliedToday: FayolPrincipleId[];
  principleExamplesToday: Array<{
    principleId: FayolPrincipleId;
    situationTitle: string;
    decisionLabel: string;
    example: string;
  }>;
  unappliedPrinciples: FayolPrincipleId[];
  achievements: string[];
  improvements: string[];
}

export interface DeskSlot {
  id: string;
  roomId: RoomId;
  department?: DepartmentId;
  x: number;
  y: number;
  chairX: number;
  chairY: number;
  facing: number;
  requiredExtraDeskIndex?: number; // 0 = base desk, 1..4 = purchased extra desks
  broken?: boolean;
}

export interface CompanyUpgrades {
  officeExpanded: boolean; // unlocks extra space & conference room availability
  conferenceUnlocked: boolean;
  pantryLevel: number; // 1-3
  breakRoomLevel: number; // 1-3
  secondMeetingUnlocked: boolean;
}

export interface ManagementPolicies {
  centralization: 'centralized' | 'balanced' | 'decentralized';
  strictDiscipline: boolean;
  fairPayStandard: boolean;
}

export type SimulationSpeed = 0 | 1 | 2 | 3;

export interface GameState {
  started: boolean;
  day: number;
  minuteOfDay: number; // 540 (9:00 AM) to 1080 (6:00 PM)
  speed: SimulationSpeed;
  balance: number;
  reputation: number; // 0-100
  companyLevel: 1 | 2 | 3 | 4 | 5;
  companyName: string;

  // Daily counters
  dailyRevenue: number;
  dailyExpenses: number;
  dailyTasksCompleted: number;
  dailyConflictsOccurred: number;
  dailyConflictsResolved: number;
  dailyPrinciplesApplied: FayolPrincipleId[];
  dailyPrincipleExamples: Array<{
    principleId: FayolPrincipleId;
    situationTitle: string;
    decisionLabel: string;
    example: string;
  }>;
  allPrinciplesApplied: FayolPrincipleId[];
  principleLogs: Record<FayolPrincipleId, PrinciplePracticeLog>;
  recentSituationIds: string[];
  situationLastSeenDay: Record<string, number>;
  recentDecisionTags: string[];
  lastCriticalEventDay: number;

  employees: Employee[];
  candidates: Candidate[];
  departments: Record<DepartmentId, DepartmentState>;
  tasks: OfficeTask[];
  activeEvent: WorkplaceEvent | null;
  appliedPrinciplePopup: AppliedPrinciplePopup | null;
  resumeSpeedAfterPopup: SimulationSpeed | null;
  showMasteryReport: boolean;
  brokenDeskIds: string[];
  upgrades: CompanyUpgrades;
  policies: ManagementPolicies;
  lastReport: DailyReport | null;
  reportHistory: DailyReport[];
  showDailyReport: boolean;

  // Cooldowns & audio
  lastEventMinute: number;
  eventsTriggeredToday: number;
  soundEnabled: boolean;
  soundVolume: number;
}
