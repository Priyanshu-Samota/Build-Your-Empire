import { useCallback, useEffect, useRef, useState } from 'react';
import { DailyReportModal } from './components/DailyReportModal';
import { EmployeeDrawer } from './components/EmployeeDrawer';
import { EventModal } from './components/EventModal';
import { DockTab, ManagementDock } from './components/ManagementDock';
import { MasteryReportModal } from './components/MasteryReportModal';
import { OfficeCanvas } from './components/OfficeCanvas';
import { PrincipleAppliedModal } from './components/PrincipleAppliedModal';
import { SettingsModal } from './components/SettingsModal';
import { TitleOverlay } from './components/TitleOverlay';
import { ToastFeed } from './components/ToastFeed';
import { TopHud } from './components/TopHud';
import {
  createEmptyPrincipleLogs,
  createInitialGameState,
  nextId,
} from './data/initialData';
import {
  adjustSalaryAction,
  appointManagerAction,
  assignTaskAction,
  buyExtraDeskAction,
  finalizeWorkday,
  hireCandidateAction,
  organizeTeamHuddleAction,
  reassignDepartmentAction,
  redistributeWorkloadAction,
  repairDeskAction,
  resolveEventOptionAction,
  rewardEmployeeAction,
  sendOnBreakAction,
  setCentralizationPolicyAction,
  setDepartmentGoalAction,
  SimFeedback,
  startNextDay,
  stepMinute,
  stepMotion,
  terminateEmployeeAction,
  toggleDisciplinePolicyAction,
  trainEmployeeAction,
  unlockDepartmentAction,
  upgradeComputersAction,
  upgradeFacilityAction,
} from './engine/simulation';
import {
  DepartmentGoal,
  DepartmentId,
  GameState,
  SimulationSpeed,
  ToastNotification,
} from './types/game';
import { sound } from './utils/sound';

const STORAGE_KEY = 'build_your_empire_save_v1';

function loadSavedState(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !Array.isArray(parsed.employees) || !parsed.departments) return null;
    return {
      ...parsed,
      principleLogs: parsed.principleLogs ?? createEmptyPrincipleLogs(),
      dailyPrincipleExamples: (parsed.dailyPrincipleExamples ?? []).map((item) => ({
        principleId: item.principleId,
        situationTitle: item.situationTitle ?? 'Office Management Action',
        decisionLabel: item.decisionLabel ?? item.example,
        example: item.example,
      })),
      recentSituationIds: parsed.recentSituationIds ?? [],
      situationLastSeenDay: parsed.situationLastSeenDay ?? {},
      recentDecisionTags: parsed.recentDecisionTags ?? [],
      lastCriticalEventDay: parsed.lastCriticalEventDay ?? 0,
      showMasteryReport: false,
      appliedPrinciplePopup: null,
      resumeSpeedAfterPopup: null,
    };
  } catch {
    return null;
  }
}

export default function App() {
  const savedSnapshot = useRef<GameState | null>(loadSavedState());
  const [gameState, setGameState] = useState<GameState>(() => createInitialGameState());
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [dockTab, setDockTab] = useState<DockTab>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  const stateRef = useRef(gameState);
  stateRef.current = gameState;

  const pushFeedback = useCallback((feedback: SimFeedback) => {
    if (feedback.toasts.length === 0) return;
    const now = Date.now();
    const added: ToastNotification[] = feedback.toasts.map((t) => ({
      ...t,
      id: nextId('toast'),
      createdAt: now,
    }));
    setToasts((prev) => [...prev, ...added].slice(-3));
  }, []);

  // Auto-dismiss toasts after 4.5s
  useEffect(() => {
    if (toasts.length === 0) return;
    const timer = setInterval(() => {
      const now = Date.now();
      setToasts((prev) => prev.filter((t) => now - t.createdAt < 4500));
    }, 500);
    return () => clearInterval(timer);
  }, [toasts.length]);

  // Sync audio manager
  useEffect(() => {
    sound.enabled = gameState.soundEnabled;
    sound.volume = gameState.soundVolume;
  }, [gameState.soundEnabled, gameState.soundVolume]);

  // 60fps smooth character animation loop + virtual clock accumulator
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let minuteAccumulator = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;

      const cur = stateRef.current;
      if (cur.started && !cur.showDailyReport && cur.speed > 0) {
        const minuteInterval = cur.speed === 1 ? 0.28 : cur.speed === 2 ? 0.14 : 0.075;
        minuteAccumulator += dt;

        const shouldStepMinute = minuteAccumulator >= minuteInterval;
        if (shouldStepMinute) {
          minuteAccumulator -= minuteInterval;
        }

        const feedback: SimFeedback = { toasts: [] };
        setGameState((prev) => {
          if (!prev.started || prev.showDailyReport || prev.speed === 0) return prev;
          const movedEmployees = stepMotion(prev.employees, dt, prev.speed);
          let next: GameState = { ...prev, employees: movedEmployees };
          if (shouldStepMinute) {
            next = stepMinute(next, feedback);
          }
          return next;
        });
        if (feedback.toasts.length > 0) {
          pushFeedback(feedback);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [pushFeedback]);

  // Periodic auto-save every 20 seconds while playing
  useEffect(() => {
    if (!gameState.started) return;
    const id = setInterval(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stateRef.current));
        savedSnapshot.current = stateRef.current;
      } catch {
        // Ignore storage quota errors
      }
    }, 20000);
    return () => clearInterval(id);
  }, [gameState.started]);

  const runAction = useCallback(
    (updater: (prev: GameState, feedback: SimFeedback) => GameState) => {
      const feedback: SimFeedback = { toasts: [] };
      setGameState((prev) => updater(prev, feedback));
      if (feedback.toasts.length > 0) {
        pushFeedback(feedback);
      }
    },
    [pushFeedback]
  );

  const saveNow = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateRef.current));
      savedSnapshot.current = stateRef.current;
      sound.playClick();
      pushFeedback({
        toasts: [
          {
            title: 'Progress Saved',
            message: `Day ${stateRef.current.day} state saved locally.`,
            kind: 'success',
          },
        ],
      });
    } catch {
      pushFeedback({
        toasts: [
          {
            title: 'Save Failed',
            message: 'Browser storage could not be updated.',
            kind: 'warning',
          },
        ],
      });
    }
  }, [pushFeedback]);

  const loadNow = useCallback(() => {
    const loaded = loadSavedState();
    if (!loaded) return;
    setGameState({ ...loaded, started: true });
    setSelectedEmployeeId(null);
    sound.playAssign();
    pushFeedback({
      toasts: [
        {
          title: 'Game Loaded',
          message: `Restored Day ${loaded.day} progress.`,
          kind: 'info',
        },
      ],
    });
  }, [pushFeedback]);

  const resetCampaign = useCallback(() => {
    const fresh = createInitialGameState();
    fresh.started = true;
    setGameState(fresh);
    setSelectedEmployeeId(null);
    setDockTab(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
      savedSnapshot.current = null;
    } catch {
      // ignore
    }
    sound.playClick();
  }, []);

  const selectedEmployee = gameState.employees.find((e) => e.id === selectedEmployeeId) ?? null;

  return (
    <div className="w-screen h-screen flex flex-col bg-slate-100 overflow-hidden">
      {/* Top Management HUD */}
      <TopHud
        gameState={gameState}
        onSetSpeed={(speed: SimulationSpeed) => {
          sound.playClick();
          setGameState((prev) => ({ ...prev, speed }));
        }}
        onEndDayNow={() => runAction((prev, fb) => finalizeWorkday(prev, fb))}
        onTeamHuddle={() => runAction((prev, fb) => organizeTeamHuddleAction(prev, fb))}
        onSaveGame={saveNow}
        onToggleSound={() =>
          setGameState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
        }
        onOpenSettings={() => setShowSettings(true)}
      />

      {/* Main Interactive Viewport */}
      <div className="relative flex-1 flex overflow-hidden">
        <div className="relative flex-1 h-full overflow-hidden">
          <OfficeCanvas
            gameState={gameState}
            selectedEmployeeId={selectedEmployeeId}
            onSelectEmployee={(id) => {
              if (id) sound.playClick();
              setSelectedEmployeeId(id);
            }}
            onClickLockedRoom={(roomId) => {
              sound.playClick();
              if (roomId === 'finance' || roomId === 'marketing') {
                setDockTab('departments');
              } else {
                setDockTab('upgrades');
              }
            }}
            onRepairDesk={(deskId) => runAction((prev, fb) => repairDeskAction(prev, deskId, fb))}
          />

          {/* Floating Dock & Slide-Over Management Panels */}
          <ManagementDock
            activeTab={dockTab}
            onChangeTab={(tab) => {
              sound.playClick();
              setDockTab(tab);
            }}
            gameState={gameState}
            onSelectEmployee={(id) => {
              setSelectedEmployeeId(id);
            }}
            onHireCandidate={(candId, deptId) =>
              runAction((prev, fb) => hireCandidateAction(prev, candId, deptId, fb))
            }
            onAssignTask={(taskId, empId) =>
              runAction((prev, fb) => assignTaskAction(prev, taskId, empId, fb))
            }
            onUnlockDept={(deptId: DepartmentId) =>
              runAction((prev, fb) => unlockDepartmentAction(prev, deptId, fb))
            }
            onBuyExtraDesk={(deptId: DepartmentId) =>
              runAction((prev, fb) => buyExtraDeskAction(prev, deptId, fb))
            }
            onUpgradeComputers={(deptId: DepartmentId) =>
              runAction((prev, fb) => upgradeComputersAction(prev, deptId, fb))
            }
            onUpgradeFacility={(fac) =>
              runAction((prev, fb) => upgradeFacilityAction(prev, fac, fb))
            }
            onSetDeptGoal={(deptId: DepartmentId, goal: DepartmentGoal) =>
              runAction((prev, fb) => setDepartmentGoalAction(prev, deptId, goal, fb))
            }
            onSetCentralization={(mode) =>
              runAction((prev, fb) => setCentralizationPolicyAction(prev, mode, fb))
            }
            onToggleDiscipline={() =>
              runAction((prev, fb) => toggleDisciplinePolicyAction(prev, fb))
            }
            onOpenMasteryReport={() => {
              sound.playClick();
              setGameState((prev) => ({ ...prev, showMasteryReport: true }));
            }}
          />

          {/* Dynamic Workplace Situation Card */}
          {gameState.activeEvent && !gameState.showDailyReport && (
            <EventModal
              event={gameState.activeEvent}
              onSelectOption={(optId) =>
                runAction((prev, fb) => resolveEventOptionAction(prev, optId, fb))
              }
            />
          )}

          {/* Post-Decision Management Principle Applied Pop-up */}
          {gameState.appliedPrinciplePopup && !gameState.showDailyReport && (
            <PrincipleAppliedModal
              popup={gameState.appliedPrinciplePopup}
              onContinue={() => {
                sound.playClick();
                setGameState((prev) => ({
                  ...prev,
                  appliedPrinciplePopup: null,
                  speed: prev.resumeSpeedAfterPopup ?? 1,
                  resumeSpeedAfterPopup: null,
                }));
              }}
            />
          )}
        </div>

        {/* Selected Employee Interactive Profile Drawer */}
        {selectedEmployee && (
          <EmployeeDrawer
            employee={selectedEmployee}
            gameState={gameState}
            onClose={() => setSelectedEmployeeId(null)}
            onAdjustSalary={(empId, delta) =>
              runAction((prev, fb) => adjustSalaryAction(prev, empId, delta, fb))
            }
            onAssignTask={(taskId, empId) =>
              runAction((prev, fb) => assignTaskAction(prev, taskId, empId, fb))
            }
            onReassignDept={(empId, deptId) =>
              runAction((prev, fb) => reassignDepartmentAction(prev, empId, deptId, fb))
            }
            onAppointManager={(empId) =>
              runAction((prev, fb) => appointManagerAction(prev, empId, fb))
            }
            onTrain={(empId) => runAction((prev, fb) => trainEmployeeAction(prev, empId, fb))}
            onReward={(empId) => runAction((prev, fb) => rewardEmployeeAction(prev, empId, fb))}
            onSendBreak={(empId) => runAction((prev, fb) => sendOnBreakAction(prev, empId, fb))}
            onRedistribute={(empId) =>
              runAction((prev, fb) => redistributeWorkloadAction(prev, empId, fb))
            }
            onTerminate={(empId) =>
              runAction((prev, fb) => terminateEmployeeAction(prev, empId, fb))
            }
          />
        )}
      </div>

      {/* Contextual Notifications */}
      <ToastFeed
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />

      {/* End-of-Day 6:00 PM Report */}
      {gameState.showDailyReport && gameState.lastReport && (
        <DailyReportModal
          report={gameState.lastReport}
          gameState={gameState}
          onOpenMasteryReport={() => {
            sound.playClick();
            setGameState((prev) => ({ ...prev, showMasteryReport: true }));
          }}
          onNextDay={() => {
            sound.playAssign();
            setGameState((prev) => {
              const next = startNextDay(prev);
              try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
                savedSnapshot.current = next;
              } catch {
                // ignore
              }
              return next;
            });
          }}
        />
      )}

      {/* Fayol's Principles Mastery Report Modal */}
      {gameState.showMasteryReport && (
        <MasteryReportModal
          gameState={gameState}
          onClose={() => {
            sound.playClick();
            setGameState((prev) => ({ ...prev, showMasteryReport: false }));
          }}
        />
      )}

      {/* Settings & Persistence Modal */}
      {showSettings && (
        <SettingsModal
          gameState={gameState}
          hasSavedData={Boolean(savedSnapshot.current)}
          onClose={() => setShowSettings(false)}
          onSave={saveNow}
          onLoad={loadNow}
          onReset={resetCampaign}
          onChangeVolume={(vol) => setGameState((prev) => ({ ...prev, soundVolume: vol }))}
          onToggleSound={() =>
            setGameState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
          }
          onRenameCompany={(companyName) =>
            setGameState((prev) => ({ ...prev, companyName }))
          }
        />
      )}

      {/* Start / Continue Overlay */}
      {!gameState.started && (
        <TitleOverlay
          hasSavedGame={Boolean(savedSnapshot.current)}
          savedDay={savedSnapshot.current?.day}
          savedBalance={savedSnapshot.current?.balance}
          onStartNew={() => {
            const fresh = createInitialGameState();
            fresh.started = true;
            setGameState(fresh);
            sound.playLevelUp();
          }}
          onContinue={loadNow}
        />
      )}
    </div>
  );
}
