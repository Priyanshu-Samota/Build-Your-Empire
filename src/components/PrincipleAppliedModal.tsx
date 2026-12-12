import React from 'react';
import { ArrowRight, Lightbulb } from 'lucide-react';
import { FAYOL_PRINCIPLES } from '../data/initialData';
import { AppliedPrinciplePopup } from '../types/game';

interface PrincipleAppliedModalProps {
  popup: AppliedPrinciplePopup;
  onContinue: () => void;
}

export const PrincipleAppliedModal: React.FC<PrincipleAppliedModalProps> = ({
  popup,
  onContinue,
}) => {
  const primary = FAYOL_PRINCIPLES[popup.principleId];
  const secondary = popup.secondaryPrincipleId
    ? FAYOL_PRINCIPLES[popup.secondaryPrincipleId]
    : null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-sky-50 border-b border-sky-200 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
            <Lightbulb className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-sky-800 truncate">
              {popup.category} · {popup.situationTitle} · {popup.choiceLabel}
            </div>
            <h2 className="font-display font-bold text-lg text-slate-900">
              Management Principle Applied
            </h2>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div>
            <div className="font-display font-bold text-base text-sky-700">
              #{primary.number} {primary.name}
              {secondary ? ` & #${secondary.number} ${secondary.name}` : ''}
            </div>
            <p className="text-sm text-slate-700 leading-relaxed mt-1.5">
              {popup.explanation}
            </p>
          </div>

          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
            <div className="text-xs font-semibold text-slate-900">Decision Outcome</div>
            <ul className="space-y-1 text-xs text-slate-700">
              {popup.outcomes.map((line, i) => (
                <li key={i}>• {line}</li>
              ))}
            </ul>
          </div>

          <button
            onClick={onContinue}
            className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <span>Continue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
