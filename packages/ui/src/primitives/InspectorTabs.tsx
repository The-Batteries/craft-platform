import React, { useRef } from 'react';
import { cx } from '../foundation/cx';
import { isRovingKey, nextRovingIndex } from '../foundation/keyboard';

export interface InspectorTab {
  id: string;
  label: string;
  content: React.ReactNode;
  badge?: string | number;
}

export interface InspectorTabsProps {
  tabs: InspectorTab[];
  activeTabId: string;
  onChange: (tabId: string) => void;
  ariaLabel: string;
  className?: string;
}

export const InspectorTabs: React.FC<InspectorTabsProps> = ({
  tabs,
  activeTabId,
  onChange,
  ariaLabel,
  className,
}) => {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  if (tabs.length === 0) return null;
  const activeIndex = Math.max(0, tabs.findIndex((tab) => tab.id === activeTabId));
  const activeTab = tabs[activeIndex];

  const moveTo = (nextIndex: number) => {
    onChange(tabs[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div className={cx('flex flex-col min-h-0', className)}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex items-center gap-1 border-b border-[var(--craft-border-subtle)]"
      >
        {tabs.map((tab, index) => {
          const selected = tab.id === activeTab.id;
          return (
            <button
              key={tab.id}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              type="button"
              role="tab"
              id={`inspector-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`inspector-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(tab.id)}
              onKeyDown={(event) => {
                if (!isRovingKey(event.key)) return;
                event.preventDefault();
                moveTo(nextRovingIndex(activeIndex, tabs.length, event.key));
              }}
              className={cx(
                'inline-flex items-center gap-1.5 px-2.5 py-2 text-[11px] uppercase tracking-wide transition-colors',
                'focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--craft-border-focus)]',
                selected
                  ? 'text-[var(--craft-signal-primary)] border-b-2 border-[var(--craft-signal-primary)] -mb-px'
                  : 'text-[var(--craft-text-muted)] hover:text-[var(--craft-text-primary)]',
              )}
            >
              {tab.label}
              {tab.badge !== undefined && (
                <span className="rounded-sm bg-[var(--craft-surface-raised)] px-1 py-0.5 text-[10px] tabular-nums text-[var(--craft-text-secondary)]">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={`inspector-panel-${activeTab.id}`}
        aria-labelledby={`inspector-tab-${activeTab.id}`}
        tabIndex={0}
        className="min-h-0 flex-1 overflow-y-auto p-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--craft-border-focus)]"
      >
        {activeTab.content}
      </div>
    </div>
  );
};

export interface InspectorRegionProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  widthClass?: string;
  id?: string;
}

export const InspectorRegion: React.FC<InspectorRegionProps> = ({
  open,
  title,
  onClose,
  children,
  widthClass = 'w-80',
  id = 'context-dock',
}) => {
  if (!open) return null;
  return (
    <aside
      id={id}
      aria-label={title}
      className={cx(
        'flex min-h-0 shrink-0 flex-col border-l border-[var(--craft-border-subtle)] bg-[var(--craft-surface-panel)]',
        widthClass,
      )}
    >
      <div className="flex items-center justify-between border-b border-[var(--craft-border-subtle)] px-3 py-2">
        <h2 className="font-[var(--font-display)] text-xs font-semibold uppercase tracking-wider text-[var(--craft-text-secondary)]">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={`Close ${title}`}
          className="rounded px-1.5 py-0.5 text-[var(--craft-text-muted)] hover:bg-[var(--craft-surface-raised)] hover:text-[var(--craft-text-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--craft-border-focus)]"
        >
          ×
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </aside>
  );
};

