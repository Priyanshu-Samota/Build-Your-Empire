import React from 'react';
import { Building2, Play, RotateCcw } from 'lucide-react';

interface TitleOverlayProps {
  hasSavedGame: boolean;
  savedDay?: number;
  savedBalance?: number;
  onStartNew: () => void;
  onContinue: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  hasSavedGame,
  savedDay,
  savedBalance,
  onStartNew,
  onContinue,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-xl w-full p-8 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-sky-700">
              2D Office Management Simulation
            </div>
            <h1 className="font-display font-extrabold text-3xl text-slate-900 tracking-tight">
              Build Your Empire
            </h1>
          </div>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed">
          Step into the Manager&apos;s Cabin of a growing startup. Watch your team work, collaborate,
          take coffee breaks, and navigate real workplace situations from 9:00 AM to 6:00 PM.
        </p>

        <div className="grid sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="font-semibold text-slate-900">Lead Your Floor</div>
            <div className="text-slate-600 mt-1">
              Click any employee on the live office map to assign tasks, train, promote, or adjust pay.
            </div>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="font-semibold text-slate-900">Scale Departments</div>
            <div className="text-slate-600 mt-1">
              Start with HR &amp; Operations, then unlock Finance, Marketing, and Executive wings.
            </div>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="font-semibold text-slate-900">Master 14 Principles</div>
            <div className="text-slate-600 mt-1">
              See Henri Fayol&apos;s management principles come alive through your real decisions.
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          {hasSavedGame ? (
            <>
              <button
                onClick={onContinue}
                className="flex-1 px-5 py-3 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <Play className="w-4 h-4" />
                <span>
                  Continue Day {savedDay} (${savedBalance?.toLocaleString()})
                </span>
              </button>
              <button
                onClick={onStartNew}
                className="px-5 py-3 border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>New Office</span>
              </button>
            </>
          ) : (
            <button
              onClick={onStartNew}
              className="w-full px-5 py-3 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors"
            >
              <Play className="w-4 h-4" />
              <span>Open Office Doors</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
