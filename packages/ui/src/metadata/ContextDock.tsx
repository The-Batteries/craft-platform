import React from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { InspectorTabsComponent, InspectorContext } from '../inspector/InspectorRegistry';

export interface ContextDockProps {
  isOpen: boolean;
  onClose: () => void;
  onToggle: () => void;
  context: InspectorContext | null;
  minStageWidth?: number;
}

export const ContextDock: React.FC<ContextDockProps> = ({
  isOpen,
  onClose,
  onToggle,
  context,
  minStageWidth = 400,
}) => {
  if (!context) return null;

  return (
    <>
      <button
        type="button"
        onClick={onToggle}
        className={`fixed right-0 top-1/2 -translate-y-1/2 z-30 w-8 h-20 rounded-l-lg border-r-0 border-slate-700/80 bg-slate-800/90 backdrop-blur-sm flex items-center justify-center transition-transform ${
          isOpen ? 'translate-x-0' : 'translate-x-[calc(100%-2px)]'
        }`}
        aria-label={isOpen ? 'Close Context Dock' : 'Open Context Dock'}
        aria-expanded={isOpen}
      >
        {isOpen ? (
          <ChevronRight className="w-4 h-4 text-slate-300" />
        ) : (
          <ChevronLeft className="w-4 h-4 text-slate-300" />
        )}
      </button>

      <aside
        className={`fixed right-0 top-0 bottom-0 z-30 bg-slate-900/95 backdrop-blur-xl border-l border-slate-700/80 shadow-[-16px_0_48px_rgba(0,0,0,0.4)] transition-all duration-300 ease-out ${
          isOpen ? 'w-96' : 'w-0 opacity-0 pointer-events-none'
        }`}
        style={{
          minWidth: isOpen ? '384px' : 0,
          maxWidth: `calc(100vw - ${minStageWidth}px)`,
        }}
        role="complementary"
        aria-label="Context Dock"
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between p-3 border-b border-slate-700/80">
            <span className="font-semibold text-sm text-white">Context</span>
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded hover:bg-slate-800 flex items-center justify-center transition-colors"
              aria-label="Close Context Dock"
            >
              <X className="w-4 h-4 text-slate-400" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <InspectorTabsComponent ctx={context} />
          </div>
        </div>
      </aside>
    </>
  );
};

export default ContextDock;