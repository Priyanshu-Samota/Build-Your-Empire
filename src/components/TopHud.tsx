import React from 'react';
import {
  FastForward,
  Pause,
  Play,
  Save,
  Settings,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LEVEL_DEFINITIONS } from '../data/initialData';
import { GameState, SimulationSpeed } from '../types/game';

interface TopHudProps {
  gameState: GameState;
  onSetSpeed: (speed: SimulationSpeed) => void;
  onEndDayNow: () => void;
  onTeamHuddle: () => void;
  onSaveGame: () => void;
  onToggleSound: () => void;
  onOpenSettings: () => void;
}

export function formatClock(minuteOfDay: number): string {
  const clamped = Math.min(1080, Math.max(540, Math.floor(minuteOfDay)));
  const h24 = Math.floor(clamped / 60);
  const mins = clamped % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 > 12 ? h24 - 12 : h24;
  return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${suffix}`;
}

export const TopHud: React.FC<TopHudProps> = ({
  gameState,
  onSetSpeed,
  onEndDayNow,
  onTeamHuddle,
  onSaveGame,
  onToggleSound,
  onOpenSettings,
}) => {
  const empCount = gameState.employees.length;
  const avgProd = empCount
    ? Math.round(gameState.employees.reduce((s, e) => s + e.productivity, 0) / empCount)
    : 0;
  const avgHap = empCount
    ? Math.round(gameState.employees.reduce((s, e) => s + e.happiness, 0) / empCount)
    : 0;
  const pendingCount = gameState.tasks.filter((t) => t.status !== 'completed').length;
  const dayProgressPct = Math.round(((gameState.minuteOfDay - 540) / 540) * 100);
  const levelName = LEVEL_DEFINITIONS[gameState.companyLevel].title;

  return (
    <header className="bg-white border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-4 z-30 shrink-0">
      {/* Zone 1: Brand & Level */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-display font-bold text-sm">
          BYE
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display font-bold text-base text-slate-900 whitespace-nowrap">
              Build Your Empire
            </h1>
            <span className="text-xs text-slate-500 whitespace-nowrap">
              · Lv {gameState.companyLevel} {levelName}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-mono-tabular font-semibold text-slate-700">
              Day {gameState.day}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular font-semibold text-sky-700">
              {formatClock(gameState.minuteOfDay)}
            </span>
            <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-600 transition-all duration-200"
                style={{ width: `${Math.max(2, Math.min(100, dayProgressPct))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Zone 2: Live Metrics Strip */}
      <div className="flex items-center gap-5 overflow-x-auto py-0.5 text-xs">
        <div>
          <div className="text-slate-500 whitespace-nowrap">Balance</div>
          <div
            className={`font-mono-tabular font-bold text-sm whitespace-nowrap ${
              gameState.balance < 3000 ? 'text-rose-600' : 'text-emerald-700'
            }`}
          >
            ${gameState.balance.toLocaleString()}
          </div>
        </div>
        <div className="h-6 w-px bg-slate-200 shrink-0" />
        <div>
          <div className="text-slate-500 whitespace-nowrap">Staff</div>
          <div className="font-mono-tabular font-bold text-sm text-slate-900 whitespace-nowrap">
            {empCount}
          </div>
        </div>
        <div className="h-6 w-px bg-slate-200 shrink-0" />
        <div>
          <div className="text-slate-500 whitespace-nowrap">Productivity</div>
          <div className="font-mono-tabular font-bold text-sm text-slate-900 whitespace-nowrap">
            {avgProd}%
          </div>
        </div>
        <div className="h-6 w-px bg-slate-200 shrink-0" />
        <div>
          <div className="text-slate-500 whitespace-nowrap">Happiness</div>
          <div
            className={`font-mono-tabular font-bold text-sm whitespace-nowrap ${
              avgHap < 50 ? 'text-amber-600' : 'text-slate-900'
            }`}
          >
            {avgHap}%
          </div>
        </div>
        <div className="h-6 w-px bg-slate-200 shrink-0" />
        <div>
          <div className="text-slate-500 whitespace-nowrap">Reputation</div>
          <div className="font-mono-tabular font-bold text-sm text-slate-900 whitespace-nowrap">
            {Math.round(gameState.reputation)}/100
          </div>
        </div>
        <div className="h-6 w-px bg-slate-200 shrink-0" />
        <div>
          <div className="text-slate-500 whitespace-nowrap">Open Tasks</div>
          <div className="font-mono-tabular font-bold text-sm text-slate-900 whitespace-nowrap">
            {pendingCount}
          </div>
        </div>
      </div>

      {/* Zone 3: Simulation Speed & Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
          <button
            onClick={() => onSetSpeed(gameState.speed === 0 ? 1 : 0)}
            className={`px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
              gameState.speed === 0
                ? 'bg-amber-500 text-white'
                : 'text-slate-700 hover:bg-white'
            }`}
            title={gameState.speed === 0 ? 'Resume' : 'Pause'}
          >
            {gameState.speed === 0 ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{gameState.speed === 0 ? 'Paused' : 'Pause'}</span>
          </button>
          {([1, 2, 3] as const).map((spd) => (
            <button
              key={spd}
              onClick={() => onSetSpeed(spd)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-mono-tabular font-semibold transition-colors whitespace-nowrap shrink-0 ${
                gameState.speed === spd
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
              }`}
            >
              {spd}x
            </button>
          ))}
        </div>

        <button
          onClick={onTeamHuddle}
          className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          title="Call a team huddle to boost morale"
        >
          <Users className="w-3.5 h-3.5" />
          <span>Huddle</span>
        </button>

        <button
          onClick={onEndDayNow}
          className="px-3 py-1.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          title="Wrap up the day and view the 6:00 PM report"
        >
          <FastForward className="w-3.5 h-3.5" />
          <span>Finish Day</span>
        </button>

        <button
          onClick={onSaveGame}
          className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
          title="Save Progress"
        >
          <Save className="w-4 h-4" />
        </button>

        <button
          onClick={onToggleSound}
          className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
          title={gameState.soundEnabled ? 'Mute Sound' : 'Enable Sound'}
        >
          {gameState.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        <button
          onClick={onOpenSettings}
          className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors shrink-0"
          title="Game Settings & Save Slots"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
