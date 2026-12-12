import React, { useState } from 'react';
import { RotateCcw, Save, Upload, X } from 'lucide-react';
import { GameState } from '../types/game';

interface SettingsModalProps {
  gameState: GameState;
  hasSavedData: boolean;
  onClose: () => void;
  onSave: () => void;
  onLoad: () => void;
  onReset: () => void;
  onChangeVolume: (vol: number) => void;
  onToggleSound: () => void;
  onRenameCompany: (name: string) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  gameState,
  hasSavedData,
  onClose,
  onSave,
  onLoad,
  onReset,
  onChangeVolume,
  onToggleSound,
  onRenameCompany,
}) => {
  const [nameInput, setNameInput] = useState(gameState.companyName);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display font-bold text-lg text-slate-900">
            Office Settings & Progress
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-sm">
          {/* Company Name */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Company Name
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={28}
                className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <button
                onClick={() => onRenameCompany(nameInput.trim() || 'Apex Ventures')}
                className="px-3 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
              >
                Update
              </button>
            </div>
          </div>

          {/* Sound Controls */}
          <div className="space-y-2 pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">Sound Effects</span>
              <button
                onClick={onToggleSound}
                className={`px-3 py-1 text-xs font-semibold rounded-lg ${
                  gameState.soundEnabled
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {gameState.soundEnabled ? 'Enabled' : 'Muted'}
              </button>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-500">Volume</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(gameState.soundVolume * 100)}
                onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
                className="flex-1 accent-slate-900"
              />
              <span className="font-mono-tabular text-xs text-slate-700 w-9 text-right">
                {Math.round(gameState.soundVolume * 100)}%
              </span>
            </div>
          </div>

          {/* Save & Load */}
          <div className="space-y-2 pt-3 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-700">Save & Restore</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  onSave();
                  onClose();
                }}
                className="px-3 py-2 text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded-lg flex items-center justify-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Now</span>
              </button>
              <button
                onClick={() => {
                  onLoad();
                  onClose();
                }}
                disabled={!hasSavedData}
                className="px-3 py-2 text-xs font-semibold border border-slate-300 text-slate-800 hover:bg-slate-50 disabled:opacity-40 rounded-lg flex items-center justify-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Load Saved</span>
              </button>
            </div>
          </div>

          {/* Reset */}
          <div className="pt-3 border-t border-slate-100">
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="w-full px-3 py-2 text-xs font-semibold text-rose-600 border border-rose-200 hover:bg-rose-50 rounded-lg flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Start Fresh Campaign</span>
              </button>
            ) : (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg space-y-2">
                <p className="text-xs text-rose-900">
                  Reset all employees, funds, and unlocked wings back to Day 1?
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      onReset();
                      onClose();
                    }}
                    className="flex-1 py-1.5 bg-rose-600 text-white text-xs font-semibold rounded-md"
                  >
                    Reset Game
                  </button>
                  <button
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 py-1.5 bg-white border border-slate-300 text-slate-700 text-xs font-semibold rounded-md"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
