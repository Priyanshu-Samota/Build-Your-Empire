import {
  DepartmentId,
  Employee,
  GameState,
  WorkplaceEvent,
} from '../types/game';
import { nextId } from './initialData';

export interface SituationContext {
  state: GameState;
  present: Employee[];
  primaryEmp: Employee;
  secondaryEmp: Employee;
  managerEmp: Employee;
  juniorEmp: Employee;
  highPerfEmp: Employee;
  stressedEmp: Employee;
  unhappyEmp: Employee;
  creativeEmp: Employee;
  avgStress: number;
  avgHappiness: number;
  avgProductivity: number;
  unlockedDepts: DepartmentId[];
  lockedDepts: DepartmentId[];
  activeDept: DepartmentId;
  brokenDeskId?: string;
}

export interface SituationTemplate {
  id: string;
  cooldownDays: number;
  getWeight: (ctx: SituationContext) => number;
  build: (ctx: SituationContext) => WorkplaceEvent;
}

export function buildSituationContext(state: GameState): SituationContext | null {
  const present = state.employees.filter((e) => e.attendance !== 'Absent');
  if (present.length === 0) return null;

  const avgStress = present.reduce((s, e) => s + e.stress, 0) / present.length;
  const avgHappiness = present.reduce((s, e) => s + e.happiness, 0) / present.length;
  const avgProductivity = present.reduce((s, e) => s + e.productivity, 0) / present.length;

  const sortedByStress = [...present].sort((a, b) => b.stress - a.stress);
  const sortedByHappy = [...present].sort((a, b) => a.happiness - b.happiness);
  const sortedByProd = [...present].sort((a, b) => b.productivity - a.productivity);
  const sortedByExp = [...present].sort((a, b) => a.experience - b.experience);

  const primaryEmp = present[Math.floor(Math.random() * present.length)];
  const secondaryEmp =
    present.find((e) => e.id !== primaryEmp.id) ?? primaryEmp;
  const managerEmp = present.find((e) => e.isManager) ?? primaryEmp;
  const juniorEmp = sortedByExp[0] ?? primaryEmp;
  const highPerfEmp = sortedByProd[0] ?? primaryEmp;
  const stressedEmp = sortedByStress[0] ?? primaryEmp;
  const unhappyEmp = sortedByHappy[0] ?? primaryEmp;
  const creativeEmp =
    present.find((e) => e.personality === 'Creative Thinker') ?? primaryEmp;

  const unlockedDepts = (Object.keys(state.departments) as DepartmentId[]).filter(
    (d) => state.departments[d].unlocked
  );
  const lockedDepts = (Object.keys(state.departments) as DepartmentId[]).filter(
    (d) => !state.departments[d].unlocked
  );
  const activeDept = primaryEmp.department;

  const workingDeskIds = present
    .map((e) => e.deskId)
    .filter((id): id is string => id !== null && !state.brokenDeskIds.includes(id));

  return {
    state,
    present,
    primaryEmp,
    secondaryEmp,
    managerEmp,
    juniorEmp,
    highPerfEmp,
    stressedEmp,
    unhappyEmp,
    creativeEmp,
    avgStress,
    avgHappiness,
    avgProductivity,
    unlockedDepts,
    lockedDepts,
    activeDept,
    brokenDeskId: workingDeskIds[0],
  };
}

export const SITUATION_CATALOG: SituationTemplate[] = [
  // =========================================================================
  // A. EMPLOYEE MANAGEMENT SITUATIONS (1-7)
  // =========================================================================
  {
    id: 'emp_requests_promotion',
    cooldownDays: 3,
    getWeight: (c) => (c.highPerfEmp.productivity >= 72 ? 2.4 : 1.0),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'emp_requests_promotion',
      category: 'Employee Management',
      difficulty: 'Moderate',
      sentiment: 'Neutral',
      title: `Employee Requests a Promotion: ${c.highPerfEmp.name}`,
      description: `${c.highPerfEmp.name} (${c.highPerfEmp.title}) has delivered consistently strong results (${Math.round(c.highPerfEmp.productivity)}% productivity) and requests a promotion.`,
      primaryPrincipleId: 'remuneration',
      secondaryPrincipleId: 'equity',
      principleExplanation:
        'Recognition and fair progression reward sustained high performance while keeping workplace standards consistent for everyone.',
      employeeId: c.highPerfEmp.id,
      department: c.highPerfEmp.department,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'promote',
          label: 'Promote the Employee',
          impactPreview: '+$450/mo salary, +18 happiness, elevates leadership role',
          principleId: 'remuneration',
          secondaryPrincipleId: 'authority_responsibility',
          decisionExplanation:
            'Promoting a proven top performer ties reward and responsibility directly to merit—combining Remuneration with Authority & Responsibility.',
          outcomePoints: [
            `${c.highPerfEmp.name} promoted (+$450/mo).`,
            'Happiness +18%, leadership +8.',
          ],
          effects: {
            promoteTarget: true,
            salaryDelta: 450,
            happinessDelta: 18,
            productivityDelta: 5,
            decisionTag: 'rewarded_merit',
          },
        },
        {
          id: 'bonus',
          label: 'Offer a Performance Bonus ($600)',
          impactPreview: '-$600 cash, +12 happiness, keeps org chart steady',
          cost: 600,
          principleId: 'remuneration',
          decisionExplanation:
            'Offering a performance bonus recognises strong output fairly without creating an unnecessary management layer.',
          outcomePoints: [
            'Performance bonus paid (-$600).',
            `${c.highPerfEmp.name} happiness +12%, productivity +4%.`,
          ],
          effects: {
            cashDelta: -600,
            happinessDelta: 12,
            productivityDelta: 4,
            decisionTag: 'rewarded_merit',
          },
        },
        {
          id: 'explain_criteria',
          label: 'Explain Promotion Requirements',
          impactPreview: 'Sets transparent milestones (+3 reputation, -3 happiness)',
          principleId: 'equity',
          decisionExplanation:
            'Sharing clear, objective criteria ensures everyone is judged by the same fair standard—demonstrating Equity.',
          outcomePoints: [
            'Clear promotion criteria discussed.',
            'Company reputation +3, happiness -3%.',
          ],
          effects: {
            reputationDelta: 3,
            happinessDelta: -3,
            decisionTag: 'fair_criteria',
          },
        },
        {
          id: 'reject',
          label: 'Reject the Request',
          impactPreview: 'Saves payroll now, risks disengagement (-16 happiness)',
          principleId: 'subordination_interest',
          decisionExplanation:
            'Holding off on promotions due to company budget places organisational sustainability first, though sudden rejection carries a morale trade-off.',
          outcomePoints: [
            'Payroll expenses unchanged.',
            `${c.highPerfEmp.name} happiness -16%, stress +8%.`,
          ],
          effects: {
            happinessDelta: -16,
            stressDelta: 8,
            decisionTag: 'denied_pay',
          },
        },
      ],
    }),
  },

  {
    id: 'sudden_resignation',
    cooldownDays: 4,
    getWeight: (c) =>
      (c.unhappyEmp.happiness < 55 ? 3.2 : 0.8) +
      (c.state.recentDecisionTags.includes('denied_pay') ? 1.8 : 0),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'sudden_resignation',
      category: 'Employee Management',
      difficulty: 'Critical',
      sentiment: 'Negative',
      title: `Sudden Employee Resignation: ${c.unhappyEmp.name}`,
      description: `${c.unhappyEmp.name} (${c.unhappyEmp.experience} exp) submitted a resignation notice because they feel undervalued and overworked.`,
      primaryPrincipleId: 'stability_tenure',
      secondaryPrincipleId: 'remuneration',
      principleExplanation:
        'Retaining experienced staff protects team knowledge and avoids costly disruption (Stability of Tenure).',
      employeeId: c.unhappyEmp.id,
      department: c.unhappyEmp.department,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'exit_discussion',
          label: 'Conduct an Exit Discussion',
          impactPreview: 'Addresses concerns openly (+12 happiness, -10 stress)',
          principleId: 'stability_tenure',
          secondaryPrincipleId: 'equity',
          decisionExplanation:
            'Listening attentively to an employee’s frustrations can resolve misunderstandings and preserve Stability of Tenure.',
          outcomePoints: [
            'Open retention conversation held.',
            `${c.unhappyEmp.name} stays (+12% happiness, -10% stress).`,
          ],
          effects: {
            happinessDelta: 12,
            stressDelta: -10,
            decisionTag: 'retained_talent',
          },
        },
        {
          id: 'salary_increment',
          label: 'Offer a Salary Increment (+$400/mo)',
          impactPreview: '+$400/mo payroll, +20 happiness, secures retention',
          principleId: 'remuneration',
          secondaryPrincipleId: 'stability_tenure',
          decisionExplanation:
            'Adjusting compensation to match an experienced worker’s market value applies Remuneration to safeguard Stability of Tenure.',
          outcomePoints: [
            `${c.unhappyEmp.name} salary increased +$400/mo.`,
            'Resignation withdrawn (+20% happiness).',
          ],
          effects: {
            salaryDelta: 400,
            happinessDelta: 20,
            stressDelta: -10,
            decisionTag: 'retained_talent',
          },
        },
        {
          id: 'better_role',
          label: 'Offer a Better Role & Ownership',
          impactPreview: 'Promotes scope (+16 happiness, +6 productivity)',
          principleId: 'initiative',
          secondaryPrincipleId: 'stability_tenure',
          decisionExplanation:
            'Giving a restless employee meaningful ownership renews motivation and prevents turnover.',
          outcomePoints: [
            'Expanded responsibilities offered.',
            `${c.unhappyEmp.name} stays (+16% happiness, +6% productivity).`,
          ],
          effects: {
            promoteTarget: true,
            happinessDelta: 16,
            productivityDelta: 6,
            decisionTag: 'retained_talent',
          },
        },
        {
          id: 'accept_resignation',
          label: 'Accept the Resignation',
          impactPreview: 'Employee departs (-$500 handover cost, -5 rep)',
          principleId: 'order',
          decisionExplanation:
            'Accepting a departure smoothly keeps staffing records orderly, though losing experienced staff reduces team capacity.',
          outcomePoints: [
            `${c.unhappyEmp.name} departed the company.`,
            'Handover cost -$500, company reputation -5.',
          ],
          effects: {
            cashDelta: -500,
            reputationDelta: -5,
            removeTargetEmployee: true,
            decisionTag: 'turnover_occurred',
          },
        },
      ],
    }),
  },

  {
    id: 'new_emp_needs_training',
    cooldownDays: 3,
    getWeight: (c) => (c.juniorEmp.experience < 45 ? 2.2 : 1.0),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'new_emp_needs_training',
      category: 'Employee Management',
      difficulty: 'Minor',
      sentiment: 'Neutral',
      title: `New Employee Needs Training: ${c.juniorEmp.name}`,
      description: `${c.juniorEmp.name} is still adapting to workflows (Exp ${c.juniorEmp.experience}) and is falling behind on current assignments.`,
      primaryPrincipleId: 'division_of_work',
      secondaryPrincipleId: 'initiative',
      principleExplanation:
        'Skill building helps employees specialise effectively so the whole team works smoothly.',
      employeeId: c.juniorEmp.id,
      department: c.juniorEmp.department,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'assign_mentor',
          label: 'Assign a Senior Mentor',
          impactPreview: '+10 happiness, +7 productivity, builds team bond',
          principleId: 'esprit_de_corps',
          secondaryPrincipleId: 'stability_tenure',
          decisionExplanation:
            'Pairing a newcomer with a veteran builds mutual support (Esprit de Corps) and helps them settle into their role long-term.',
          outcomePoints: [
            `${c.juniorEmp.name} paired with mentor.`,
            'Productivity +7%, happiness +10%.',
          ],
          effects: {
            happinessDelta: 10,
            productivityDelta: 7,
            stressDelta: -8,
            decisionTag: 'invested_training',
          },
        },
        {
          id: 'formal_training',
          label: 'Arrange Formal Training ($450)',
          impactPreview: '-$450 cash, +12 productivity, faster skill growth',
          cost: 450,
          principleId: 'division_of_work',
          decisionExplanation:
            'Structured training sharpens job-specific skills so the employee can excel in their specialised role—applying Division of Work.',
          outcomePoints: [
            'Formal workshop completed (-$450).',
            `${c.juniorEmp.name} productivity +12%, happiness +6%.`,
          ],
          effects: {
            cashDelta: -450,
            productivityDelta: 12,
            happinessDelta: 6,
            decisionTag: 'invested_training',
          },
        },
        {
          id: 'reduce_load',
          label: 'Reduce Their Workload Temporarily',
          impactPreview: '-20 workload, -12 stress, steady onboarding',
          principleId: 'equity',
          decisionExplanation:
            'Adjusting expectations while a newcomer learns demonstrates Equity and prevents early burnout.',
          outcomePoints: [
            'Workload eased (-20%) and stress reduced (-12%).',
          ],
          effects: {
            workloadDelta: -20,
            stressDelta: -12,
            happinessDelta: 5,
          },
        },
        {
          id: 'self_learn',
          label: 'Leave Them to Learn Independently',
          impactPreview: 'Zero cost, encourages self-reliance (+8 stress)',
          principleId: 'initiative',
          decisionExplanation:
            'Letting staff figure out solutions independently can spark Initiative, though without support it increases stress.',
          outcomePoints: [
            'No training expense spent.',
            `${c.juniorEmp.name} stress +8%, productivity -3%.`,
          ],
          effects: {
            stressDelta: 8,
            productivityDelta: -3,
            decisionTag: 'skipped_training',
          },
        },
      ],
    }),
  },

  {
    id: 'frequent_lateness',
    cooldownDays: 3,
    getWeight: (c) => (!c.state.policies.strictDiscipline ? 2.4 : 0.9),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'frequent_lateness',
      category: 'Employee Management',
      difficulty: 'Moderate',
      sentiment: 'Negative',
      title: `Employee Frequently Arrives Late: ${c.primaryEmp.name}`,
      description: `${c.primaryEmp.name} has repeatedly missed the 9:00 AM start time this week, delaying morning handoffs.`,
      primaryPrincipleId: 'discipline',
      secondaryPrincipleId: 'equity',
      principleExplanation:
        'Consistent rules and agreements (Discipline) combined with fair treatment (Equity) keep operations dependable.',
      employeeId: c.primaryEmp.id,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'formal_warning',
          label: 'Issue a Formal Warning',
          impactPreview: 'Restores punctuality (+5 rep, -6 happiness)',
          principleId: 'discipline',
          decisionExplanation:
            'Issuing a formal warning upholds agreed schedules and reinforces Workplace Discipline.',
          outcomePoints: [
            'Formal punctuality warning recorded.',
            'Company reputation +5, happiness -6%.',
          ],
          effects: {
            markTargetPresent: true,
            reputationDelta: 5,
            happinessDelta: -6,
            productivityDelta: 5,
            decisionTag: 'enforced_discipline',
          },
        },
        {
          id: 'discuss_privately',
          label: 'Discuss the Reason Privately',
          impactPreview: 'Respectful coaching (+5 happiness, +4 productivity)',
          principleId: 'equity',
          secondaryPrincipleId: 'discipline',
          decisionExplanation:
            'Understanding personal challenges before acting treats the employee with fairness (Equity) while upholding expectations (Discipline).',
          outcomePoints: [
            'Private 1-on-1 check-in held.',
            `${c.primaryEmp.name} happiness +5%, productivity +4%.`,
          ],
          effects: {
            markTargetPresent: true,
            happinessDelta: 5,
            productivityDelta: 4,
            decisionTag: 'enforced_discipline',
          },
        },
        {
          id: 'attendance_monitoring',
          label: 'Introduce Attendance Monitoring',
          impactPreview: 'Activates Strict Discipline policy across office',
          principleId: 'discipline',
          decisionExplanation:
            'Establishing clear attendance tracking creates uniform accountability across the company.',
          outcomePoints: [
            'Strict attendance policy activated.',
            'Office productivity +4%, average happiness -4%.',
          ],
          effects: {
            setDiscipline: true,
            scope: 'all',
            productivityDelta: 4,
            happinessDelta: -4,
            decisionTag: 'enforced_discipline',
          },
        },
        {
          id: 'ignore_lateness',
          label: 'Ignore the Issue',
          impactPreview: 'Avoids confrontation (-6 rep, lowers team discipline)',
          principleId: 'equity',
          decisionExplanation:
            'Overlooking repeated rule violations creates perceived unfairness for punctual staff—weakening Equity and Discipline.',
          outcomePoints: [
            'No action taken.',
            'Team productivity -5%, company reputation -6.',
          ],
          effects: {
            scope: 'all',
            productivityDelta: -5,
            reputationDelta: -6,
            decisionTag: 'poor_discipline',
          },
        },
      ],
    }),
  },

  {
    id: 'high_performer_burnout',
    cooldownDays: 3,
    getWeight: (c) =>
      (c.avgStress > 50 || c.stressedEmp.stress > 62 ? 3.2 : 1.0) +
      (c.state.recentDecisionTags.includes('pushed_overtime') ? 2.0 : 0),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'high_performer_burnout',
      category: 'Employee Management',
      difficulty: 'Critical',
      sentiment: 'Negative',
      title: `High Performer Experiencing Burnout: ${c.stressedEmp.name}`,
      description: `${c.stressedEmp.name} is one of your strongest contributors, yet stress has reached ${Math.round(c.stressedEmp.stress)}% with clear signs of exhaustion.`,
      primaryPrincipleId: 'equity',
      secondaryPrincipleId: 'division_of_work',
      principleExplanation:
        'Balancing workload fairly (Equity) and dividing tasks across capable staff (Division of Work) protects long-term performance.',
      employeeId: c.stressedEmp.id,
      department: c.stressedEmp.department,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'reduce_workload',
          label: 'Redistribute & Reduce Workload',
          impactPreview: 'Shifts tasks to teammates (-24 stress, -25 workload)',
          principleId: 'division_of_work',
          decisionExplanation:
            'Redistributing excess tasks among capable colleagues applies Division of Work so output stays high without exhausting one star.',
          outcomePoints: [
            `${c.stressedEmp.name} stress -24%, workload -25%.`,
            'Tasks shared with department teammates.',
          ],
          effects: {
            redistributeLoad: true,
            stressDelta: -24,
            workloadDelta: -25,
            happinessDelta: 8,
            decisionTag: 'protected_wellbeing',
          },
        },
        {
          id: 'paid_leave',
          label: 'Approve Paid Recovery Day ($350)',
          impactPreview: '-$350 cover cost, -32 stress, +16 happiness',
          cost: 350,
          principleId: 'equity',
          decisionExplanation:
            'Granting restorative leave after intense effort shows genuine care and fairness—reflecting Equity.',
          outcomePoints: [
            'Paid recovery rest approved (-$350).',
            `${c.stressedEmp.name} stress -32%, happiness +16%.`,
          ],
          effects: {
            cashDelta: -350,
            sendOnBreak: true,
            stressDelta: -32,
            happinessDelta: 16,
            decisionTag: 'protected_wellbeing',
          },
        },
        {
          id: 'hire_support',
          label: 'Hire Additional Support ($1,200)',
          impactPreview: 'Onboards a new specialist into the department',
          cost: 1200,
          principleId: 'division_of_work',
          secondaryPrincipleId: 'order',
          decisionExplanation:
            'Adding capacity divides work cleanly (Division of Work) and places a new teammate at a dedicated workstation (Order).',
          outcomePoints: [
            'New support specialist hired (-$1,200).',
            `${c.stressedEmp.name} stress -22%, department capacity expanded.`,
          ],
          effects: {
            cashDelta: -1200,
            hireSupport: true,
            stressDelta: -22,
            workloadDelta: -25,
            decisionTag: 'hired_staff',
          },
        },
        {
          id: 'keep_pushing',
          label: 'Continue Assigning Key Projects',
          impactPreview: 'Short-term output (+6 prod), severe stress (+16 stress)',
          principleId: 'subordination_interest',
          decisionExplanation:
            'Pushing a burnt-out employee for short-term gains risks long-term health and turnover—a dangerous imbalance.',
          outcomePoints: [
            'Short-term delivery maintained (+6% productivity).',
            `${c.stressedEmp.name} stress +16%, happiness -15%.`,
          ],
          effects: {
            productivityDelta: 6,
            stressDelta: 16,
            happinessDelta: -15,
            decisionTag: 'pushed_overtime',
          },
        },
      ],
    }),
  },

  {
    id: 'flexible_hours_request',
    cooldownDays: 4,
    getWeight: () => 1.2,
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'flexible_hours_request',
      category: 'Employee Management',
      difficulty: 'Minor',
      sentiment: 'Neutral',
      title: `Flexible Working Hours Request: ${c.primaryEmp.name}`,
      description: `${c.primaryEmp.name} asks to shift their start and end times by one hour to better manage a family commute.`,
      primaryPrincipleId: 'equity',
      secondaryPrincipleId: 'centralisation',
      principleExplanation:
        'Managers balance consistent fairness (Equity) with deciding how much scheduling autonomy to delegate (Centralisation).',
      employeeId: c.primaryEmp.id,
      department: c.primaryEmp.department,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'approve_flex',
          label: 'Approve Flexible Hours',
          impactPreview: '+14 happiness, -10 stress',
          principleId: 'equity',
          decisionExplanation:
            'Supporting an employee’s genuine personal need when output stays strong builds goodwill and reflects Equity.',
          outcomePoints: [
            'Flexible schedule approved.',
            `${c.primaryEmp.name} happiness +14%, stress -10%.`,
          ],
          effects: {
            happinessDelta: 14,
            stressDelta: -10,
          },
        },
        {
          id: 'trial_period',
          label: 'Offer a 2-Week Trial Period',
          impactPreview: '+8 happiness, +4 productivity with accountability',
          principleId: 'discipline',
          secondaryPrincipleId: 'equity',
          decisionExplanation:
            'Testing flexibility against clear performance standards balances trust (Equity) with structured accountability (Discipline).',
          outcomePoints: [
            '2-week flexible schedule trial launched.',
            `${c.primaryEmp.name} happiness +8%, productivity +4%.`,
          ],
          effects: {
            happinessDelta: 8,
            productivityDelta: 4,
          },
        },
        {
          id: 'let_mgr_decide',
          label: 'Let Department Managers Decide',
          impactPreview: 'Delegates scheduling locally (+5 dept morale)',
          principleId: 'centralisation',
          decisionExplanation:
            'Allowing department managers to tailor schedules for their teams reflects practical Decentralisation.',
          outcomePoints: [
            'Scheduling authority delegated to department leads.',
            'Department happiness +5%.',
          ],
          effects: {
            scope: 'department',
            happinessDelta: 5,
            setCentralization: 'decentralized',
          },
        },
        {
          id: 'reject_flex',
          label: 'Reject the Request',
          impactPreview: 'Keeps uniform 9-6 hours (-8 happiness)',
          principleId: 'discipline',
          decisionExplanation:
            'Enforcing uniform office hours maintains strict schedule uniformity, though inflexibility lowers morale.',
          outcomePoints: [
            'Standard 9 AM–6 PM schedule maintained.',
            `${c.primaryEmp.name} happiness -8%.`,
          ],
          effects: {
            happinessDelta: -8,
          },
        },
      ],
    }),
  },

  {
    id: 'better_working_method',
    cooldownDays: 3,
    getWeight: (c) => (c.avgHappiness >= 65 ? 2.1 : 1.0),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'better_working_method',
      category: 'Employee Management',
      difficulty: 'Minor',
      sentiment: 'Positive',
      title: `Employee Discovers a Better Working Method`,
      description: `${c.creativeEmp.name} designed a streamlined checklist that could cut repetitive work across ${c.state.departments[c.creativeEmp.department].name}.`,
      primaryPrincipleId: 'initiative',
      principleExplanation:
        'Encouraging staff to propose and test improvements unleashes creativity and boosts efficiency (Initiative).',
      employeeId: c.creativeEmp.id,
      department: c.creativeEmp.department,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'implement_idea',
          label: 'Implement the Method Office-Wide',
          impactPreview: '+7 productivity across team, +8 happiness',
          principleId: 'initiative',
          decisionExplanation:
            'Adopting a worker’s smart improvement validates their Initiative and lifts company-wide efficiency.',
          outcomePoints: [
            'New workflow adopted across the office.',
            'Team productivity +7%, happiness +8%.',
          ],
          effects: {
            scope: 'all',
            productivityDelta: 7,
            happinessDelta: 8,
            reputationDelta: 2,
          },
        },
        {
          id: 'pilot_small_team',
          label: 'Test It with a Small Team',
          impactPreview: '+9 dept productivity, low rollout risk',
          principleId: 'initiative',
          secondaryPrincipleId: 'order',
          decisionExplanation:
            'Running a structured pilot encourages Initiative while keeping operations orderly.',
          outcomePoints: [
            'Department pilot launched.',
            'Department productivity +9%, happiness +6%.',
          ],
          effects: {
            scope: 'department',
            productivityDelta: 9,
            happinessDelta: 6,
          },
        },
        {
          id: 'reward_employee',
          label: 'Reward the Employee ($400)',
          impactPreview: '-$400 cash, +16 happiness, inspires peers',
          cost: 400,
          principleId: 'remuneration',
          secondaryPrincipleId: 'initiative',
          decisionExplanation:
            'Paying a spot bonus for innovation pairs Remuneration with Initiative.',
          outcomePoints: [
            'Innovation bonus awarded (-$400).',
            `${c.creativeEmp.name} happiness +16%, productivity +6%.`,
          ],
          effects: {
            cashDelta: -400,
            happinessDelta: 16,
            productivityDelta: 6,
          },
        },
        {
          id: 'reject_method',
          label: 'Reject the Suggestion',
          impactPreview: 'Keeps legacy routine (-10 happiness, stifles ideas)',
          principleId: 'centralisation',
          decisionExplanation:
            'Dismissing staff suggestions without testing discourages Initiative and signals rigid top-down control.',
          outcomePoints: [
            'Existing routine kept unchanged.',
            `${c.creativeEmp.name} happiness -10%.`,
          ],
          effects: {
            happinessDelta: -10,
          },
        },
      ],
    }),
  },

  // =========================================================================
  // B. TEAMWORK AND LEADERSHIP SITUATIONS (8-13)
  // =========================================================================
  {
    id: 'fighting_over_credit',
    cooldownDays: 3,
    getWeight: (c) => (c.avgHappiness < 68 ? 2.1 : 1.1),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'fighting_over_credit',
      category: 'Leadership & Teamwork',
      difficulty: 'Moderate',
      sentiment: 'Negative',
      title: 'Two Employees Fighting Over Credit',
      description: `${c.primaryEmp.name} and ${c.secondaryEmp.name} both claim primary credit for a high-profile deliverable, creating tension.`,
      primaryPrincipleId: 'equity',
      secondaryPrincipleId: 'esprit_de_corps',
      principleExplanation:
        'Fair recognition (Equity) and celebrating shared team effort (Esprit de Corps) resolve credit disputes constructively.',
      employeeId: c.primaryEmp.id,
      secondaryEmployeeId: c.secondaryEmp.id,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'recognise_both',
          label: 'Recognise Both Contributions',
          impactPreview: 'Fair dual recognition (+11 happiness, resolves conflict)',
          principleId: 'equity',
          decisionExplanation:
            'Acknowledging each person’s genuine contribution without favouritism embodies Equity.',
          outcomePoints: [
            'Both contributors publicly thanked.',
            'Conflict resolved; team happiness +11%.',
          ],
          effects: {
            resolveConflict: true,
            happinessDelta: 11,
            stressDelta: -8,
          },
        },
        {
          id: 'investigate_contrib',
          label: 'Investigate Individual Contributions',
          impactPreview: 'Fact-based review (+4 rep, +5 productivity)',
          principleId: 'equity',
          decisionExplanation:
            'Checking actual work logs before deciding ensures an objective, fair outcome.',
          outcomePoints: [
            'Contribution records reviewed.',
            'Conflict resolved; reputation +4, productivity +5%.',
          ],
          effects: {
            resolveConflict: true,
            reputationDelta: 4,
            productivityDelta: 5,
          },
        },
        {
          id: 'credit_team',
          label: 'Give Credit to the Whole Team',
          impactPreview: 'Builds unity (+12 happiness across department)',
          principleId: 'esprit_de_corps',
          decisionExplanation:
            'Highlighting collective success rather than individual rivalry nurtures Esprit de Corps.',
          outcomePoints: [
            'Team-wide celebration shared.',
            'Department happiness +12%, conflict resolved.',
          ],
          effects: {
            resolveConflict: true,
            scope: 'department',
            happinessDelta: 12,
          },
        },
        {
          id: 'mgr_decides',
          label: 'Let the Department Manager Decide',
          impactPreview: 'Empowers dept lead (+4 dept productivity)',
          principleId: 'authority_responsibility',
          decisionExplanation:
            'Allowing the direct department manager to resolve team disputes reinforces Authority & Responsibility.',
          outcomePoints: [
            'Manager mediated the dispute.',
            'Conflict resolved; productivity +4%.',
          ],
          effects: {
            resolveConflict: true,
            productivityDelta: 4,
            happinessDelta: 4,
          },
        },
      ],
    }),
  },

  {
    id: 'manager_abusing_authority',
    cooldownDays: 4,
    getWeight: (c) => (c.present.some((e) => e.isManager) ? 1.5 : 0.4),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'manager_abusing_authority',
      category: 'Leadership & Teamwork',
      difficulty: 'Critical',
      sentiment: 'Negative',
      title: `Department Manager Abusing Authority`,
      description: `Staff report that ${c.managerEmp.name} is micromanaging every detail and using harsh language during check-ins.`,
      primaryPrincipleId: 'authority_responsibility',
      secondaryPrincipleId: 'equity',
      principleExplanation:
        'True authority carries responsibility for treating subordinates fairly and respectfully—never abusing power.',
      employeeId: c.managerEmp.id,
      department: c.managerEmp.department,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'investigate_complaint',
          label: 'Investigate the Complaint Fairly',
          impactPreview: 'Restores trust (+8 dept happiness, +4 rep)',
          principleId: 'equity',
          decisionExplanation:
            'Hearing employees fairly without shielding managers from accountability upholds Equity.',
          outcomePoints: [
            'Impartial review conducted.',
            'Department happiness +8%, reputation +4.',
          ],
          effects: {
            scope: 'department',
            happinessDelta: 8,
            reputationDelta: 4,
          },
        },
        {
          id: 'leadership_training',
          label: 'Arrange Leadership Coaching ($500)',
          impactPreview: '-$500 cash, improves manager skill (+10 dept prod)',
          cost: 500,
          principleId: 'authority_responsibility',
          decisionExplanation:
            'Training managers to pair authority with supportive accountability builds healthier leadership.',
          outcomePoints: [
            'Leadership workshop completed (-$500).',
            'Department productivity +10%, happiness +9%.',
          ],
          effects: {
            cashDelta: -500,
            scope: 'department',
            productivityDelta: 10,
            happinessDelta: 9,
          },
        },
        {
          id: 'warn_manager',
          label: 'Issue a Formal Conduct Warning',
          impactPreview: 'Enforces standards (+5 rep, manager stress +8)',
          principleId: 'discipline',
          decisionExplanation:
            'Holding managers to the same behavioural standards as everyone else demonstrates Discipline.',
          outcomePoints: [
            `Formal warning issued to ${c.managerEmp.name}.`,
            'Department happiness +6%, reputation +5.',
          ],
          effects: {
            scope: 'department',
            happinessDelta: 6,
            reputationDelta: 5,
          },
        },
        {
          id: 'replace_manager',
          label: 'Replace the Department Manager',
          impactPreview: 'Appoints a peer lead (+12 dept happiness, brief transition)',
          principleId: 'authority_responsibility',
          decisionExplanation:
            'Removing a leader who misuses power proves that Authority & Responsibility requires ethical conduct.',
          outcomePoints: [
            'Department leadership transitioned.',
            'Department happiness +12%, temporary productivity -4%.',
          ],
          effects: {
            replaceDeptManager: true,
            scope: 'department',
            happinessDelta: 12,
            productivityDelta: -4,
          },
        },
      ],
    }),
  },

  {
    id: 'team_refuses_cooperate',
    cooldownDays: 3,
    getWeight: (c) => (c.avgHappiness < 64 ? 2.3 : 1.0),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'team_refuses_cooperate',
      category: 'Leadership & Teamwork',
      difficulty: 'Moderate',
      sentiment: 'Negative',
      title: 'Team Refuses to Cooperate',
      description: `${c.state.departments[c.activeDept].name} teammates are working in isolation and ignoring peer handoff requests.`,
      primaryPrincipleId: 'esprit_de_corps',
      secondaryPrincipleId: 'unity_of_direction',
      principleExplanation:
        'Harmony and shared objectives transform disconnected individuals into a cohesive team.',
      department: c.activeDept,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'team_building',
          label: 'Organise a Team-Building Activity ($350)',
          impactPreview: '-$350 cash, +15 dept happiness, -10 stress',
          cost: 350,
          principleId: 'esprit_de_corps',
          decisionExplanation:
            'Creating space for colleagues to reconnect directly rebuilds Esprit de Corps.',
          outcomePoints: [
            'Team-building session hosted (-$350).',
            'Department happiness +15%, stress -10%.',
          ],
          effects: {
            cashDelta: -350,
            scope: 'department',
            happinessDelta: 15,
            stressDelta: -10,
            resolveConflict: true,
          },
        },
        {
          id: 'shared_targets',
          label: 'Introduce Shared Department Targets',
          impactPreview: 'Aligns everyone under one plan (+10 dept prod)',
          principleId: 'unity_of_direction',
          decisionExplanation:
            'Setting one shared departmental goal gets teammates pulling together—applying Unity of Direction.',
          outcomePoints: [
            'Shared department target set.',
            'Department productivity +10%, happiness +6%.',
          ],
          effects: {
            scope: 'department',
            productivityDelta: 10,
            happinessDelta: 6,
            resolveConflict: true,
          },
        },
        {
          id: 'appoint_leader',
          label: 'Appoint a Clear Team Coordinator',
          impactPreview: 'Establishes accountability (+7 dept prod)',
          principleId: 'authority_responsibility',
          decisionExplanation:
            'Designating one accountable coordinator streamlines handoffs through Authority & Responsibility.',
          outcomePoints: [
            'Team coordinator appointed.',
            'Department productivity +7%.',
          ],
          effects: {
            scope: 'department',
            productivityDelta: 7,
          },
        },
        {
          id: 'individual_talks',
          label: 'Conduct Individual Discussions',
          impactPreview: 'Uncovers root friction (+6 happiness, -6 stress)',
          principleId: 'equity',
          decisionExplanation:
            'Listening privately to each teammate shows fairness (Equity) and uncovers hidden friction.',
          outcomePoints: [
            'Private 1-on-1 discussions completed.',
            'Department happiness +6%, stress -6%.',
          ],
          effects: {
            scope: 'department',
            happinessDelta: 6,
            stressDelta: -6,
          },
        },
      ],
    }),
  },

  {
    id: 'two_managers_conflicting_instructions',
    cooldownDays: 3,
    getWeight: () => 1.5,
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'two_managers_conflicting_instructions',
      category: 'Leadership & Teamwork',
      difficulty: 'Moderate',
      sentiment: 'Negative',
      title: `Two Managers Give Different Instructions`,
      description: `${c.secondaryEmp.name} received contradictory priorities from two supervisors and paused work awaiting clarity.`,
      primaryPrincipleId: 'unity_of_command',
      secondaryPrincipleId: 'scalar_chain',
      principleExplanation:
        'Each employee must receive instructions from only one direct superior (Unity of Command) along a clear Scalar Chain.',
      employeeId: c.secondaryEmp.id,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'clarify_structure',
          label: 'Clarify the Reporting Structure',
          impactPreview: 'Reinforces clean hierarchy (+6 rep, +8 prod)',
          principleId: 'scalar_chain',
          decisionExplanation:
            'Publishing clear lines of authority ensures communication follows the Scalar Chain cleanly.',
          outcomePoints: [
            'Reporting structure clarified.',
            'Productivity +8%, reputation +6.',
          ],
          effects: {
            resolveConflict: true,
            productivityDelta: 8,
            reputationDelta: 6,
            stressDelta: -10,
          },
        },
        {
          id: 'managers_meeting',
          label: 'Arrange a Meeting Between Managers',
          impactPreview: 'Aligns supervisors (+8 happiness across leads)',
          principleId: 'unity_of_direction',
          decisionExplanation:
            'Getting supervisors to align on one shared priority demonstrates Unity of Direction.',
          outcomePoints: [
            'Managers aligned on shared task order.',
            'Team stress -8%, happiness +6%.',
          ],
          effects: {
            resolveConflict: true,
            scope: 'all',
            happinessDelta: 6,
            stressDelta: -8,
          },
        },
        {
          id: 'single_authority',
          label: 'Establish a Single Reporting Authority',
          impactPreview: 'Eliminates dual-boss confusion (+14 productivity)',
          principleId: 'unity_of_command',
          decisionExplanation:
            'Designating one direct supervisor for the employee directly applies Unity of Command.',
          outcomePoints: [
            `${c.secondaryEmp.name} now reports to one direct manager.`,
            'Productivity +14%, stress -12%.',
          ],
          effects: {
            resolveConflict: true,
            productivityDelta: 14,
            stressDelta: -12,
          },
        },
        {
          id: 'let_emp_choose',
          label: 'Let the Employee Choose',
          impactPreview: 'Avoids manager conflict (+10 stress on employee)',
          principleId: 'unity_of_command',
          decisionExplanation:
            'Forcing staff to pick between bosses violates Unity of Command and increases stress.',
          outcomePoints: [
            `${c.secondaryEmp.name} left to guess priority.`,
            'Stress +10%, productivity -5%.',
          ],
          effects: {
            stressDelta: 10,
            productivityDelta: -5,
          },
        },
      ],
    }),
  },

  {
    id: 'manager_takes_credit',
    cooldownDays: 4,
    getWeight: () => 1.3,
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'manager_takes_credit',
      category: 'Leadership & Teamwork',
      difficulty: 'Moderate',
      sentiment: 'Negative',
      title: 'Manager Takes Credit for Employee Work',
      description: `${c.secondaryEmp.name} reports that their manager presented their original analysis as the manager’s own achievement.`,
      primaryPrincipleId: 'equity',
      secondaryPrincipleId: 'authority_responsibility',
      principleExplanation:
        'Leaders must act fairly (Equity) and uphold integrity in how they exercise Authority & Responsibility.',
      employeeId: c.secondaryEmp.id,
      department: c.secondaryEmp.department,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'investigate_credit',
          label: 'Investigate the Matter',
          impactPreview: 'Reviews project authorship fairly (+5 rep)',
          principleId: 'equity',
          decisionExplanation:
            'Investigating objectively ensures credit rests on facts, upholding Equity.',
          outcomePoints: [
            'Project authorship verified.',
            'Company reputation +5, happiness +6%.',
          ],
          effects: {
            happinessDelta: 6,
            reputationDelta: 5,
            resolveConflict: true,
          },
        },
        {
          id: 'public_recognise',
          label: 'Publicly Recognise the Employee',
          impactPreview: 'Restores morale (+16 happiness, +5 productivity)',
          principleId: 'equity',
          secondaryPrincipleId: 'esprit_de_corps',
          decisionExplanation:
            'Giving overdue credit openly demonstrates Equity and builds trust across the team.',
          outcomePoints: [
            `${c.secondaryEmp.name} publicly credited.`,
            'Happiness +16%, productivity +5%.',
          ],
          effects: {
            happinessDelta: 16,
            productivityDelta: 5,
            resolveConflict: true,
          },
        },
        {
          id: 'warn_mgr_credit',
          label: 'Issue a Warning to the Manager',
          impactPreview: 'Sets ethical boundary (+4 rep, reinforces discipline)',
          principleId: 'authority_responsibility',
          secondaryPrincipleId: 'discipline',
          decisionExplanation:
            'Warning a manager who took undue credit reinforces accountable Authority & Responsibility and Discipline.',
          outcomePoints: [
            'Formal warning issued to manager.',
            'Reputation +4, team happiness +8%.',
          ],
          effects: {
            scope: 'department',
            happinessDelta: 8,
            reputationDelta: 4,
            resolveConflict: true,
          },
        },
        {
          id: 'review_reporting',
          label: 'Review the Department Reporting System',
          impactPreview: 'Adds transparent attribution logs (+6 prod)',
          principleId: 'order',
          decisionExplanation:
            'Updating project tracking so contributors are always logged establishes structural Order.',
          outcomePoints: [
            'Contribution tracking added to department workflow.',
            'Department productivity +6%.',
          ],
          effects: {
            scope: 'department',
            productivityDelta: 6,
            resolveConflict: true,
          },
        },
      ],
    }),
  },

  {
    id: 'unhealthy_dept_competition',
    cooldownDays: 4,
    getWeight: (c) => (c.unlockedDepts.length >= 2 ? 1.4 : 0.4),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'unhealthy_dept_competition',
      category: 'Leadership & Teamwork',
      difficulty: 'Moderate',
      sentiment: 'Negative',
      title: 'Department Competition Becomes Unhealthy',
      description:
        'Teams are withholding shared client notes to outscore rival departments on internal metrics.',
      primaryPrincipleId: 'unity_of_direction',
      secondaryPrincipleId: 'esprit_de_corps',
      principleExplanation:
        'Every department must work toward shared company goals (Unity of Direction) in a spirit of cooperation (Esprit de Corps).',
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'shared_company_targets',
          label: 'Introduce Shared Company Targets',
          impactPreview: 'Unifies metrics (+9 office productivity, +4 rep)',
          principleId: 'unity_of_direction',
          decisionExplanation:
            'Replacing siloed rivalry with shared organisational goals applies Unity of Direction.',
          outcomePoints: [
            'Company-wide shared targets launched.',
            'Productivity +9%, reputation +4.',
          ],
          effects: {
            scope: 'all',
            productivityDelta: 9,
            reputationDelta: 4,
            resolveConflict: true,
          },
        },
        {
          id: 'reward_collab',
          label: 'Reward Cross-Team Collaboration ($450)',
          impactPreview: '-$450 cash, +13 happiness across staff',
          cost: 450,
          principleId: 'esprit_de_corps',
          secondaryPrincipleId: 'remuneration',
          decisionExplanation:
            'Incentivising teamwork pairs Remuneration with Esprit de Corps.',
          outcomePoints: [
            'Collaboration bonus pool awarded (-$450).',
            'All staff happiness +13%, stress -6%.',
          ],
          effects: {
            cashDelta: -450,
            scope: 'all',
            happinessDelta: 13,
            stressDelta: -6,
            resolveConflict: true,
          },
        },
        {
          id: 'interdept_meeting',
          label: 'Organise an Interdepartmental Meeting',
          impactPreview: 'Opens information sharing (+7 happiness, +4 prod)',
          principleId: 'esprit_de_corps',
          decisionExplanation:
            'Bringing departments to the same table restores trust and Esprit de Corps.',
          outcomePoints: [
            'Joint department sync held.',
            'Happiness +7%, productivity +4%.',
          ],
          effects: {
            scope: 'all',
            happinessDelta: 7,
            productivityDelta: 4,
            resolveConflict: true,
          },
        },
        {
          id: 'allow_competition',
          label: 'Allow Competition to Continue',
          impactPreview: 'Short push (+3 prod), hurts morale (-9 happiness)',
          principleId: 'subordination_interest',
          decisionExplanation:
            'Letting departmental rivalry override company-wide cooperation violates Subordination of Individual Interest.',
          outcomePoints: [
            'Siloed rivalry continued.',
            'Happiness -9%, stress +8%, reputation -4.',
          ],
          effects: {
            scope: 'all',
            happinessDelta: -9,
            stressDelta: 8,
            reputationDelta: -4,
          },
        },
      ],
    }),
  },

  // =========================================================================
  // C. FINANCE AND RESOURCE MANAGEMENT SITUATIONS (14-18)
  // =========================================================================
  {
    id: 'salary_budget_shortage',
    cooldownDays: 4,
    getWeight: (c) => (c.state.balance < 18000 ? 3.2 : 0.7),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'salary_budget_shortage',
      category: 'Finance & Resources',
      difficulty: 'Critical',
      sentiment: 'Negative',
      title: 'Unexpected Salary Budget Shortage',
      description: `Cash reserves ($${c.state.balance.toLocaleString()}) are tightening ahead of upcoming payroll obligations.`,
      primaryPrincipleId: 'order',
      secondaryPrincipleId: 'subordination_interest',
      principleExplanation:
        'Organising financial resources carefully (Order) and putting long-term company survival first protects jobs.',
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'cut_unnecessary',
          label: 'Reduce Unnecessary Expenses',
          impactPreview: 'Frees +$1,400 cash, slight comfort dip (-4 happiness)',
          principleId: 'order',
          decisionExplanation:
            'Eliminating waste restores financial Order without harming core payroll.',
          outcomePoints: [
            'Non-essential overhead trimmed (+$1,400 saved).',
            'Staff happiness -4%.',
          ],
          effects: {
            cashDelta: 1400,
            scope: 'all',
            happinessDelta: -4,
          },
        },
        {
          id: 'delay_purchases',
          label: 'Delay Non-Essential Purchases',
          impactPreview: 'Preserves +$900 cash, protects morale',
          principleId: 'subordination_interest',
          decisionExplanation:
            'Postponing perks so salaries stay protected puts general company stability above individual wants.',
          outcomePoints: [
            'Discretionary purchases deferred (+$900 cash).',
            'Payroll security preserved.',
          ],
          effects: {
            cashDelta: 900,
          },
        },
        {
          id: 'secure_funding',
          label: 'Secure Short-Term Credit Line (+$4,500)',
          impactPreview: '+$4,500 liquidity, slight reputation caution (-2 rep)',
          principleId: 'centralisation',
          decisionExplanation:
            'Senior leadership stepping in to secure emergency liquidity exercises strategic Centralisation.',
          outcomePoints: [
            'Working capital injected (+$4,500).',
            'Company reputation -2.',
          ],
          effects: {
            cashDelta: 4500,
            reputationDelta: -2,
          },
        },
        {
          id: 'review_budget',
          label: 'Review & Rebalance Business Budget',
          impactPreview: '+$1,100 efficiency savings, +4 productivity',
          principleId: 'order',
          decisionExplanation:
            'Auditing cashflow and reallocating funds methodically establishes financial Order.',
          outcomePoints: [
            'Budget audit uncovered +$1,100 in savings.',
            'Productivity +4%.',
          ],
          effects: {
            cashDelta: 1100,
            scope: 'all',
            productivityDelta: 4,
          },
        },
      ],
    }),
  },

  {
    id: 'dept_requests_equipment',
    cooldownDays: 4,
    getWeight: (c) =>
      c.state.departments[c.activeDept].computerLevel < 3 ? 1.5 : 0.4,
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'dept_requests_equipment',
      category: 'Finance & Resources',
      difficulty: 'Moderate',
      sentiment: 'Neutral',
      title: 'Department Requests Expensive Equipment',
      description: `${c.state.departments[c.activeDept].name} requests upgraded workstations to eliminate slowdowns on heavy deliverables.`,
      primaryPrincipleId: 'order',
      secondaryPrincipleId: 'centralisation',
      principleExplanation:
        'Providing the right tools (Order) while balancing capital approval (Centralisation) keeps teams productive and solvent.',
      department: c.activeDept,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'approve_purchase',
          label: 'Approve Full Equipment Upgrade ($2,400)',
          impactPreview: '-$2,400 cash, upgrades dept PCs (+12 productivity)',
          cost: 2400,
          principleId: 'order',
          decisionExplanation:
            'Equipping workers with reliable tools puts material resources in proper Order and accelerates execution.',
          outcomePoints: [
            'Equipment upgraded (-$2,400).',
            'Department PC tier increased; productivity +12%, happiness +8%.',
          ],
          effects: {
            cashDelta: -2400,
            upgradeDeptComputers: true,
            scope: 'department',
            productivityDelta: 12,
            happinessDelta: 8,
          },
        },
        {
          id: 'gradual_purchase',
          label: 'Purchase Equipment Gradually ($1,000)',
          impactPreview: '-$1,000 cash, +6 productivity without straining budget',
          cost: 1000,
          principleId: 'centralisation',
          secondaryPrincipleId: 'order',
          decisionExplanation:
            'Phasing capital purchases balances central budget control (Centralisation) with steady workspace improvements (Order).',
          outcomePoints: [
            'First batch of hardware delivered (-$1,000).',
            'Department productivity +6%, happiness +4%.',
          ],
          effects: {
            cashDelta: -1000,
            scope: 'department',
            productivityDelta: 6,
            happinessDelta: 4,
          },
        },
        {
          id: 'repair_existing',
          label: 'Service & Repair Existing Computers ($350)',
          impactPreview: '-$350 cash, restores baseline performance',
          cost: 350,
          principleId: 'order',
          decisionExplanation:
            'Maintaining existing assets keeps equipment in working Order at minimal cost.',
          outcomePoints: [
            'Existing machines tuned up (-$350).',
            'Department productivity +3%.',
          ],
          effects: {
            cashDelta: -350,
            repairAllDesks: true,
            scope: 'department',
            productivityDelta: 3,
          },
        },
        {
          id: 'reject_equipment',
          label: 'Reject the Request',
          impactPreview: 'Saves cash, frustrates staff (-8 happiness)',
          principleId: 'centralisation',
          decisionExplanation:
            'Tightly withholding capital preserves cash under Centralisation, though outdated gear dampens morale.',
          outcomePoints: [
            'Capital expenditure declined.',
            'Department happiness -8%, productivity -3%.',
          ],
          effects: {
            scope: 'department',
            happinessDelta: -8,
            productivityDelta: -3,
          },
        },
      ],
    }),
  },

  {
    id: 'advance_salary_request',
    cooldownDays: 4,
    getWeight: () => 1.2,
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'advance_salary_request',
      category: 'Finance & Resources',
      difficulty: 'Minor',
      sentiment: 'Neutral',
      title: `Employee Requests an Advance Salary: ${c.primaryEmp.name}`,
      description: `${c.primaryEmp.name} encountered an unexpected medical bill and asks for an advance on next month’s pay.`,
      primaryPrincipleId: 'remuneration',
      secondaryPrincipleId: 'equity',
      principleExplanation:
        'Compassionate, consistent pay policies balance employee support (Equity) with sound Remuneration practices.',
      employeeId: c.primaryEmp.id,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'approve_advance',
          label: 'Approve Full Advance ($900)',
          impactPreview: '-$900 cash flow now, +18 happiness, -12 stress',
          cost: 900,
          principleId: 'equity',
          secondaryPrincipleId: 'remuneration',
          decisionExplanation:
            'Supporting a teammate in a genuine emergency shows kindness and fairness—key elements of Equity.',
          outcomePoints: [
            'Salary advance issued (-$900).',
            `${c.primaryEmp.name} happiness +18%, stress -12%.`,
          ],
          effects: {
            cashDelta: -900,
            happinessDelta: 18,
            stressDelta: -12,
          },
        },
        {
          id: 'partial_advance',
          label: 'Offer a Partial Advance ($450)',
          impactPreview: '-$450 cash, +10 happiness, protects liquidity',
          cost: 450,
          principleId: 'remuneration',
          decisionExplanation:
            'Offering a balanced partial advance supports the worker while keeping company cash orderly.',
          outcomePoints: [
            'Partial advance approved (-$450).',
            `${c.primaryEmp.name} happiness +10%, stress -6%.`,
          ],
          effects: {
            cashDelta: -450,
            happinessDelta: 10,
            stressDelta: -6,
          },
        },
        {
          id: 'review_policy',
          label: 'Establish a Clear Salary Advance Policy',
          impactPreview: 'Sets fair rules for all (+4 rep, +4 happiness)',
          principleId: 'equity',
          decisionExplanation:
            'Creating a transparent policy ensures every employee has equal access without favouritism—applying Equity.',
          outcomePoints: [
            'Fair advance guidelines published.',
            'Reputation +4, happiness +4%.',
          ],
          effects: {
            reputationDelta: 4,
            happinessDelta: 4,
          },
        },
        {
          id: 'reject_advance',
          label: 'Reject the Request',
          impactPreview: 'Protects cash, lowers morale (-12 happiness)',
          principleId: 'discipline',
          decisionExplanation:
            'Sticking strictly to scheduled pay dates maintains rigid financial Discipline, at a cost to goodwill.',
          outcomePoints: [
            'Advance declined.',
            `${c.primaryEmp.name} happiness -12%, stress +6%.`,
          ],
          effects: {
            happinessDelta: -12,
            stressDelta: 6,
          },
        },
      ],
    }),
  },

  {
    id: 'office_maintenance_expense',
    cooldownDays: 4,
    getWeight: () => 1.3,
    build: () => ({
      id: nextId('evt'),
      situationId: 'office_maintenance_expense',
      category: 'Finance & Resources',
      difficulty: 'Moderate',
      sentiment: 'Negative',
      title: 'Unexpected Office Maintenance Expense',
      description:
        'A leaky HVAC unit near the main hallway needs servicing before it damages carpets and workstations.',
      primaryPrincipleId: 'order',
      secondaryPrincipleId: 'centralisation',
      principleExplanation:
        'Maintaining a safe, functional workplace (Order) while managing repair spending responsibly (Centralisation) prevents bigger losses.',
      triggeredAtMinute: Date.now(),
      options: [
        {
          id: 'immediate_repairs',
          label: 'Approve Immediate Repairs ($850)',
          impactPreview: '-$850 cash, restores comfort (+6 happiness, +2 rep)',
          cost: 850,
          principleId: 'order',
          decisionExplanation:
            'Resolving facility faults promptly protects equipment and maintains workplace Order.',
          outcomePoints: [
            'HVAC repaired immediately (-$850).',
            'Staff happiness +6%, reputation +2.',
          ],
          effects: {
            cashDelta: -850,
            scope: 'all',
            happinessDelta: 6,
            reputationDelta: 2,
          },
        },
        {
          id: 'temp_solution',
          label: 'Arrange a Temporary Fix ($250)',
          impactPreview: '-$250 cash, buys time until weekend',
          cost: 250,
          principleId: 'order',
          decisionExplanation:
            'Containing the leak cheaply restores basic Order while you schedule permanent servicing.',
          outcomePoints: [
            'Temporary containment applied (-$250).',
            'Operations continue.',
          ],
          effects: {
            cashDelta: -250,
          },
        },
        {
          id: 'compare_quotes',
          label: 'Compare Vendor Quotations ($500)',
          impactPreview: '-$500 cash, saves money via structured approval',
          cost: 500,
          principleId: 'centralisation',
          decisionExplanation:
            'Reviewing competitive bids centrally before spending demonstrates disciplined Centralisation.',
          outcomePoints: [
            'Best vendor quote selected (-$500).',
            'Reputation +2.',
          ],
          effects: {
            cashDelta: -500,
            reputationDelta: 2,
          },
        },
        {
          id: 'postpone_repairs',
          label: 'Postpone the Work',
          impactPreview: 'Saves cash now, lowers comfort (-8 happiness, -4 prod)',
          principleId: 'order',
          decisionExplanation:
            'Neglecting physical maintenance erodes workplace Order and distracts employees.',
          outcomePoints: [
            'Repairs delayed.',
            'Office happiness -8%, productivity -4%.',
          ],
          effects: {
            scope: 'all',
            happinessDelta: -8,
            productivityDelta: -4,
          },
        },
      ],
    }),
  },

  {
    id: 'dept_exceeds_budget',
    cooldownDays: 4,
    getWeight: (c) => (c.state.departments.marketing.unlocked ? 1.7 : 1.0),
    build: (c) => {
      const targetDept: DepartmentId = c.state.departments.marketing.unlocked
        ? 'marketing'
        : 'operations';
      return {
        id: nextId('evt'),
        situationId: 'dept_exceeds_budget',
        category: 'Finance & Resources',
        difficulty: 'Moderate',
        sentiment: 'Negative',
        title: `${c.state.departments[targetDept].name} Exceeds Its Budget`,
        description: `Campaign and vendor invoices pushed ${c.state.departments[targetDept].name} 18% above its allocated monthly budget.`,
        primaryPrincipleId: 'authority_responsibility',
        secondaryPrincipleId: 'discipline',
        principleExplanation:
          'Spending authority must come with accountability (Authority & Responsibility) and respect for budget limits (Discipline).',
        department: targetDept,
        triggeredAtMinute: c.state.minuteOfDay,
        options: [
          {
            id: 'investigate_expenses',
            label: 'Investigate the Expenses',
            impactPreview: 'Recovers +$650 overcharges, reinforces accountability',
            principleId: 'authority_responsibility',
            decisionExplanation:
              'Auditing overspending holds department leadership accountable for their financial Authority & Responsibility.',
            outcomePoints: [
              'Vendor overcharges recovered (+$650).',
              'Budget transparency improved.',
            ],
            effects: {
              cashDelta: 650,
              reputationDelta: 2,
            },
          },
          {
            id: 'reduce_spending',
            label: 'Reduce Future Spending',
            impactPreview: '+$800 saved, slight department slowdown (-4 prod)',
            principleId: 'discipline',
            decisionExplanation:
              'Requiring the department to live within tighter caps reinforces financial Discipline.',
            outcomePoints: [
              'Future discretionary spend capped (+$800 saved).',
              'Department productivity -4%.',
            ],
            effects: {
              cashDelta: 800,
              scope: 'department',
              productivityDelta: -4,
            },
          },
          {
            id: 'increase_budget',
            label: 'Increase Department Budget ($900)',
            impactPreview: '-$900 cash, fuels momentum (+6 prod, +6 happiness)',
            cost: 900,
            principleId: 'unity_of_direction',
            decisionExplanation:
              'Backing high-potential campaigns when aligned with growth goals reflects Unity of Direction.',
            outcomePoints: [
              'Budget expanded (-$900).',
              'Department productivity +6%, happiness +6%.',
            ],
            effects: {
              cashDelta: -900,
              scope: 'department',
              productivityDelta: 6,
              happinessDelta: 6,
            },
          },
          {
            id: 'stricter_approvals',
            label: 'Introduce Stricter Approval Procedures',
            impactPreview: 'Centralises spend sign-offs (+4 rep)',
            principleId: 'centralisation',
            secondaryPrincipleId: 'discipline',
            decisionExplanation:
              'Requiring senior sign-off above spend thresholds combines Centralisation with financial Discipline.',
            outcomePoints: [
              'Spend approval thresholds activated.',
              'Company reputation +4.',
            ],
            effects: {
              setCentralization: 'centralized',
              reputationDelta: 4,
            },
          },
        ],
      };
    },
  },

  // =========================================================================
  // D. CLIENT AND BUSINESS SITUATIONS (19-23)
  // =========================================================================
  {
    id: 'client_complains_service',
    cooldownDays: 4,
    getWeight: (c) => (c.state.reputation < 62 ? 2.1 : 1.0),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'client_complains_service',
      category: 'Client & Business',
      difficulty: 'Critical',
      sentiment: 'Negative',
      title: 'Important Client Complains About Service',
      description:
        'A major retainer client expressed frustration about inconsistent communication and quality on recent deliverables.',
      primaryPrincipleId: 'unity_of_direction',
      secondaryPrincipleId: 'authority_responsibility',
      principleExplanation:
        'Resolving client failures requires coordinated action (Unity of Direction) and clear ownership (Authority & Responsibility).',
      department: 'operations',
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'client_meeting',
          label: 'Arrange an Executive Client Meeting',
          impactPreview: 'Shows accountability (+7 reputation, +3 prod)',
          principleId: 'authority_responsibility',
          decisionExplanation:
            'Stepping up personally to listen and own solutions demonstrates Authority & Responsibility.',
          outcomePoints: [
            'Client recovery meeting held.',
            'Company reputation +7.',
          ],
          effects: {
            reputationDelta: 7,
            productivityDelta: 3,
          },
        },
        {
          id: 'support_team',
          label: 'Assign a Dedicated Support Team',
          impactPreview: 'Aligns specialists around client recovery (+6 rep, +10 stress)',
          principleId: 'unity_of_direction',
          secondaryPrincipleId: 'division_of_work',
          decisionExplanation:
            'Uniting specialists around a single recovery plan combines Unity of Direction with Division of Work.',
          outcomePoints: [
            'Dedicated client team mobilised.',
            'Reputation +6, operations stress +10%.',
          ],
          effects: {
            reputationDelta: 6,
            scope: 'department',
            stressDelta: 10,
            spawnTask: { department: 'operations', priority: 'High', rewardOverride: 2400 },
          },
        },
        {
          id: 'offer_compensation',
          label: 'Offer Service Credit ($1,100)',
          impactPreview: '-$1,100 cash, restores goodwill (+8 reputation)',
          cost: 1100,
          principleId: 'equity',
          decisionExplanation:
            'Compensating a client fairly when service fell short reflects Equity and integrity.',
          outcomePoints: [
            'Service credit issued (-$1,100).',
            'Company reputation +8.',
          ],
          effects: {
            cashDelta: -1100,
            reputationDelta: 8,
          },
        },
        {
          id: 'investigate_root',
          label: 'Investigate the Underlying Problem',
          impactPreview: 'Fixes process gaps (+5 prod, +4 rep)',
          principleId: 'order',
          decisionExplanation:
            'Tracing and fixing the broken internal handoff restores process Order.',
          outcomePoints: [
            'Root cause fixed across operations.',
            'Productivity +5%, reputation +4.',
          ],
          effects: {
            scope: 'department',
            productivityDelta: 5,
            reputationDelta: 4,
          },
        },
      ],
    }),
  },

  {
    id: 'competitor_better_product',
    cooldownDays: 4,
    getWeight: () => 1.2,
    build: () => ({
      id: nextId('evt'),
      situationId: 'competitor_better_product',
      category: 'Client & Business',
      difficulty: 'Moderate',
      sentiment: 'Negative',
      title: 'Competitor Launches a Better Product',
      description:
        'A rival firm unveiled an upgraded service offering that is attracting inquiries from your market segment.',
      primaryPrincipleId: 'initiative',
      secondaryPrincipleId: 'unity_of_direction',
      principleExplanation:
        'Responding to competition requires encouraging innovation (Initiative) and aligning teams behind a clear strategy (Unity of Direction).',
      triggeredAtMinute: Date.now(),
      options: [
        {
          id: 'invest_innovation',
          label: 'Invest in Innovation ($1,500)',
          impactPreview: '-$1,500 cash, +9 productivity, +6 reputation',
          cost: 1500,
          principleId: 'initiative',
          decisionExplanation:
            'Funding new features encourages bold Initiative so your company regains its edge.',
          outcomePoints: [
            'R&D innovation sprint funded (-$1,500).',
            'Productivity +9%, company reputation +6.',
          ],
          effects: {
            cashDelta: -1500,
            scope: 'all',
            productivityDelta: 9,
            reputationDelta: 6,
          },
        },
        {
          id: 'improve_marketing',
          label: 'Launch Brand Campaign ($950)',
          impactPreview: '-$950 cash, +7 reputation, spawns growth task',
          cost: 950,
          principleId: 'unity_of_direction',
          decisionExplanation:
            'Rallying messaging around your strengths applies Unity of Direction to protect market share.',
          outcomePoints: [
            'Market positioning campaign launched (-$950).',
            'Reputation +7.',
          ],
          effects: {
            cashDelta: -950,
            reputationDelta: 7,
            spawnTask: { priority: 'High', rewardOverride: 2800 },
          },
        },
        {
          id: 'review_pricing',
          label: 'Review & Sharpen Pricing',
          impactPreview: 'Protects sales volume (+4 rep, slightly tighter margin)',
          principleId: 'centralisation',
          decisionExplanation:
            'Adjusting strategic pricing from senior leadership is a classic Centralisation lever.',
          outcomePoints: [
            'Competitive pricing tier introduced.',
            'Reputation +4.',
          ],
          effects: {
            reputationDelta: 4,
          },
        },
        {
          id: 'focus_existing',
          label: 'Double Down on Existing Customers',
          impactPreview: 'Low cost, builds loyalty (+5 rep, +5 happiness)',
          principleId: 'stability_tenure',
          decisionExplanation:
            'Nurturing loyal relationships creates stability while avoiding reactive overspending.',
          outcomePoints: [
            'Customer retention outreach completed.',
            'Reputation +5, staff happiness +5%.',
          ],
          effects: {
            reputationDelta: 5,
            scope: 'all',
            happinessDelta: 5,
          },
        },
      ],
    }),
  },

  {
    id: 'new_business_opportunity',
    cooldownDays: 3,
    getWeight: (c) => (c.state.reputation >= 52 ? 1.8 : 1.0),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'new_business_opportunity',
      category: 'Client & Business',
      difficulty: 'Moderate',
      sentiment: 'Positive',
      title: 'New Business Opportunity',
      description:
        'A prospective enterprise partner offers a lucrative multi-stage contract if you can commit resources this week.',
      primaryPrincipleId: 'unity_of_direction',
      secondaryPrincipleId: 'division_of_work',
      principleExplanation:
        'Winning big projects depends on matching work to capacity (Division of Work) and aligning delivery (Unity of Direction).',
      department: 'operations',
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'accept_project',
          label: 'Accept the Full Project',
          impactPreview: 'High-reward task (+$4,500 payout), +14 stress',
          principleId: 'unity_of_direction',
          decisionExplanation:
            'Committing the company behind a major growth milestone demonstrates Unity of Direction, though it tests capacity.',
          outcomePoints: [
            'Enterprise project added ($4,500 potential payout).',
            'Operations stress +14%, reputation +4.',
          ],
          effects: {
            spawnTask: { department: 'operations', priority: 'Urgent', urgent: true, rewardOverride: 4500 },
            scope: 'department',
            stressDelta: 14,
            reputationDelta: 4,
            decisionTag: 'pushed_overtime',
          },
        },
        {
          id: 'evaluate_resources',
          label: 'Evaluate Available Resources First',
          impactPreview: 'Balanced scope (+$2,900 task, +4 rep, low stress)',
          principleId: 'division_of_work',
          secondaryPrincipleId: 'order',
          decisionExplanation:
            'Matching project load to real staff capacity applies Division of Work and Order.',
          outcomePoints: [
            'Right-sized deliverable scoped ($2,900 payout).',
            'Reputation +4, minimal stress.',
          ],
          effects: {
            spawnTask: { department: 'operations', priority: 'Medium', rewardOverride: 2900 },
            reputationDelta: 4,
          },
        },
        {
          id: 'negotiate_terms',
          label: 'Negotiate Milestone Terms',
          impactPreview: '+$600 upfront retainer, +$3,200 task, +3 rep',
          principleId: 'authority_responsibility',
          decisionExplanation:
            'Negotiating sustainable payment milestones shows responsible commercial leadership.',
          outcomePoints: [
            'Upfront milestone deposit received (+$600).',
            'Project scheduled ($3,200 completion payout); reputation +3.',
          ],
          effects: {
            cashDelta: 600,
            reputationDelta: 3,
            spawnTask: { department: 'operations', priority: 'High', rewardOverride: 3200 },
          },
        },
        {
          id: 'decline_opp',
          label: 'Decline the Opportunity',
          impactPreview: 'Protects stress (-6 stress), misses revenue',
          principleId: 'subordination_interest',
          decisionExplanation:
            'Passing on work that could overwhelm the team protects overall organisational stability.',
          outcomePoints: [
            'Contract politely declined.',
            'Team stress -6%.',
          ],
          effects: {
            scope: 'all',
            stressDelta: -6,
          },
        },
      ],
    }),
  },

  {
    id: 'client_changes_requirements',
    cooldownDays: 4,
    getWeight: () => 1.3,
    build: () => ({
      id: nextId('evt'),
      situationId: 'client_changes_requirements',
      category: 'Client & Business',
      difficulty: 'Moderate',
      sentiment: 'Neutral',
      title: 'Client Changes Project Requirements',
      description:
        'Midway through execution, a client asks to overhaul key deliverables without changing their original deadline.',
      primaryPrincipleId: 'authority_responsibility',
      secondaryPrincipleId: 'unity_of_direction',
      principleExplanation:
        'Scope changes require clear managerial authority and coordinated adjustment across the team.',
      department: 'operations',
      triggeredAtMinute: Date.now(),
      options: [
        {
          id: 'accept_changes',
          label: 'Accept Changes Immediately',
          impactPreview: '+5 reputation, heavy strain (+14 stress, -6 happiness)',
          principleId: 'subordination_interest',
          decisionExplanation:
            'Absorbing late scope changes pleases the client quickly, though team stress rises.',
          outcomePoints: [
            'Scope changes accepted.',
            'Reputation +5, operations stress +14%, happiness -6%.',
          ],
          effects: {
            reputationDelta: 5,
            scope: 'department',
            stressDelta: 14,
            happinessDelta: -6,
            decisionTag: 'pushed_overtime',
          },
        },
        {
          id: 'negotiate_payment',
          label: 'Negotiate Additional Payment (+$1,300)',
          impactPreview: '+$1,300 fee, fair compensation for extra work',
          principleId: 'remuneration',
          secondaryPrincipleId: 'authority_responsibility',
          decisionExplanation:
            'Charging fairly for added work protects company Remuneration and demonstrates strong commercial authority.',
          outcomePoints: [
            'Change-order fee approved (+$1,300).',
            'Team stress +6%, reputation +2.',
          ],
          effects: {
            cashDelta: 1300,
            reputationDelta: 2,
            scope: 'department',
            stressDelta: 6,
          },
        },
        {
          id: 'revise_deadline',
          label: 'Request a Revised Deadline',
          impactPreview: 'Protects quality (+5 productivity, -5 stress)',
          principleId: 'unity_of_direction',
          decisionExplanation:
            'Resetting the schedule keeps everyone aligned around realistic delivery—applying Unity of Direction.',
          outcomePoints: [
            'Revised timeline agreed.',
            'Operations productivity +5%, stress -5%.',
          ],
          effects: {
            scope: 'department',
            productivityDelta: 5,
            stressDelta: -5,
          },
        },
        {
          id: 'keep_agreement',
          label: 'Keep the Original Agreement',
          impactPreview: 'Upholds contract discipline (-3 rep, protects team)',
          principleId: 'discipline',
          decisionExplanation:
            'Holding both parties to the signed contract reflects mutual Discipline.',
          outcomePoints: [
            'Original scope maintained.',
            'Reputation -3, operations happiness +4%.',
          ],
          effects: {
            reputationDelta: -3,
            scope: 'department',
            happinessDelta: 4,
          },
        },
      ],
    }),
  },

  {
    id: 'project_misses_deadline',
    cooldownDays: 3,
    getWeight: (c) =>
      c.state.tasks.some((t) => t.status === 'overdue') ||
      c.state.recentDecisionTags.includes('poor_discipline')
        ? 2.8
        : 0.9,
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'project_misses_deadline',
      category: 'Client & Business',
      difficulty: 'Critical',
      sentiment: 'Negative',
      title: 'Important Project Misses Its Deadline',
      description: `${c.state.departments[c.activeDept].name} missed a key client milestone, risking a penalty and hurting trust.`,
      primaryPrincipleId: 'discipline',
      secondaryPrincipleId: 'authority_responsibility',
      principleExplanation:
        'Missing deadlines points to gaps in schedule Discipline and managerial Accountability.',
      department: c.activeDept,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'investigate_delay',
          label: 'Investigate the Delay',
          impactPreview: 'Uncovers bottlenecks (+6 productivity, -4 rep)',
          principleId: 'order',
          decisionExplanation:
            'Analysing workflow bottlenecks restores operational Order so delays do not repeat.',
          outcomePoints: [
            'Bottleneck review completed.',
            'Department productivity +6%, reputation -4.',
          ],
          effects: {
            scope: 'department',
            productivityDelta: 6,
            reputationDelta: -4,
          },
        },
        {
          id: 'reassign_resources',
          label: 'Reassign Resources to Finish Fast',
          impactPreview: 'Matches specialists to finish (+8 prod, +6 stress)',
          principleId: 'division_of_work',
          decisionExplanation:
            'Moving skilled staff onto stalled tasks applies Division of Work to recover momentum.',
          outcomePoints: [
            'Specialists reallocated to finish overdue work.',
            'Productivity +8%, stress +6%.',
          ],
          effects: {
            scope: 'department',
            productivityDelta: 8,
            stressDelta: 6,
          },
        },
        {
          id: 'introduce_revised_deadline',
          label: 'Negotiate Revised Deadline (-$400 fee)',
          impactPreview: '-$400 penalty waiver, preserves client trust (-2 rep)',
          cost: 400,
          principleId: 'unity_of_direction',
          decisionExplanation:
            'Realigning client and team expectations restores a clear shared plan (Unity of Direction).',
          outcomePoints: [
            'Revised delivery date agreed (-$400).',
            'Reputation -2, stress -6%.',
          ],
          effects: {
            cashDelta: -400,
            reputationDelta: -2,
            scope: 'department',
            stressDelta: -6,
          },
        },
        {
          id: 'review_pm',
          label: 'Review Project Manager Performance',
          impactPreview: 'Enforces accountability (+5 discipline, -5 rep)',
          principleId: 'authority_responsibility',
          secondaryPrincipleId: 'discipline',
          decisionExplanation:
            'Holding the project lead accountable connects managerial Authority with Responsibility and Discipline.',
          outcomePoints: [
            'Leadership accountability review completed.',
            'Department productivity +5%, reputation -5.',
          ],
          effects: {
            scope: 'department',
            productivityDelta: 5,
            reputationDelta: -5,
          },
        },
      ],
    }),
  },

  // =========================================================================
  // E. ETHICS AND WORKPLACE CULTURE SITUATIONS (24-27)
  // =========================================================================
  {
    id: 'unfair_treatment_report',
    cooldownDays: 4,
    getWeight: (c) => (c.avgHappiness < 65 ? 2.2 : 1.0),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'unfair_treatment_report',
      category: 'Ethics & Culture',
      difficulty: 'Moderate',
      sentiment: 'Negative',
      title: `Employee Reports Unfair Treatment`,
      description: `${c.unhappyEmp.name} claims a supervisor favours certain colleagues for prime assignments and praise.`,
      primaryPrincipleId: 'equity',
      principleExplanation:
        'Equity requires managers to treat every employee with fairness, kindness, and zero favouritism.',
      employeeId: c.unhappyEmp.id,
      department: c.unhappyEmp.department,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'impartial_investigation',
          label: 'Conduct an Impartial Investigation',
          impactPreview: '+12 happiness, +5 reputation, resolves concern',
          principleId: 'equity',
          decisionExplanation:
            'Investigating objectively without taking sides demonstrates core Equity.',
          outcomePoints: [
            'Impartial investigation completed.',
            `${c.unhappyEmp.name} happiness +12%, reputation +5.`,
          ],
          effects: {
            happinessDelta: 12,
            reputationDelta: 5,
            resolveConflict: true,
          },
        },
        {
          id: 'review_records',
          label: 'Audit Performance & Assignment Records',
          impactPreview: 'Ensures objective fairness (+6 dept happiness, +4 prod)',
          principleId: 'equity',
          secondaryPrincipleId: 'order',
          decisionExplanation:
            'Basing decisions on documented records combines Equity with systematic Order.',
          outcomePoints: [
            'Assignment fairness audit completed.',
            'Department happiness +6%, productivity +4%.',
          ],
          effects: {
            scope: 'department',
            happinessDelta: 6,
            productivityDelta: 4,
            resolveConflict: true,
          },
        },
        {
          id: 'confidential_discussion',
          label: 'Arrange a Confidential Discussion',
          impactPreview: 'Supports employee (+10 happiness, -8 stress)',
          principleId: 'equity',
          decisionExplanation:
            'Offering a safe, respectful space to be heard builds trust and Equity.',
          outcomePoints: [
            'Confidential discussion held.',
            `${c.unhappyEmp.name} happiness +10%, stress -8%.`,
          ],
          effects: {
            happinessDelta: 10,
            stressDelta: -8,
          },
        },
        {
          id: 'ignore_unfair',
          label: 'Ignore the Complaint',
          impactPreview: 'Breeds resentment (-18 happiness, -7 reputation)',
          principleId: 'equity',
          decisionExplanation:
            'Dismissing fairness complaints damages trust and violates Equity.',
          outcomePoints: [
            'Complaint dismissed without review.',
            'Happiness -18%, company reputation -7.',
          ],
          effects: {
            scope: 'department',
            happinessDelta: -18,
            reputationDelta: -7,
          },
        },
      ],
    }),
  },

  {
    id: 'confidential_info_leak',
    cooldownDays: 4,
    getWeight: (c) => (!c.state.policies.strictDiscipline ? 1.8 : 0.8),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'confidential_info_leak',
      category: 'Ethics & Culture',
      difficulty: 'Critical',
      sentiment: 'Negative',
      title: `Employee Shares Confidential Information`,
      description: `${c.primaryEmp.name} accidentally attached an internal client pricing sheet in an external email thread.`,
      primaryPrincipleId: 'discipline',
      secondaryPrincipleId: 'authority_responsibility',
      principleExplanation:
        'Protecting sensitive data requires clear security Discipline and accountable oversight.',
      employeeId: c.primaryEmp.id,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'investigate_leak',
          label: 'Investigate Incident & Contain Exposure',
          impactPreview: 'Limits damage (-3 rep instead of severe loss)',
          principleId: 'authority_responsibility',
          decisionExplanation:
            'Taking swift ownership to contain an error reflects responsible leadership.',
          outcomePoints: [
            'External recipients contacted and file recalled.',
            'Reputation impact contained (-3).',
          ],
          effects: {
            reputationDelta: -3,
          },
        },
        {
          id: 'confidentiality_training',
          label: 'Introduce Confidentiality Training ($400)',
          impactPreview: '-$400 cash, +5 rep, prevents repeat mistakes',
          cost: 400,
          principleId: 'discipline',
          decisionExplanation:
            'Training staff on data rules strengthens workplace Discipline constructively.',
          outcomePoints: [
            'Data security workshop delivered (-$400).',
            'Company reputation +5, productivity +3%.',
          ],
          effects: {
            cashDelta: -400,
            reputationDelta: 5,
            scope: 'all',
            productivityDelta: 3,
          },
        },
        {
          id: 'review_permissions',
          label: 'Restrict & Organise Access Permissions',
          impactPreview: 'Locks down files cleanly (+4 rep, Order)',
          principleId: 'order',
          secondaryPrincipleId: 'centralisation',
          decisionExplanation:
            'Organising who can access sensitive files enforces security Order and appropriate Centralisation.',
          outcomePoints: [
            'Role-based file permissions tightened.',
            'Company reputation +4.',
          ],
          effects: {
            reputationDelta: 4,
          },
        },
        {
          id: 'disciplinary_action',
          label: 'Issue Formal Disciplinary Action',
          impactPreview: 'Enforces strict policy (+3 rep, -10 emp happiness)',
          principleId: 'discipline',
          decisionExplanation:
            'Applying clear consequences for policy breaches reinforces Discipline.',
          outcomePoints: [
            'Disciplinary warning logged.',
            'Reputation +3, employee happiness -10%.',
          ],
          effects: {
            reputationDelta: 3,
            happinessDelta: -10,
            setDiscipline: true,
          },
        },
      ],
    }),
  },

  {
    id: 'harassment_complaint',
    cooldownDays: 5,
    getWeight: () => 0.9,
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'harassment_complaint',
      category: 'Ethics & Culture',
      difficulty: 'Critical',
      sentiment: 'Negative',
      title: 'Workplace Harassment Complaint',
      description: `${c.unhappyEmp.name} filed a formal complaint reporting disrespectful and inappropriate remarks in the workplace.`,
      primaryPrincipleId: 'equity',
      secondaryPrincipleId: 'discipline',
      principleExplanation:
        'A respectful workplace demands swift fairness (Equity) and strict enforcement of conduct standards (Discipline).',
      employeeId: c.unhappyEmp.id,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'confidential_investigation',
          label: 'Initiate a Confidential Investigation',
          impactPreview: 'Protects dignity (+6 rep, +8 happiness)',
          principleId: 'equity',
          decisionExplanation:
            'Running a fair, confidential inquiry protects everyone’s rights—core Equity.',
          outcomePoints: [
            'Confidential HR inquiry opened.',
            'Reputation +6, happiness +8%.',
          ],
          effects: {
            reputationDelta: 6,
            happinessDelta: 8,
            resolveConflict: true,
          },
        },
        {
          id: 'employee_support',
          label: 'Provide Immediate Employee Support ($300)',
          impactPreview: '-$300 cash, +14 happiness, -14 stress',
          cost: 300,
          principleId: 'equity',
          secondaryPrincipleId: 'esprit_de_corps',
          decisionExplanation:
            'Supporting a distressed colleague shows genuine care and reinforces a safe culture.',
          outcomePoints: [
            'Support resources provided (-$300).',
            `${c.unhappyEmp.name} happiness +14%, stress -14%.`,
          ],
          effects: {
            cashDelta: -300,
            happinessDelta: 14,
            stressDelta: -14,
          },
        },
        {
          id: 'formal_procedures',
          label: 'Follow Formal Conduct Procedures',
          impactPreview: 'Upholds zero-tolerance rules (+5 rep, +Discipline)',
          principleId: 'discipline',
          decisionExplanation:
            'Enforcing formal workplace conduct rules ensures consistent Discipline.',
          outcomePoints: [
            'Zero-tolerance conduct procedure executed.',
            'Reputation +5, office discipline strengthened.',
          ],
          effects: {
            setDiscipline: true,
            reputationDelta: 5,
            resolveConflict: true,
          },
        },
        {
          id: 'escalate_authority',
          label: 'Escalate Through Scalar Chain to HR Lead',
          impactPreview: 'Routes properly through HR governance (+4 rep)',
          principleId: 'scalar_chain',
          decisionExplanation:
            'Routing serious ethics cases cleanly through proper HR authority follows the Scalar Chain.',
          outcomePoints: [
            'Escalated to HR governance panel.',
            'Company reputation +4.',
          ],
          effects: {
            reputationDelta: 4,
            happinessDelta: 6,
          },
        },
      ],
    }),
  },

  {
    id: 'refuses_unfair_assignment',
    cooldownDays: 3,
    getWeight: () => 1.3,
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'refuses_unfair_assignment',
      category: 'Ethics & Culture',
      difficulty: 'Moderate',
      sentiment: 'Negative',
      title: `Employee Refuses an Unfair Assignment: ${c.primaryEmp.name}`,
      description: `${c.primaryEmp.name} objects to repeatedly receiving clerical tasks outside their specialised role.`,
      primaryPrincipleId: 'division_of_work',
      secondaryPrincipleId: 'equity',
      principleExplanation:
        'Assigning work suited to skills (Division of Work) and distributing chores evenly (Equity) prevents resentment.',
      employeeId: c.primaryEmp.id,
      department: c.primaryEmp.department,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'review_allocation',
          label: 'Review Task Allocation',
          impactPreview: 'Checks fairness (+6 happiness, +4 productivity)',
          principleId: 'equity',
          decisionExplanation:
            'Checking whether routine tasks are being dumped on one person upholds Equity.',
          outcomePoints: [
            'Task allocation history reviewed.',
            `${c.primaryEmp.name} happiness +6%, productivity +4%.`,
          ],
          effects: {
            happinessDelta: 6,
            productivityDelta: 4,
          },
        },
        {
          id: 'redistribute_resp',
          label: 'Redistribute Responsibilities Fairly',
          impactPreview: 'Shares admin work (-12 stress, +10 happiness)',
          principleId: 'division_of_work',
          secondaryPrincipleId: 'equity',
          decisionExplanation:
            'Reassigning duties so specialists focus on core strengths combines Division of Work and Equity.',
          outcomePoints: [
            'Responsibilities rebalanced across team.',
            `${c.primaryEmp.name} stress -12%, happiness +10%.`,
          ],
          effects: {
            redistributeLoad: true,
            stressDelta: -12,
            happinessDelta: 10,
          },
        },
        {
          id: 'clarify_roles',
          label: 'Clarify Written Job Roles',
          impactPreview: 'Eliminates role ambiguity (+6 dept prod)',
          principleId: 'division_of_work',
          decisionExplanation:
            'Defining role boundaries clearly reinforces Division of Work across the team.',
          outcomePoints: [
            'Clear role charters published.',
            'Department productivity +6%.',
          ],
          effects: {
            scope: 'department',
            productivityDelta: 6,
          },
        },
        {
          id: 'discuss_expectations',
          label: 'Discuss Expectations Calmly',
          impactPreview: 'Aligns mutual understanding (+5 happiness, +2 rep)',
          principleId: 'discipline',
          decisionExplanation:
            'Clarifying agreed duties respectfully reinforces mutual Discipline.',
          outcomePoints: [
            'Expectations aligned in 1-on-1.',
            `${c.primaryEmp.name} happiness +5%, reputation +2.`,
          ],
          effects: {
            happinessDelta: 5,
            reputationDelta: 2,
          },
        },
      ],
    }),
  },

  // =========================================================================
  // F. OFFICE OPERATIONS AND UNEXPECTED EVENTS (28-32)
  // =========================================================================
  {
    id: 'internet_outage',
    cooldownDays: 4,
    getWeight: () => 1.2,
    build: () => ({
      id: nextId('evt'),
      situationId: 'internet_outage',
      category: 'Office Operations',
      difficulty: 'Moderate',
      sentiment: 'Negative',
      title: 'Office Internet Suddenly Stops Working',
      description:
        'A regional fibre disruption knocked out the office internet, blocking cloud dashboards and client emails.',
      primaryPrincipleId: 'order',
      secondaryPrincipleId: 'division_of_work',
      principleExplanation:
        'Keeping systems running (Order) and shifting staff to suitable offline work (Division of Work) limits downtime.',
      triggeredAtMinute: Date.now(),
      options: [
        {
          id: 'tech_support',
          label: 'Arrange Emergency Tech Support ($400)',
          impactPreview: '-$400 cash, restores backup router fast',
          cost: 400,
          principleId: 'order',
          decisionExplanation:
            'Bringing in emergency technical repair restores infrastructure Order immediately.',
          outcomePoints: [
            'Backup failover line activated (-$400).',
            'Systems restored with minimal delay.',
          ],
          effects: {
            cashDelta: -400,
            repairAllDesks: true,
          },
        },
        {
          id: 'offline_tasks',
          label: 'Shift Staff to Offline Planning Tasks',
          impactPreview: 'Keeps teams productive (+4 prod, zero cost)',
          principleId: 'division_of_work',
          decisionExplanation:
            'Matching employees to offline tasks suited to their skills keeps Division of Work effective during outages.',
          outcomePoints: [
            'Teams pivoted to offline strategy work.',
            'Productivity +4%, zero cost.',
          ],
          effects: {
            scope: 'all',
            productivityDelta: 4,
          },
        },
        {
          id: 'temp_remote',
          label: 'Allow Temporary Remote Work',
          impactPreview: 'Maintains deadlines (+6 happiness, -3 prod)',
          principleId: 'centralisation',
          decisionExplanation:
            'Granting quick schedule flexibility balances operational continuity with employee trust.',
          outcomePoints: [
            'Temporary remote work approved.',
            'Staff happiness +6%, office productivity -3%.',
          ],
          effects: {
            scope: 'all',
            happinessDelta: 6,
            productivityDelta: -3,
          },
        },
        {
          id: 'wait_outage',
          label: 'Wait for Connection to Return',
          impactPreview: 'Free, wastes work hours (-8 prod, +6 stress)',
          principleId: 'order',
          decisionExplanation:
            'Waiting passively leaves workflows stalled when proactive Order could keep work moving.',
          outcomePoints: [
            'Hours lost waiting for ISP.',
            'Office productivity -8%, stress +6%.',
          ],
          effects: {
            scope: 'all',
            productivityDelta: -8,
            stressDelta: 6,
          },
        },
      ],
    }),
  },

  {
    id: 'fire_safety_inspection',
    cooldownDays: 5,
    getWeight: () => 1.0,
    build: () => ({
      id: nextId('evt'),
      situationId: 'fire_safety_inspection',
      category: 'Office Operations',
      difficulty: 'Moderate',
      sentiment: 'Neutral',
      title: 'Fire Safety Inspection',
      description:
        'A surprise municipal inspection flagged blocked emergency exit signage and expired extinguisher tags.',
      primaryPrincipleId: 'order',
      secondaryPrincipleId: 'discipline',
      principleExplanation:
        'Safe, clear physical spaces (Order) and strict compliance with safety rules (Discipline) protect everyone.',
      triggeredAtMinute: Date.now(),
      options: [
        {
          id: 'resolve_safety_now',
          label: 'Resolve All Issues Immediately ($750)',
          impactPreview: '-$750 cash, passes compliance (+7 reputation)',
          cost: 750,
          principleId: 'order',
          decisionExplanation:
            'Clearing exits and refreshing safety gear puts the entire facility in safe Order.',
          outcomePoints: [
            'All safety citations cleared (-$750).',
            'Company reputation +7.',
          ],
          effects: {
            cashDelta: -750,
            reputationDelta: 7,
          },
        },
        {
          id: 'urgent_maintenance',
          label: 'Schedule Urgent Maintenance ($450)',
          impactPreview: '-$450 cash, +3 reputation',
          cost: 450,
          principleId: 'order',
          decisionExplanation:
            'Booking urgent maintenance corrects hazards systematically.',
          outcomePoints: [
            'Safety maintenance scheduled (-$450).',
            'Reputation +3.',
          ],
          effects: {
            cashDelta: -450,
            reputationDelta: 3,
          },
        },
        {
          id: 'safety_training',
          label: 'Conduct Employee Safety Drill ($250)',
          impactPreview: '-$250 cash, +5 rep, +4 happiness',
          cost: 250,
          principleId: 'discipline',
          decisionExplanation:
            'Drilling emergency protocols builds safety Discipline across every department.',
          outcomePoints: [
            'Office-wide safety drill completed (-$250).',
            'Reputation +5, staff happiness +4%.',
          ],
          effects: {
            cashDelta: -250,
            reputationDelta: 5,
            scope: 'all',
            happinessDelta: 4,
          },
        },
        {
          id: 'delay_safety',
          label: 'Delay Corrective Action',
          impactPreview: 'Risks fine (-8 reputation, -6 happiness)',
          principleId: 'discipline',
          decisionExplanation:
            'Ignoring safety compliance undermines organisational Discipline and invites penalties.',
          outcomePoints: [
            'Safety fix deferred; compliance penalty warning issued.',
            'Reputation -8, staff happiness -6%.',
          ],
          effects: {
            reputationDelta: -8,
            scope: 'all',
            happinessDelta: -6,
          },
        },
      ],
    }),
  },

  {
    id: 'unexpected_power_outage',
    cooldownDays: 5,
    getWeight: () => 1.0,
    build: () => ({
      id: nextId('evt'),
      situationId: 'unexpected_power_outage',
      category: 'Office Operations',
      difficulty: 'Critical',
      sentiment: 'Negative',
      title: 'Unexpected Power Outage',
      description:
        'A grid transformer fault cut electricity across the building right in the middle of an active sprint.',
      primaryPrincipleId: 'order',
      secondaryPrincipleId: 'unity_of_direction',
      principleExplanation:
        'Contingency readiness (Order) and coordinated team adjustments (Unity of Direction) protect critical deliverables.',
      triggeredAtMinute: Date.now(),
      options: [
        {
          id: 'activate_backup',
          label: 'Activate Backup Generator ($600)',
          impactPreview: '-$600 fuel/setup, zero lost progress (+4 rep)',
          cost: 600,
          principleId: 'order',
          decisionExplanation:
            'Deploying backup power keeps workstations operational and preserves physical Order.',
          outcomePoints: [
            'Backup power running (-$600).',
            'Zero downtime; reputation +4.',
          ],
          effects: {
            cashDelta: -600,
            reputationDelta: 4,
          },
        },
        {
          id: 'shift_essential',
          label: 'Shift Essential Work to Battery Laptops',
          impactPreview: 'Protects top priority (+4 prod, +5 stress)',
          principleId: 'unity_of_direction',
          decisionExplanation:
            'Focusing remaining battery capacity on one shared top objective applies Unity of Direction.',
          outcomePoints: [
            'Priority deliverables continued on laptops.',
            'Productivity +4%, stress +5%.',
          ],
          effects: {
            scope: 'all',
            productivityDelta: 4,
            stressDelta: 5,
          },
        },
        {
          id: 'reschedule_deadline',
          label: 'Communicate & Reschedule Deadline',
          impactPreview: 'Transparent client update (-2 rep, -6 stress)',
          principleId: 'scalar_chain',
          decisionExplanation:
            'Updating stakeholders clearly through leadership channels maintains communication integrity.',
          outcomePoints: [
            'Client deadlines updated transparently.',
            'Reputation -2, staff stress -6%.',
          ],
          effects: {
            reputationDelta: -2,
            scope: 'all',
            stressDelta: -6,
          },
        },
        {
          id: 'suspend_ops',
          label: 'Suspend Operations Temporarily',
          impactPreview: 'Sends staff to Break Room (-8 prod, +6 happiness)',
          principleId: 'equity',
          decisionExplanation:
            'Giving staff rest during an uncontrollable outage shows fairness, though daily output slows.',
          outcomePoints: [
            'Work paused safely.',
            'Staff happiness +6%, productivity -8%.',
          ],
          effects: {
            scope: 'all',
            happinessDelta: 6,
            productivityDelta: -8,
          },
        },
      ],
    }),
  },

  {
    id: 'key_emp_calls_sick',
    cooldownDays: 3,
    getWeight: (c) => (c.avgStress > 50 ? 2.2 : 1.1),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'key_emp_calls_sick',
      category: 'Office Operations',
      difficulty: 'Moderate',
      sentiment: 'Negative',
      title: `Important Employee Calls in Sick: ${c.highPerfEmp.name}`,
      description: `${c.highPerfEmp.name} called in sick this morning, leaving urgent ${c.state.departments[c.highPerfEmp.department].name} deliverables unattended.`,
      primaryPrincipleId: 'division_of_work',
      secondaryPrincipleId: 'esprit_de_corps',
      principleExplanation:
        'Cross-training and task redistribution (Division of Work) backed by willing teamwork (Esprit de Corps) prevent single-point failures.',
      employeeId: c.highPerfEmp.id,
      department: c.highPerfEmp.department,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'redistribute_sick',
          label: 'Redistribute Their Tasks',
          impactPreview: 'Balances coverage across department (+4 prod)',
          principleId: 'division_of_work',
          decisionExplanation:
            'Dividing tasks across capable colleagues keeps specialised output moving smoothly.',
          outcomePoints: [
            `${c.highPerfEmp.name} marked absent for recovery.`,
            'Tasks redistributed across team.',
          ],
          effects: {
            markTargetAbsent: true,
            redistributeLoad: true,
            scope: 'department',
            productivityDelta: 4,
          },
        },
        {
          id: 'assign_backup',
          label: 'Assign a Dedicated Backup Employee',
          impactPreview: 'Single backup owner (+5 dept productivity)',
          principleId: 'unity_of_command',
          secondaryPrincipleId: 'order',
          decisionExplanation:
            'Appointing one clear backup owner maintains clear accountability and workflow Order.',
          outcomePoints: [
            'Backup owner assigned cleanly.',
            'Department productivity +5%.',
          ],
          effects: {
            markTargetAbsent: true,
            scope: 'department',
            productivityDelta: 5,
          },
        },
        {
          id: 'adjust_deadline_sick',
          label: 'Adjust the Deliverable Deadline',
          impactPreview: 'Prevents rushing (-2 rep, -6 dept stress)',
          principleId: 'equity',
          decisionExplanation:
            'Adjusting expectations rather than overloading teammates shows fairness (Equity).',
          outcomePoints: [
            'Timeline adjusted.',
            'Reputation -2, department stress -6%.',
          ],
          effects: {
            markTargetAbsent: true,
            reputationDelta: -2,
            scope: 'department',
            stressDelta: -6,
          },
        },
        {
          id: 'voluntary_support',
          label: 'Ask for Voluntary Team Support ($250)',
          impactPreview: '-$250 appreciation stipend, +9 dept happiness',
          cost: 250,
          principleId: 'esprit_de_corps',
          decisionExplanation:
            'Encouraging teammates to rally around an absent colleague strengthens Esprit de Corps.',
          outcomePoints: [
            'Team stepped up together (-$250 stipend).',
            'Department happiness +9%.',
          ],
          effects: {
            markTargetAbsent: true,
            cashDelta: -250,
            scope: 'department',
            happinessDelta: 9,
          },
        },
      ],
    }),
  },

  {
    id: 'meeting_room_double_booked',
    cooldownDays: 4,
    getWeight: () => 1.2,
    build: () => ({
      id: nextId('evt'),
      situationId: 'meeting_room_double_booked',
      category: 'Office Operations',
      difficulty: 'Minor',
      sentiment: 'Neutral',
      title: 'Meeting Room Double-Booked',
      description:
        'Two departments arrived at the Meeting Room at the same time with clients and workshop materials.',
      primaryPrincipleId: 'order',
      secondaryPrincipleId: 'scalar_chain',
      principleExplanation:
        'Shared spaces stay productive when scheduled systematically (Order) and coordinated clearly (Scalar Chain).',
      triggeredAtMinute: Date.now(),
      options: [
        {
          id: 'reorganise_schedule',
          label: 'Reorganise Today’s Schedule',
          impactPreview: 'Prioritises client meeting (+3 rep)',
          principleId: 'order',
          decisionExplanation:
            'Resequencing meetings so the client session goes first restores schedule Order.',
          outcomePoints: [
            'Meetings resequenced smoothly.',
            'Reputation +3.',
          ],
          effects: {
            reputationDelta: 3,
          },
        },
        {
          id: 'assign_other_room',
          label: 'Host One Session in Break Lounge',
          impactPreview: 'Quick spatial fix (+4 happiness)',
          principleId: 'order',
          decisionExplanation:
            'Reallocating an available space resolves crowding promptly.',
          outcomePoints: [
            'Internal workshop moved to lounge.',
            'Happiness +4%.',
          ],
          effects: {
            scope: 'all',
            happinessDelta: 4,
          },
        },
        {
          id: 'move_online',
          label: 'Move One Meeting Online',
          impactPreview: 'Zero delay (+4 productivity)',
          principleId: 'initiative',
          decisionExplanation:
            'Pivoting creatively to a virtual call keeps both sessions on time.',
          outcomePoints: [
            'Team switched smoothly to video call.',
            'Productivity +4%.',
          ],
          effects: {
            scope: 'all',
            productivityDelta: 4,
          },
        },
        {
          id: 'central_booking',
          label: 'Establish a Central Booking System',
          impactPreview: 'Prevents future clashes (+4 rep, +3 prod)',
          principleId: 'scalar_chain',
          secondaryPrincipleId: 'order',
          decisionExplanation:
            'Creating one official booking channel pairs communication clarity (Scalar Chain) with workplace Order.',
          outcomePoints: [
            'Central room calendar launched.',
            'Reputation +4, productivity +3%.',
          ],
          effects: {
            reputationDelta: 4,
            scope: 'all',
            productivityDelta: 3,
          },
        },
      ],
    }),
  },

  // =========================================================================
  // G. GROWTH AND STRATEGIC MANAGEMENT SITUATIONS (33-40)
  // =========================================================================
  {
    id: 'company_receives_investment',
    cooldownDays: 5,
    getWeight: (c) =>
      c.state.reputation >= 56 && c.state.balance >= 24000 ? 2.0 : 0.7,
    build: () => ({
      id: nextId('evt'),
      situationId: 'company_receives_investment',
      category: 'Growth & Strategy',
      difficulty: 'Moderate',
      sentiment: 'Positive',
      title: 'Company Receives Strategic Investment',
      description:
        'Impressed by your operating track record, an angel investor offers $6,000 in growth capital to accelerate expansion.',
      primaryPrincipleId: 'unity_of_direction',
      secondaryPrincipleId: 'centralisation',
      principleExplanation:
        'Deploying growth capital wisely requires unified strategic direction (Unity of Direction) and sound executive oversight (Centralisation).',
      triggeredAtMinute: Date.now(),
      options: [
        {
          id: 'expand_office',
          label: 'Receive & Build Executive Conference Wing',
          impactPreview: '+$6,000 grant, unlocks Conference Area if locked (+6 rep)',
          principleId: 'unity_of_direction',
          decisionExplanation:
            'Investing outside capital into long-term workspace capacity aligns growth under Unity of Direction.',
          outcomePoints: [
            'Investment received (+$6,000) & Conference facility expanded.',
            'Company reputation +6.',
          ],
          effects: {
            cashDelta: 6000,
            expandConference: true,
            reputationDelta: 6,
          },
        },
        {
          id: 'hire_additional',
          label: 'Accept & Hire Fresh Talent (+$4,500 net)',
          impactPreview: '+$6,000 investment, hires 1 specialist immediately',
          principleId: 'division_of_work',
          decisionExplanation:
            'Using capital to expand specialist capacity applies Division of Work to scale output.',
          outcomePoints: [
            'Investment received (+$6,000) and new specialist hired (-$1,500).',
            'Company reputation +4.',
          ],
          effects: {
            cashDelta: 4500,
            hireSupport: true,
            reputationDelta: 4,
            decisionTag: 'hired_staff',
          },
        },
        {
          id: 'invest_tech',
          label: 'Accept & Upgrade Technology (+$3,800 net)',
          impactPreview: '+$6,000 investment, upgrades dept computers',
          principleId: 'order',
          decisionExplanation:
            'Modernising tools with investor capital upgrades workplace Order and efficiency.',
          outcomePoints: [
            'Investment received (+$6,000) & computers upgraded (-$2,200).',
            'Productivity +8%, reputation +4.',
          ],
          effects: {
            cashDelta: 3800,
            upgradeDeptComputers: true,
            scope: 'all',
            productivityDelta: 8,
            reputationDelta: 4,
          },
        },
        {
          id: 'save_reserves',
          label: 'Accept & Reserve Funds for Stability (+$6,000)',
          impactPreview: '+$6,000 cash reserve for future opportunities',
          principleId: 'centralisation',
          decisionExplanation:
            'Holding capital centrally for disciplined strategic timing reflects prudent Centralisation.',
          outcomePoints: [
            'Investment added to company reserves (+$6,000).',
            'Reputation +3.',
          ],
          effects: {
            cashDelta: 6000,
            reputationDelta: 3,
          },
        },
      ],
    }),
  },

  {
    id: 'opening_new_dept',
    cooldownDays: 5,
    getWeight: (c) => (c.lockedDepts.length > 0 && c.state.balance >= 20000 ? 2.0 : 0.6),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'opening_new_dept',
      category: 'Growth & Strategy',
      difficulty: 'Moderate',
      sentiment: 'Positive',
      title: 'Opportunity to Open a New Department',
      description:
        c.lockedDepts.length > 0
          ? `Growing client volume justifies opening your ${c.state.departments[c.lockedDepts[0]].name} wing.`
          : 'New cross-functional demand makes establishing a dedicated Research & Strategy unit attractive.',
      primaryPrincipleId: 'division_of_work',
      secondaryPrincipleId: 'scalar_chain',
      principleExplanation:
        'Creating specialised departments sharpens Division of Work while requiring clear reporting lines (Scalar Chain).',
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'create_dept',
          label:
            c.lockedDepts.length > 0
              ? `Open ${c.state.departments[c.lockedDepts[0]].name} ($4,500 discount)`
              : 'Launch R&D Taskforce ($2,500)',
          impactPreview: 'Unlocks new dept wing / boosts reputation +7',
          cost: c.lockedDepts.length > 0 ? 4500 : 2500,
          principleId: 'division_of_work',
          decisionExplanation:
            'Establishing a dedicated department creates focused expertise—a textbook use of Division of Work.',
          outcomePoints: [
            c.lockedDepts.length > 0
              ? `${c.state.departments[c.lockedDepts[0]].name} unlocked!`
              : 'R&D capability launched.',
            'Reputation +7, productivity +6%.',
          ],
          effects: {
            cashDelta: c.lockedDepts.length > 0 ? -4500 : -2500,
            unlockNextDept: true,
            reputationDelta: 7,
            scope: 'all',
            productivityDelta: 6,
          },
        },
        {
          id: 'hire_mgr_first',
          label: 'Hire Experienced Specialist First ($1,400)',
          impactPreview: '-$1,400 cash, brings experienced leadership onboard',
          cost: 1400,
          principleId: 'scalar_chain',
          secondaryPrincipleId: 'authority_responsibility',
          decisionExplanation:
            'Putting leadership in place before scaling ensures a clear Scalar Chain from day one.',
          outcomePoints: [
            'Experienced specialist onboarded (-$1,400).',
            'Reputation +4.',
          ],
          effects: {
            cashDelta: -1400,
            hireSupport: true,
            reputationDelta: 4,
          },
        },
        {
          id: 'outsource_work',
          label: 'Outsource Overflow Temporarily ($800)',
          impactPreview: '-$800 cash, spawns high-value deliverable',
          cost: 800,
          principleId: 'order',
          decisionExplanation:
            'Using external partners temporarily keeps internal staffing orderly.',
          outcomePoints: [
            'External specialist partner engaged (-$800).',
            'Reputation +2.',
          ],
          effects: {
            cashDelta: -800,
            reputationDelta: 2,
          },
        },
        {
          id: 'delay_expansion',
          label: 'Delay Expansion Until Reserves Grow',
          impactPreview: 'Preserves cash, keeps current teams focused',
          principleId: 'centralisation',
          decisionExplanation:
            'Holding back expansion to protect financial stability reflects disciplined Centralisation.',
          outcomePoints: [
            'Expansion deferred safely.',
            'Cash reserves preserved.',
          ],
          effects: {},
        },
      ],
    }),
  },

  {
    id: 'emp_wants_manager_role',
    cooldownDays: 4,
    getWeight: (c) => (c.present.some((e) => !e.isManager && e.experience >= 40) ? 1.5 : 0.7),
    build: (c) => {
      const aspirant =
        c.present.find((e) => !e.isManager && e.experience >= 40) ?? c.primaryEmp;
      return {
        id: nextId('evt'),
        situationId: 'emp_wants_manager_role',
        category: 'Growth & Strategy',
        difficulty: 'Minor',
        sentiment: 'Positive',
        title: `Employee Wants to Become a Manager: ${aspirant.name}`,
        description: `${aspirant.name} expressed ambition to step up into a Department Manager role and lead projects.`,
        primaryPrincipleId: 'initiative',
        secondaryPrincipleId: 'authority_responsibility',
        principleExplanation:
          'Ambition shows Initiative, while leadership requires matching Authority & Responsibility.',
        employeeId: aspirant.id,
        department: aspirant.department,
        triggeredAtMinute: c.state.minuteOfDay,
        options: [
          {
            id: 'promote_mgr',
            label: 'Promote to Department Manager',
            impactPreview: '+$450/mo salary, +16 happiness, leads team',
            principleId: 'authority_responsibility',
            decisionExplanation:
              'Granting formal leadership authority paired with department accountability applies Authority & Responsibility.',
            outcomePoints: [
              `${aspirant.name} appointed Department Manager (+$450/mo).`,
              'Happiness +16%, leadership boosted.',
            ],
            effects: {
              promoteTarget: true,
              salaryDelta: 450,
              happinessDelta: 16,
            },
          },
          {
            id: 'leadership_track',
            label: 'Provide Leadership Training ($450)',
            impactPreview: '-$450 cash, +10 productivity, prepares for promotion',
            cost: 450,
            principleId: 'initiative',
            decisionExplanation:
              'Channeling ambition into structured leadership training nurtures Initiative sustainably.',
            outcomePoints: [
              'Leadership track funded (-$450).',
              `${aspirant.name} productivity +10%, happiness +10%.`,
            ],
            effects: {
              cashDelta: -450,
              productivityDelta: 10,
              happinessDelta: 10,
            },
          },
          {
            id: 'temp_lead',
            label: 'Assign Temporary Project Lead Role',
            impactPreview: 'Tests readiness (+8 happiness, +6 productivity)',
            principleId: 'initiative',
            secondaryPrincipleId: 'authority_responsibility',
            decisionExplanation:
              'Offering a trial project lead role rewards Initiative while verifying readiness for Authority & Responsibility.',
            outcomePoints: [
              `${aspirant.name} leading current sprint.`,
              'Happiness +8%, productivity +6%.',
            ],
            effects: {
              happinessDelta: 8,
              productivityDelta: 6,
            },
          },
          {
            id: 'reject_mgr',
            label: 'Reject the Request',
            impactPreview: 'Keeps current hierarchy (-9 happiness)',
            principleId: 'scalar_chain',
            decisionExplanation:
              'Preserving the existing hierarchy protects stability, though turning down ambition reduces motivation.',
            outcomePoints: [
              'Leadership roster unchanged.',
              `${aspirant.name} happiness -9%.`,
            ],
            effects: {
              happinessDelta: -9,
            },
          },
        ],
      };
    },
  },

  {
    id: 'reputation_declines',
    cooldownDays: 4,
    getWeight: (c) => (c.state.reputation < 55 ? 2.6 : 0.6),
    build: () => ({
      id: nextId('evt'),
      situationId: 'reputation_declines',
      category: 'Growth & Strategy',
      difficulty: 'Critical',
      sentiment: 'Negative',
      title: 'Company Reputation Declines',
      description:
        'Recent client reviews cited uneven delivery quality, causing a dip in public brand trust.',
      primaryPrincipleId: 'unity_of_direction',
      secondaryPrincipleId: 'discipline',
      principleExplanation:
        'Rebuilding brand trust demands unified quality standards (Unity of Direction) and consistent follow-through (Discipline).',
      triggeredAtMinute: Date.now(),
      options: [
        {
          id: 'improve_quality',
          label: 'Launch Quality Assurance Initiative ($500)',
          impactPreview: '-$500 cash, +9 reputation, +6 productivity',
          cost: 500,
          principleId: 'unity_of_direction',
          decisionExplanation:
            'Aligning every department around strict quality checklists demonstrates Unity of Direction.',
          outcomePoints: [
            'QA standards deployed (-$500).',
            'Reputation +9, office productivity +6%.',
          ],
          effects: {
            cashDelta: -500,
            reputationDelta: 9,
            scope: 'all',
            productivityDelta: 6,
          },
        },
        {
          id: 'staff_training_rep',
          label: 'Introduce Client-Care Training ($450)',
          impactPreview: '-$450 cash, +7 reputation, +5 happiness',
          cost: 450,
          principleId: 'discipline',
          decisionExplanation:
            'Training teams in consistent client standards reinforces professional Discipline.',
          outcomePoints: [
            'Service training completed (-$450).',
            'Reputation +7, staff happiness +5%.',
          ],
          effects: {
            cashDelta: -450,
            reputationDelta: 7,
            scope: 'all',
            happinessDelta: 5,
          },
        },
        {
          id: 'address_concerns',
          label: 'Personally Address Major Clients',
          impactPreview: '+6 reputation via direct executive outreach',
          principleId: 'authority_responsibility',
          decisionExplanation:
            'Taking personal accountability with key clients reflects Authority & Responsibility.',
          outcomePoints: [
            'Executive outreach restored key client confidence.',
            'Company reputation +6.',
          ],
          effects: {
            reputationDelta: 6,
          },
        },
        {
          id: 'review_dept_perf',
          label: 'Review Departmental Performance',
          impactPreview: 'Identifies weak links (+5 prod, +4 rep)',
          principleId: 'order',
          decisionExplanation:
            'Measuring department performance systematically restores operational Order.',
          outcomePoints: [
            'Department KPI audit finished.',
            'Productivity +5%, reputation +4.',
          ],
          effects: {
            scope: 'all',
            productivityDelta: 5,
            reputationDelta: 4,
          },
        },
      ],
    }),
  },

  {
    id: 'introduce_automation',
    cooldownDays: 4,
    getWeight: (c) => (c.state.balance >= 20000 ? 1.5 : 0.7),
    build: () => ({
      id: nextId('evt'),
      situationId: 'introduce_automation',
      category: 'Growth & Strategy',
      difficulty: 'Moderate',
      sentiment: 'Positive',
      title: 'Opportunity to Introduce Automation',
      description:
        'A workflow automation suite can eliminate repetitive data entry across Operations and HR.',
      primaryPrincipleId: 'initiative',
      secondaryPrincipleId: 'division_of_work',
      principleExplanation:
        'Adopting modern tools rewards Initiative and lets skilled employees focus on higher-value specialised work (Division of Work).',
      triggeredAtMinute: Date.now(),
      options: [
        {
          id: 'invest_automation',
          label: 'Invest in Full Automation ($1,800)',
          impactPreview: '-$1,800 cash, +12 office productivity, +5 rep',
          cost: 1800,
          principleId: 'initiative',
          secondaryPrincipleId: 'order',
          decisionExplanation:
            'Embracing smarter tooling champions Initiative and streamlines workflow Order.',
          outcomePoints: [
            'Automation software deployed (-$1,800).',
            'All staff productivity +12%, reputation +5.',
          ],
          effects: {
            cashDelta: -1800,
            scope: 'all',
            productivityDelta: 12,
            reputationDelta: 5,
          },
        },
        {
          id: 'pilot_automation',
          label: 'Run a Controlled Pilot ($700)',
          impactPreview: '-$700 cash, +8 operations productivity',
          cost: 700,
          principleId: 'division_of_work',
          decisionExplanation:
            'Testing automation on repetitive work frees specialists for complex tasks—enhancing Division of Work.',
          outcomePoints: [
            'Operations automation pilot launched (-$700).',
            'Operations productivity +8%, stress -5%.',
          ],
          effects: {
            cashDelta: -700,
            scope: 'department',
            productivityDelta: 8,
            stressDelta: -5,
          },
        },
        {
          id: 'train_staff_tech',
          label: 'Train Employees on Digital Tools ($450)',
          impactPreview: '-$450 cash, +6 productivity, +8 happiness',
          cost: 450,
          principleId: 'stability_tenure',
          decisionExplanation:
            'Upskilling staff instead of leaving them behind builds confidence and Stability of Tenure.',
          outcomePoints: [
            'Digital upskilling completed (-$450).',
            'Productivity +6%, happiness +8%.',
          ],
          effects: {
            cashDelta: -450,
            scope: 'all',
            productivityDelta: 6,
            happinessDelta: 8,
          },
        },
        {
          id: 'keep_manual',
          label: 'Continue with Existing Process',
          impactPreview: 'Saves cash, misses efficiency gains (-2 rep)',
          principleId: 'centralisation',
          decisionExplanation:
            'Resisting change keeps familiar routines intact, though competitors may pull ahead.',
          outcomePoints: [
            'Manual workflows retained.',
            'Reputation -2.',
          ],
          effects: {
            reputationDelta: -2,
          },
        },
      ],
    }),
  },

  {
    id: 'rapid_growth_pressure',
    cooldownDays: 4,
    getWeight: (c) => (c.state.tasks.length >= 6 || c.state.reputation >= 60 ? 1.8 : 0.8),
    build: () => ({
      id: nextId('evt'),
      situationId: 'rapid_growth_pressure',
      category: 'Growth & Strategy',
      difficulty: 'Moderate',
      sentiment: 'Positive',
      title: 'Company Faces Rapid Growth',
      description:
        'Incoming client orders are outpacing current team capacity—a welcome problem that requires smart scaling.',
      primaryPrincipleId: 'division_of_work',
      secondaryPrincipleId: 'authority_responsibility',
      principleExplanation:
        'Scaling cleanly requires dividing tasks among more specialists (Division of Work) and delegating authority (Authority & Responsibility).',
      triggeredAtMinute: Date.now(),
      options: [
        {
          id: 'recruit_growth',
          label: 'Recruit More Employees ($1,300)',
          impactPreview: '-$1,300 cash, adds new specialist & capacity',
          cost: 1300,
          principleId: 'division_of_work',
          decisionExplanation:
            'Expanding headcount divides growing workload across dedicated specialists.',
          outcomePoints: [
            'New specialist hired (-$1,300).',
            'Team stress -8%, reputation +4.',
          ],
          effects: {
            cashDelta: -1300,
            hireSupport: true,
            scope: 'all',
            stressDelta: -8,
            reputationDelta: 4,
            decisionTag: 'hired_staff',
          },
        },
        {
          id: 'improve_processes',
          label: 'Streamline Existing Processes ($500)',
          impactPreview: '-$500 cash, +9 productivity across office',
          cost: 500,
          principleId: 'order',
          decisionExplanation:
            'Eliminating workflow friction increases capacity through better operational Order.',
          outcomePoints: [
            'Process bottlenecks removed (-$500).',
            'Productivity +9%.',
          ],
          effects: {
            cashDelta: -500,
            scope: 'all',
            productivityDelta: 9,
          },
        },
        {
          id: 'delegate_growth',
          label: 'Delegate Responsibilities to Dept Leads',
          impactPreview: 'Decentralises daily execution (+6 prod, +5 hap)',
          principleId: 'authority_responsibility',
          secondaryPrincipleId: 'centralisation',
          decisionExplanation:
            'Empowering department managers pairs Authority & Responsibility with smart Decentralisation.',
          outcomePoints: [
            'Routine decisions delegated to department leads.',
            'Productivity +6%, happiness +5%.',
          ],
          effects: {
            setCentralization: 'decentralized',
            scope: 'all',
            productivityDelta: 6,
            happinessDelta: 5,
          },
        },
        {
          id: 'limit_projects',
          label: 'Limit New Project Acceptance',
          impactPreview: 'Protects quality (-10 stress, +3 rep)',
          principleId: 'unity_of_direction',
          decisionExplanation:
            'Focusing only on sustainable work preserves quality and team balance.',
          outcomePoints: [
            'Intake paced to match capacity.',
            'Staff stress -10%, reputation +3.',
          ],
          effects: {
            scope: 'all',
            stressDelta: -10,
            reputationDelta: 3,
          },
        },
      ],
    }),
  },

  {
    id: 'team_outing_request',
    cooldownDays: 4,
    getWeight: (c) => (c.avgHappiness >= 60 ? 1.7 : 1.0),
    build: () => ({
      id: nextId('evt'),
      situationId: 'team_outing_request',
      category: 'Growth & Strategy',
      difficulty: 'Minor',
      sentiment: 'Positive',
      title: 'Employees Request a Team Outing',
      description:
        'Staff proposed an organised team social to celebrate recent milestones and strengthen cross-department friendships.',
      primaryPrincipleId: 'esprit_de_corps',
      principleExplanation:
        'Investing in shared camaraderie builds trust, loyalty, and Esprit de Corps.',
      triggeredAtMinute: Date.now(),
      options: [
        {
          id: 'approve_outing',
          label: 'Approve Full Team Outing ($850)',
          impactPreview: '-$850 cash, +18 happiness, -14 stress, +4 rep',
          cost: 850,
          principleId: 'esprit_de_corps',
          decisionExplanation:
            'Sponsoring a full team outing strongly fosters unity, belonging, and Esprit de Corps.',
          outcomePoints: [
            'Team outing sponsored (-$850).',
            'All staff happiness +18%, stress -14%, reputation +4.',
          ],
          effects: {
            cashDelta: -850,
            scope: 'all',
            happinessDelta: 18,
            stressDelta: -14,
            reputationDelta: 4,
          },
        },
        {
          id: 'low_budget_event',
          label: 'Arrange a Low-Budget Lunch ($350)',
          impactPreview: '-$350 cash, +11 happiness, -8 stress',
          cost: 350,
          principleId: 'esprit_de_corps',
          decisionExplanation:
            'Hosting a budget-conscious gathering still celebrates teamwork while respecting company finances.',
          outcomePoints: [
            'Team lunch hosted (-$350).',
            'All staff happiness +11%, stress -8%.',
          ],
          effects: {
            cashDelta: -350,
            scope: 'all',
            happinessDelta: 11,
            stressDelta: -8,
          },
        },
        {
          id: 'in_office_activity',
          label: 'Organise In-Office Game Hour',
          impactPreview: 'Free morale boost (+8 happiness, -6 stress)',
          principleId: 'esprit_de_corps',
          decisionExplanation:
            'Using the Break Room for a lively team activity nurtures Esprit de Corps at zero cost.',
          outcomePoints: [
            'In-office break room social held.',
            'All staff happiness +8%, stress -6%.',
          ],
          effects: {
            scope: 'all',
            happinessDelta: 8,
            stressDelta: -6,
          },
        },
        {
          id: 'postpone_outing',
          label: 'Postpone Until Next Quarter',
          impactPreview: 'Saves cash, slight disappointment (-6 happiness)',
          principleId: 'subordination_interest',
          decisionExplanation:
            'Deferring social events during busy periods prioritises deadlines over leisure.',
          outcomePoints: [
            'Outing postponed.',
            'All staff happiness -6%.',
          ],
          effects: {
            scope: 'all',
            happinessDelta: -6,
          },
        },
      ],
    }),
  },

  {
    id: 'founder_managers_disagree',
    cooldownDays: 4,
    getWeight: (c) =>
      c.state.policies.centralization === 'centralized' ? 2.2 : 1.0,
    build: () => ({
      id: nextId('evt'),
      situationId: 'founder_managers_disagree',
      category: 'Growth & Strategy',
      difficulty: 'Moderate',
      sentiment: 'Neutral',
      title: 'Senior Leadership and Managers Disagree on Control',
      description:
        'Department managers ask for greater day-to-day autonomy, while senior leadership prefers central oversight.',
      primaryPrincipleId: 'centralisation',
      secondaryPrincipleId: 'scalar_chain',
      principleExplanation:
        'Finding the right degree of Centralisation vs. delegation along the Scalar Chain keeps an organisation agile and aligned.',
      triggeredAtMinute: Date.now(),
      options: [
        {
          id: 'keep_centralised',
          label: 'Keep Key Decisions Centralised',
          impactPreview: 'Tight control (+3 rep, -6 manager happiness)',
          principleId: 'centralisation',
          decisionExplanation:
            'Retaining decisions at the top reflects strong Centralisation, though managers may feel constrained.',
          outcomePoints: [
            'Centralised policy maintained.',
            'Reputation +3, happiness -6%.',
          ],
          effects: {
            setCentralization: 'centralized',
            reputationDelta: 3,
            scope: 'all',
            happinessDelta: -6,
          },
        },
        {
          id: 'delegate_routine',
          label: 'Delegate Routine Decisions to Managers',
          impactPreview: 'Decentralises ops (+8 prod, +10 happiness)',
          principleId: 'centralisation',
          secondaryPrincipleId: 'authority_responsibility',
          decisionExplanation:
            'Delegating routine choices gives managers room to lead—demonstrating balanced Decentralisation and Authority.',
          outcomePoints: [
            'Routine authority delegated to department leads.',
            'Productivity +8%, happiness +10%.',
          ],
          effects: {
            setCentralization: 'decentralized',
            scope: 'all',
            productivityDelta: 8,
            happinessDelta: 10,
          },
        },
        {
          id: 'approval_limits',
          label: 'Establish Clear Approval Limits',
          impactPreview: 'Balanced governance (+6 prod, +5 rep)',
          principleId: 'scalar_chain',
          secondaryPrincipleId: 'centralisation',
          decisionExplanation:
            'Setting clear thresholds for who decides what blends Centralisation with a transparent Scalar Chain.',
          outcomePoints: [
            'Balanced approval matrix established.',
            'Productivity +6%, reputation +5.',
          ],
          effects: {
            setCentralization: 'balanced',
            scope: 'all',
            productivityDelta: 6,
            reputationDelta: 5,
          },
        },
        {
          id: 'mgmt_meeting',
          label: 'Conduct a Joint Management Alignment Meeting',
          impactPreview: 'Builds consensus (+7 happiness, +3 rep)',
          principleId: 'esprit_de_corps',
          decisionExplanation:
            'Resolving governance differences openly strengthens leadership unity (Esprit de Corps).',
          outcomePoints: [
            'Leadership alignment session held.',
            'Happiness +7%, reputation +3.',
          ],
          effects: {
            scope: 'all',
            happinessDelta: 7,
            reputationDelta: 3,
          },
        },
      ],
    }),
  },

  // =========================================================================
  // ADDITIONAL REALISTIC VARIETY SITUATIONS (TO REACH 40 TOTAL)
  // =========================================================================
  {
    id: 'employee_overload_classic',
    cooldownDays: 3,
    getWeight: (c) => (c.stressedEmp.workload >= 60 ? 2.4 : 1.0),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'employee_overload_classic',
      category: 'Employee Management',
      difficulty: 'Moderate',
      sentiment: 'Negative',
      title: `Workstation Overload: ${c.stressedEmp.name}`,
      description: `${c.stressedEmp.name} is juggling overlapping tasks (${Math.round(c.stressedEmp.workload)}% workload) and accuracy is starting to slip.`,
      primaryPrincipleId: 'division_of_work',
      secondaryPrincipleId: 'equity',
      principleExplanation:
        'Work should be divided according to capacity (Division of Work) and balanced fairly (Equity).',
      employeeId: c.stressedEmp.id,
      department: c.stressedEmp.department,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'redistribute_tasks',
          label: 'Redistribute Tasks to Teammates',
          impactPreview: 'Moves workload (-24 stress, +4 productivity)',
          principleId: 'division_of_work',
          decisionExplanation:
            'Moving tasks to teammates with spare capacity applies Division of Work effectively.',
          outcomePoints: [
            `${c.stressedEmp.name} workload -25%, stress -24%.`,
            'Work shared across department.',
          ],
          effects: {
            redistributeLoad: true,
            stressDelta: -24,
            workloadDelta: -25,
            productivityDelta: 4,
          },
        },
        {
          id: 'send_break',
          label: 'Allow Recovery Break in Lounge',
          impactPreview: '-18 stress, +10 happiness',
          principleId: 'equity',
          decisionExplanation:
            'Allowing an overloaded worker time to recover demonstrates fair care (Equity).',
          outcomePoints: [
            `${c.stressedEmp.name} sent to Break Room.`,
            'Stress -18%, happiness +10%.',
          ],
          effects: {
            sendOnBreak: true,
            stressDelta: -18,
            happinessDelta: 10,
          },
        },
        {
          id: 'extend_deadline',
          label: 'Extend Internal Task Deadline',
          impactPreview: '-12 stress, -2 rep',
          principleId: 'unity_of_direction',
          decisionExplanation:
            'Adjusting timelines aligns expectations with sustainable output.',
          outcomePoints: [
            'Task deadline extended.',
            'Stress -12%, reputation -2.',
          ],
          effects: {
            stressDelta: -12,
            reputationDelta: -2,
          },
        },
      ],
    }),
  },

  {
    id: 'equipment_breakdown_desk',
    cooldownDays: 3,
    getWeight: (c) => (c.brokenDeskId ? 1.5 : 0.4),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'equipment_breakdown_desk',
      category: 'Office Operations',
      difficulty: 'Minor',
      sentiment: 'Negative',
      title: 'Workstation Hardware Breakdown',
      description:
        'A workstation monitor and dock shorted out mid-day, interrupting desk tasks.',
      primaryPrincipleId: 'order',
      principleExplanation:
        'Order ensures tools and workstations stay functional and employees sit in the right place.',
      deskId: c.brokenDeskId,
      employeeId: c.primaryEmp.id,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'repair_desk_now',
          label: 'Emergency IT Repair ($350)',
          impactPreview: '-$350 cash, restores workstation immediately',
          cost: 350,
          principleId: 'order',
          decisionExplanation:
            'Repairing faulty equipment immediately restores material Order.',
          outcomePoints: [
            'Workstation repaired (-$350).',
            'Full desk productivity restored.',
          ],
          effects: {
            cashDelta: -350,
            repairAllDesks: true,
          },
        },
        {
          id: 'swap_desk',
          label: 'Move Employee to Spare Desk',
          impactPreview: 'Zero cost, keeps work flowing',
          principleId: 'order',
          decisionExplanation:
            'Placing staff at a working station keeps people and tools aligned (Order).',
          outcomePoints: [
            'Employee relocated to operational desk.',
          ],
          effects: {
            productivityDelta: 2,
          },
        },
      ],
    }),
  },

  {
    id: 'employee_recognition_milestone',
    cooldownDays: 4,
    getWeight: (c) => (c.avgProductivity >= 68 && c.avgHappiness >= 65 ? 2.2 : 0.6),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'employee_recognition_milestone',
      category: 'Employee Management',
      difficulty: 'Minor',
      sentiment: 'Positive',
      title: `Outstanding Milestone by ${c.highPerfEmp.name}`,
      description: `${c.highPerfEmp.name} completed a streak of flawless deliverables ahead of schedule, earning client praise.`,
      primaryPrincipleId: 'remuneration',
      secondaryPrincipleId: 'esprit_de_corps',
      principleExplanation:
        'Celebrating and rewarding excellence reinforces Remuneration and inspires team pride (Esprit de Corps).',
      employeeId: c.highPerfEmp.id,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'spot_bonus_rec',
          label: 'Award Spot Recognition Bonus ($400)',
          impactPreview: '-$400 cash, +16 happiness, +5 productivity',
          cost: 400,
          principleId: 'remuneration',
          decisionExplanation:
            'Rewarding top work with a merit bonus directly applies Remuneration.',
          outcomePoints: [
            'Spot bonus paid (-$400).',
            `${c.highPerfEmp.name} happiness +16%, productivity +5%.`,
          ],
          effects: {
            cashDelta: -400,
            happinessDelta: 16,
            productivityDelta: 5,
          },
        },
        {
          id: 'all_hands_praise',
          label: 'Celebrate at Company Standup',
          impactPreview: 'Free morale lift (+8 office happiness, +3 rep)',
          principleId: 'esprit_de_corps',
          decisionExplanation:
            'Publicly celebrating peer excellence strengthens pride and Esprit de Corps.',
          outcomePoints: [
            'Achievement celebrated across the floor.',
            'Office happiness +8%, reputation +3.',
          ],
          effects: {
            scope: 'all',
            happinessDelta: 8,
            reputationDelta: 3,
          },
        },
      ],
    }),
  },

  {
    id: 'personal_vs_company_priority',
    cooldownDays: 4,
    getWeight: () => 1.1,
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'personal_vs_company_priority',
      category: 'Ethics & Culture',
      difficulty: 'Minor',
      sentiment: 'Neutral',
      title: `Personal Preference vs. Team Deadline`,
      description: `${c.primaryEmp.name} asked to leave an urgent team deliverable to pursue an unrelated personal preference task.`,
      primaryPrincipleId: 'subordination_interest',
      principleExplanation:
        'Organisational goals must take precedence over conflicting individual preferences.',
      employeeId: c.primaryEmp.id,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'stay_on_team_goal',
          label: 'Keep Focus on Team Deliverable',
          impactPreview: 'Protects deadline (+5 rep, +5 productivity)',
          principleId: 'subordination_interest',
          decisionExplanation:
            'Keeping the team’s shared commitment ahead of individual preference applies Subordination of Individual Interest.',
          outcomePoints: [
            'Priority deliverable protected.',
            'Reputation +5, productivity +5%.',
          ],
          effects: {
            reputationDelta: 5,
            productivityDelta: 5,
          },
        },
        {
          id: 'allow_after_sprint',
          label: 'Allow Personal Project After Milestone',
          impactPreview: 'Balances both (+8 happiness, +3 rep)',
          principleId: 'initiative',
          secondaryPrincipleId: 'subordination_interest',
          decisionExplanation:
            'Protecting the company deadline first while rewarding Initiative afterward balances both interests.',
          outcomePoints: [
            'Milestone finished first, personal idea scheduled later.',
            'Happiness +8%, reputation +3.',
          ],
          effects: {
            happinessDelta: 8,
            reputationDelta: 3,
          },
        },
      ],
    }),
  },

  {
    id: 'scalar_bypass_escalation',
    cooldownDays: 4,
    getWeight: () => 1.2,
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'scalar_bypass_escalation',
      category: 'Leadership & Teamwork',
      difficulty: 'Minor',
      sentiment: 'Neutral',
      title: 'Bypassed Department Reporting Line',
      description: `Several staff bypassed ${c.managerEmp.name} directly on routine approvals, leaving the manager uninformed.`,
      primaryPrincipleId: 'scalar_chain',
      principleExplanation:
        'Clear communication lines from leadership through department managers keep everyone coordinated (Scalar Chain).',
      employeeId: c.managerEmp.id,
      department: c.managerEmp.department,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'reinforce_scalar',
          label: 'Clarify the Scalar Chain Channel',
          impactPreview: 'Restores clear escalation (+5 rep, +5 prod)',
          principleId: 'scalar_chain',
          decisionExplanation:
            'Routing updates through department managers respects the Scalar Chain while keeping leaders informed.',
          outcomePoints: [
            'Clear escalation path communicated.',
            'Reputation +5, productivity +5%.',
          ],
          effects: {
            reputationDelta: 5,
            scope: 'department',
            productivityDelta: 5,
          },
        },
        {
          id: 'gangplank_bridge',
          label: 'Allow Direct Peer Coordination with CC',
          impactPreview: 'Fast teamwork (+7 prod, keeps managers informed)',
          principleId: 'esprit_de_corps',
          secondaryPrincipleId: 'scalar_chain',
          decisionExplanation:
            'Fayol’s "Gangplank" allows fast horizontal teamwork as long as supervisors stay informed.',
          outcomePoints: [
            'Direct peer coordination approved with manager visibility.',
            'Department productivity +7%, happiness +5%.',
          ],
          effects: {
            scope: 'department',
            productivityDelta: 7,
            happinessDelta: 5,
          },
        },
      ],
    }),
  },

  {
    id: 'cross_dept_showcase',
    cooldownDays: 4,
    getWeight: (c) => (c.avgHappiness >= 66 ? 1.8 : 0.7),
    build: () => ({
      id: nextId('evt'),
      situationId: 'cross_dept_showcase',
      category: 'Leadership & Teamwork',
      difficulty: 'Minor',
      sentiment: 'Positive',
      title: 'Cross-Department Collaboration Showcase',
      description:
        'Teams want to share lessons learned across departments in a 20-minute Friday showcase.',
      primaryPrincipleId: 'esprit_de_corps',
      secondaryPrincipleId: 'unity_of_direction',
      principleExplanation:
        'Sharing wins across teams strengthens unity (Esprit de Corps) and keeps everyone aligned (Unity of Direction).',
      triggeredAtMinute: Date.now(),
      options: [
        {
          id: 'host_showcase',
          label: 'Host Showcase with Refreshments ($250)',
          impactPreview: '-$250 cash, +12 office happiness, +4 rep',
          cost: 250,
          principleId: 'esprit_de_corps',
          decisionExplanation:
            'Celebrating cross-team work together nurtures Esprit de Corps across the company.',
          outcomePoints: [
            'Company showcase hosted (-$250).',
            'All staff happiness +12%, reputation +4.',
          ],
          effects: {
            cashDelta: -250,
            scope: 'all',
            happinessDelta: 12,
            reputationDelta: 4,
          },
        },
        {
          id: 'align_next_goals',
          label: 'Use Showcase to Align Next Week’s Goals',
          impactPreview: 'Zero cost, +7 office productivity',
          principleId: 'unity_of_direction',
          decisionExplanation:
            'Connecting teams around next week’s shared priorities applies Unity of Direction.',
          outcomePoints: [
            'Shared weekly priorities confirmed.',
            'All staff productivity +7%.',
          ],
          effects: {
            scope: 'all',
            productivityDelta: 7,
          },
        },
      ],
    }),
  },

  {
    id: 'urgent_client_rush',
    cooldownDays: 3,
    getWeight: () => 1.5,
    build: () => ({
      id: nextId('evt'),
      situationId: 'urgent_client_rush',
      category: 'Client & Business',
      difficulty: 'Moderate',
      sentiment: 'Neutral',
      title: 'Urgent Client Deliverable',
      description:
        'A flagship client needs a rush turnaround before 6:00 PM with a $4,200 payout if delivered on time.',
      primaryPrincipleId: 'division_of_work',
      secondaryPrincipleId: 'subordination_interest',
      principleExplanation:
        'Matching specialists to urgent work (Division of Work) helps the company capture high-value deadlines.',
      department: 'operations',
      triggeredAtMinute: Date.now(),
      options: [
        {
          id: 'swarm_project',
          label: 'Prioritise & Swarm Project',
          impactPreview: 'Spawns urgent task (+$4,200 payout, +6 rep, +8 stress)',
          principleId: 'division_of_work',
          decisionExplanation:
            'Assigning specialists with matching skills to the urgent deliverable demonstrates Division of Work.',
          outcomePoints: [
            'Rush project initiated (+$4,200 potential payout).',
            'Company reputation +6, operations stress +8%.',
          ],
          effects: {
            reputationDelta: 6,
            scope: 'department',
            stressDelta: 8,
            spawnTask: { department: 'operations', priority: 'Urgent', urgent: true, rewardOverride: 4200 },
          },
        },
        {
          id: 'rush_stipend',
          label: 'Approve Rush Stipend ($500)',
          impactPreview: '-$500 cash, +8 productivity, spawns rush task',
          cost: 500,
          principleId: 'remuneration',
          decisionExplanation:
            'Offering a fair rush bonus rewards extra effort (Remuneration) during tight deadlines.',
          outcomePoints: [
            'Rush stipend paid (-$500).',
            'Operations productivity +8%, urgent task added.',
          ],
          effects: {
            cashDelta: -500,
            scope: 'department',
            productivityDelta: 8,
            spawnTask: { department: 'operations', priority: 'Urgent', urgent: true, rewardOverride: 4200 },
          },
        },
        {
          id: 'standard_timeline',
          label: 'Negotiate Standard Timeline',
          impactPreview: 'Lower stress, $2,400 standard project (+2 rep)',
          principleId: 'subordination_interest',
          decisionExplanation:
            'Protecting team sustainability ahead of a risky rush request balances long-term interests.',
          outcomePoints: [
            'Standard client deliverable added ($2,400 payout).',
            'Company reputation +2.',
          ],
          effects: {
            reputationDelta: 2,
            spawnTask: { department: 'operations', priority: 'Medium', rewardOverride: 2400 },
          },
        },
      ],
    }),
  },

  {
    id: 'salary_review_merit',
    cooldownDays: 4,
    getWeight: (c) => (c.highPerfEmp.experience >= 45 ? 1.4 : 0.7),
    build: (c) => ({
      id: nextId('evt'),
      situationId: 'salary_review_merit',
      category: 'Finance & Resources',
      difficulty: 'Minor',
      sentiment: 'Neutral',
      title: `Annual Compensation Review: ${c.highPerfEmp.name}`,
      description: `${c.highPerfEmp.name} requests a scheduled salary review citing rising living costs and strong output.`,
      primaryPrincipleId: 'remuneration',
      principleExplanation:
        'Fair, timely compensation (Remuneration) sustains motivation and prevents unwanted turnover.',
      employeeId: c.highPerfEmp.id,
      triggeredAtMinute: c.state.minuteOfDay,
      options: [
        {
          id: 'approve_raise',
          label: 'Approve Fair Raise (+$350/mo)',
          impactPreview: '+$350/mo salary, +16 happiness, +4 productivity',
          principleId: 'remuneration',
          decisionExplanation:
            'Rewarding strong contribution with fair pay directly demonstrates Remuneration.',
          outcomePoints: [
            `${c.highPerfEmp.name} salary +$350/mo.`,
            'Happiness +16%, productivity +4%.',
          ],
          effects: {
            salaryDelta: 350,
            happinessDelta: 16,
            productivityDelta: 4,
          },
        },
        {
          id: 'merit_bonus',
          label: 'Grant One-Time Merit Bonus ($550)',
          impactPreview: '-$550 cash, +12 happiness, keeps fixed cost steady',
          cost: 550,
          principleId: 'remuneration',
          decisionExplanation:
            'Using a lump-sum bonus rewards merit while keeping fixed monthly payroll controlled.',
          outcomePoints: [
            'Merit bonus paid (-$550).',
            `${c.highPerfEmp.name} happiness +12%.`,
          ],
          effects: {
            cashDelta: -550,
            happinessDelta: 12,
          },
        },
        {
          id: 'defer_review',
          label: 'Defer Until Next Quarter',
          impactPreview: 'Saves payroll (-9 happiness)',
          principleId: 'subordination_interest',
          decisionExplanation:
            'Prioritising company reserves over immediate pay raises reflects short-term cost restraint, with a morale trade-off.',
          outcomePoints: [
            'Salary review deferred.',
            `${c.highPerfEmp.name} happiness -9%.`,
          ],
          effects: {
            happinessDelta: -9,
            decisionTag: 'denied_pay',
          },
        },
      ],
    }),
  },
];
