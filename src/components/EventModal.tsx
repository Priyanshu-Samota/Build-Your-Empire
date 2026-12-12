import React from 'react';
import { AlertTriangle, BookOpen } from 'lucide-react';
import { FAYOL_PRINCIPLES } from '../data/initialData';
import { WorkplaceEvent } from '../types/game';

interface EventModalProps {
  event: WorkplaceEvent;
  onSelectOption: (optionId: string) => void;
}

export const EventModal: React.FC<EventModalProps> = ({ event, onSelectOption }) => {
  const principle = FAYOL_PRINCIPLES[event.primaryPrincipleId];
  const secondary = event.secondaryPrincipleId
    ? FAYOL_PRINCIPLES[event.secondaryPrincipleId]
    : null;

  const headerTone =
    event.difficulty === 'Critical'
      ? 'bg-rose-50 border-rose-200'
      : event.sentiment === 'Positive'
      ? 'bg-emerald-50 border-emerald-200'
      : 'bg-amber-50 border-amber-200';

  const labelTone =
    event.difficulty === 'Critical'
      ? 'text-rose-800'
      : event.sentiment === 'Positive'
      ? 'text-emerald-800'
      : 'text-amber-800';

  const iconTone =
    event.difficulty === 'Critical'
      ? 'text-rose-600'
      : event.sentiment === 'Positive'
      ? 'text-emerald-600'
      : 'text-amber-600';

  return (
    <div className="absolute top-4 right-4 z-30 w-[calc(100%-2rem)] sm:w-[430px] max-h-[calc(100%-6rem)] flex flex-col bg-white border border-slate-300 rounded-xl shadow-xl overflow-hidden">
      <div className={`px-4 py-3 border-b flex items-center gap-2.5 shrink-0 ${headerTone}`}>
        <AlertTriangle className={`w-4 h-4 shrink-0 ${iconTone}`} />
        <div className="min-w-0">
          <div className={`text-xs font-semibold ${labelTone}`}>
            {event.category} · {event.difficulty} Situation
          </div>
          <h3 className="font-display font-bold text-sm text-slate-900 truncate">
            {event.title}
          </h3>
        </div>
      </div>

      <div className="p-4 space-y-3 overflow-y-auto">
        <p className="text-xs text-slate-700 leading-relaxed">{event.description}</p>

        {/* Connected Fayol Principle Callout */}
        <div className="p-3 bg-sky-50 border border-sky-200 rounded-lg space-y-1">
          <div className="flex items-start gap-1.5 text-xs font-bold text-sky-900">
            <BookOpen className="w-3.5 h-3.5 text-sky-700 shrink-0 mt-0.5" />
            <span>
              Principle involved: #{principle.number} {principle.name}
              {secondary ? ` & #${secondary.number} ${secondary.name}` : ''}
            </span>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">{event.principleExplanation}</p>
        </div>

        {/* Managerial Actions */}
        <div className="space-y-2 pt-0.5">
          {event.options.map((opt) => (
            <button
              key={opt.id}
              onClick={() => onSelectOption(opt.id)}
              className="w-full text-left px-3.5 py-2.5 rounded-lg border border-slate-200 hover:border-sky-500 hover:bg-sky-50/60 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900">{opt.label}</span>
                {opt.cost ? (
                  <span className="font-mono-tabular text-xs font-semibold text-amber-700 shrink-0">
                    -${opt.cost.toLocaleString()}
                  </span>
                ) : null}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">{opt.impactPreview}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
