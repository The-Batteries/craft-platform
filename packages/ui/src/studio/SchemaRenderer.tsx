import React from 'react';
import type { StudioComponentSchema, StudioComponentType } from '@craft/contract';
import { PanelShell, RadialGauge } from '@craft/ui';

/**
 * Declarative Studio schema renderer. Translates validated Studio schemas
 * into composed @craft/ui primitives. No arbitrary code execution; only
 * the component types in STUDIO_COMPONENT_TYPES are supported.
 * This is a minimal implementation using available primitives.
 */

type ComponentRenderer = (schema: StudioComponentSchema, renderChildren: (children: StudioComponentSchema[]) => React.ReactNode) => React.ReactNode;

const COMPONENT_MAP: Record<StudioComponentType, ComponentRenderer> = {
  container: (s, rc) => <PanelShell className="p-4">{rc(s.children ?? [])}</PanelShell>,
  flex: (s, rc) => (
    <PanelShell className={`flex ${s.props?.direction === 'column' ? 'flex-col' : 'flex-row'} gap-${s.props?.gap ?? 4} ${s.props?.wrap ? 'flex-wrap' : ''}`}>
      {rc(s.children ?? [])}
    </PanelShell>
  ),
  grid: (s, rc) => (
    <PanelShell className={`grid gap-${s.props?.gap ?? 4} ${s.props?.columns ? `grid-cols-${s.props.columns}` : 'grid-cols-1'}`}>
      {rc(s.children ?? [])}
    </PanelShell>
  ),
  card: (s, rc) => <PanelShell className="p-4 border border-hairline">{rc(s.children ?? [])}</PanelShell>,
  section: (s, rc) => <PanelShell className="space-y-2">{rc(s.children ?? [])}</PanelShell>,
  text: (s, rc) => <p className="text-slate-300">{String(s.props?.content ?? '')}</p>,
  heading: (s, rc) => (
    <h1 className={`font-[var(--font-display)] font-bold ${s.props?.level ? `text-${7 - (s.props.level as number)}xl` : 'text-xl'}`}>
      {String(s.props?.content ?? '')}
    </h1>
  ),
  button: (s, rc) => (
    <button
      className={`inline-flex items-center gap-1.5 px-3.5 py-2 chamfer-sm text-xs font-bold transition-colors ${
        s.props?.variant === 'primary' ? 'bg-signal-primary text-inverse hover:bg-signal-primary/90' :
        s.props?.variant === 'secondary' ? 'bg-surface-raised text-primary border border-hairline hover:bg-surface-interactive' :
        s.props?.variant === 'outline' ? 'bg-transparent border border-hairline text-secondary hover:bg-surface-raised' :
        'bg-transparent text-muted hover:text-primary'
      }`}
      onClick={() => {}}
    >
      {String(s.props?.label ?? 'Button')}
    </button>
  ),
  link: (s, rc) => <a href={String(s.props?.href ?? '#')} className="text-signal-info underline underline-offset-2 hover:text-signal-primary">{String(s.props?.label ?? 'Link')}</a>,
  input: (s, rc) => <input placeholder={String(s.props?.placeholder ?? '')} defaultValue={String(s.props?.value ?? '')} className="w-full px-3 py-2 rounded bg-surface-base border border-hairline text-xs text-white focus:outline-none focus:border-border-focus" />,
  textarea: (s, rc) => <textarea placeholder={String(s.props?.placeholder ?? '')} defaultValue={String(s.props?.value ?? '')} className="w-full px-3 py-2 rounded bg-surface-base border border-hairline text-xs text-white focus:outline-none focus:border-border-focus min-h-[80px]" />,
  select: (s, rc) => (
    <select className="w-full px-3 py-2 rounded bg-surface-base border border-hairline text-xs text-white focus:outline-none focus:border-border-focus">
      {((s.props?.options as Array<{ value: string; label: string }>) ?? []).map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  ),
  checkbox: (s, rc) => (
    <label className="flex items-center gap-2">
      <input type="checkbox" defaultChecked={Boolean(s.props?.checked)} className="w-4 h-4 rounded border-hairline bg-surface-base text-signal-primary focus:ring-signal-primary" />
      <span className="text-sm text-slate-300">{String(s.props?.label ?? '')}</span>
    </label>
  ),
  radio: (s, rc) => (
    <div className="flex flex-col gap-1.5">
      {((s.props?.options as Array<{ value: string; label: string }>) ?? []).map((o) => (
        <label key={o.value} className="flex items-center gap-2">
          <input type="radio" name={String(s.props?.name ?? 'radio')} value={o.value} defaultChecked={String(s.props?.value ?? '') === o.value} className="w-4 h-4 border-hairline text-signal-primary focus:ring-signal-primary" />
          <span className="text-sm text-slate-300">{o.label}</span>
        </label>
      ))}
    </div>
  ),
  switch: (s, rc) => (
    <label className="inline-flex items-center gap-2 cursor-pointer">
      <input type="checkbox" defaultChecked={Boolean(s.props?.checked)} className="w-5 h-5 rounded border-hairline bg-surface-base text-signal-primary focus:ring-signal-primary appearance-none" />
      <span className="text-sm text-slate-300">{String(s.props?.label ?? '')}</span>
    </label>
  ),
  slider: (s, rc) => (
    <input type="range" min={Number(s.props?.min ?? 0)} max={Number(s.props?.max ?? 100)} defaultValue={Number(s.props?.value ?? 0)} className="w-full h-2 bg-surface-raised rounded-lg appearance-none accent-signal-primary" />
  ),
  datePicker: (s, rc) => <input type="date" defaultValue={String(s.props?.value ?? '')} className="w-full px-3 py-2 rounded bg-surface-base border border-hairline text-xs text-white focus:outline-none focus:border-border-focus" />,
  table: (s, rc) => (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-hairline text-muted">
            {((s.props?.columns as Array<{ key: string; header: string }>) ?? []).map((c) => (
              <th key={c.key} className="p-2 font-semibold text-primary">{c.header}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline">
          {((s.props?.data as Array<Record<string, unknown>>) ?? []).map((row, i) => (
            <tr key={i}>
              {((s.props?.columns as Array<{ key: string; header: string }>) ?? []).map((c) => (
                <td key={c.key} className="p-2 text-slate-300">{String(row[c.key] ?? '')}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ),
  list: (s, rc) => (
    <ul className="space-y-1">
      {((s.props?.items as string[]) ?? []).map((item, i) => (
        <li key={i} className="text-sm text-slate-300 flex items-center gap-2">{'•'} {item}</li>
      ))}
    </ul>
  ),
  tabs: ((s: StudioComponentSchema & { props?: { tabs?: Array<{ id: string; label: string; content: StudioComponentSchema[] }> } }, rc) => (
    <div className="space-y-2">
      <div className="flex border-b border-hairline">
        {((s.props?.tabs ?? [])).map((t) => (
          <button key={t.id} className="px-3 py-2 text-sm font-medium border-b-2 transition-colors text-signal-primary border-signal-primary">
            {t.label}
          </button>
        ))}
      </div>
      <div>{rc(s.props?.tabs?.[0]?.content ?? [])}</div>
    </div>
  )),
  accordion: (s, rc) => (
    <div className="space-y-1">
      {((s.props?.items as Array<{ id: string; title: string; content: StudioComponentSchema[] }>) ?? []).map((i) => (
        <details key={i.id} className="border border-hairline rounded">
          <summary className="px-3 py-2 font-medium text-white cursor-pointer">{i.title}</summary>
          <div className="px-3 pb-3 border-t border-hairline">{rc(i.content ?? [])}</div>
        </details>
      ))}
    </div>
  ),
  dialog: (s, rc) => (
    <div className={`fixed inset-0 z-50 flex items-center justify-center ${s.props?.open ? '' : 'hidden'}`}>
      <div className="absolute inset-0 bg-black/50" onClick={() => {}} />
      <div className="relative bg-surface-panel border border-hairline rounded-lg max-w-md w-full mx-4">
        <div className="flex items-center justify-between p-3 border-b border-hairline">
          <h3 className="font-semibold text-white">{String(s.props?.title ?? '')}</h3>
          <button className="text-slate-400 hover:text-white" onClick={() => {}}>&times;</button>
        </div>
        <div className="p-3">{rc(s.children ?? [])}</div>
      </div>
    </div>
  ),
  dropdown: (s, rc) => (
    <div className="relative inline-block">
      <button className="px-3 py-1.5 bg-surface-raised border border-hairline rounded text-sm text-white hover:bg-surface-interactive">
        {String(s.props?.trigger ?? 'Menu')}
      </button>
      <div className="absolute right-0 mt-1 min-w-[160px] bg-surface-panel border border-hairline rounded shadow-lg z-10">
        {((s.props?.items as Array<{ label: string; onClick: () => void }>) ?? []).map((i, idx) => (
          <button key={idx} className="w-full px-3 py-2 text-left text-sm text-slate-300 hover:bg-surface-raised" onClick={i.onClick}>
            {i.label}
          </button>
        ))}
      </div>
    </div>
  ),
  tooltip: (s, rc) => (
    <div className="relative inline-block" title={String(s.props?.content ?? '')}>
      {rc(s.children ?? [])}
    </div>
  ),
  avatar: (s, rc) => (
    <div className={`w-${s.props?.size === 'lg' ? '12' : s.props?.size === 'sm' ? '8' : '10'} h-${s.props?.size === 'lg' ? '12' : s.props?.size === 'sm' ? '8' : '10'} rounded-full bg-surface-raised border border-hairline flex items-center justify-center overflow-hidden`}>
      {s.props?.src ? <img src={String(s.props.src)} alt={String(s.props?.alt ?? '')} className="w-full h-full object-cover" /> : <span className="text-slate-500 text-xs">?</span>}
    </div>
  ),
  badge: (s, rc) => (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold ${
      s.props?.variant === 'success' ? 'bg-signal-positive/20 text-signal-positive border border-signal-positive/30' :
      s.props?.variant === 'warning' ? 'bg-signal-warning/20 text-signal-warning border border-signal-warning/30' :
      s.props?.variant === 'danger' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
      'bg-slate-700 text-slate-300 border border-hairline'
    }`}>
      {String(s.props?.label ?? '')}
    </span>
  ),
  progress: (s, rc) => (
    <div className="w-full h-2 bg-surface-raised rounded-full overflow-hidden">
      <div className="h-full bg-signal-primary rounded-full transition-all" style={{ width: `${Math.min(100, Math.max(0, Number(s.props?.value ?? 0) / Number(s.props?.max ?? 100) * 100))}%` }} />
    </div>
  ),
  separator: () => <hr className="border-hairline my-4" />,
  spacer: (s) => <div style={{ height: `${Number(s.props?.size ?? 16)}px` }} />,
  image: (s, rc) => <img src={String(s.props?.src ?? '')} alt={String(s.props?.alt ?? '')} width={Number(s.props?.width)} height={Number(s.props?.height)} className="rounded" />,
  icon: (s, rc) => <span className="text-slate-500" data-icon={String(s.props?.name ?? '')}>[{String(s.props?.name ?? '')}]</span>,
  chart: (s, rc) => <RadialGauge score={Number(s.props?.value ?? 50)} label={String(s.props?.type ?? 'chart')} />,
  kanban: (s, rc) => (
    <div className="flex gap-4 overflow-x-auto">
      {((s.props?.columns as Array<{ id: string; title: string; cards: string[] }>) ?? []).map((col) => (
        <div key={col.id} className="w-64 flex-shrink-0 bg-surface-base border border-hairline rounded-lg p-2 space-y-2">
          <h4 className="font-semibold text-white text-sm">{col.title}</h4>
          <div className="space-y-1">
            {col.cards.map((card, i) => (
              <div key={i} className="bg-surface-panel border border-hairline rounded p-2 text-sm text-slate-300">{card}</div>
            ))}
          </div>
        </div>
      ))}
    </div>
  ),
  calendar: (s, rc) => (
    <div className="grid grid-cols-7 gap-1 text-center text-xs text-slate-400">
      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => <div key={d} className="font-semibold">{d}</div>)}
      {Array.from({ length: 31 }).map((_, i) => (
        <div key={i} className="aspect-square flex items-center justify-center text-sm text-slate-300 hover:bg-surface-raised rounded">{i + 1}</div>
      ))}
    </div>
  ),
  form: (s, rc) => <form onSubmit={(e) => e.preventDefault()} className="space-y-3">{rc(s.children ?? [])}</form>,
  fieldset: (s, rc) => <fieldset className="border border-hairline rounded-lg p-3 space-y-2"><legend className="font-semibold text-sm text-white">{String(s.props?.legend ?? '')}</legend>{rc(s.children ?? [])}</fieldset>,
};

export interface SchemaRendererProps {
  schema: StudioComponentSchema;
}

export const SchemaRenderer: React.FC<SchemaRendererProps> = ({ schema }) => {
  const renderChildren = (children: StudioComponentSchema[] = []) => (
    <>
      {children.map((child, index) => (
        <SchemaRenderer key={child.id ?? `child-${index}`} schema={child} />
      ))}
    </>
  );

  const renderer = COMPONENT_MAP[schema.type];
  if (!renderer) {
    return <p className="text-red-400 text-sm">Unknown component: {schema.type}</p>;
  }

  return renderer(schema, renderChildren);
};

export default SchemaRenderer;