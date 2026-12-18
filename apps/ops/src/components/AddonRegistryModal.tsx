import React from 'react';
import { Package, CheckCircle2, ArrowRight, Database } from 'lucide-react';
import { AddonManifest, ModelMetadata } from '@craft/contract';
import { ModalFrame } from '@craft/ui';

interface AddonRegistryModalProps {
  open: boolean;
  onClose: () => void;
  addons: AddonManifest[];
  loadOrder: string[];
  models: Record<string, ModelMetadata>;
  onJumpToModel: (navId: ModelMetadata['navId']) => void;
}

export const AddonRegistryModal: React.FC<AddonRegistryModalProps> = ({
  open,
  onClose,
  addons,
  loadOrder,
  models,
  onJumpToModel,
}) => {
  return (
    <ModalFrame
      open={open}
      title="Odoo-Style Addon Kernel & MikroORM Registry"
      subtitle={`Booted ${addons.length} modular packages in topological dependency order`}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
    >
      {/* Boot Order Chain */}
      <div className="rounded bg-[#080B13] border border-slate-800 p-3 space-y-1.5">
        <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
          Topological Boot Order (Kahn&apos;s Resolver)
        </div>
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
          {loadOrder.map((name, idx) => (
            <React.Fragment key={name}>
              <span className="px-2 py-0.5 rounded bg-[#D4FF00]/12 border border-[#D4FF00]/40 text-[#D4FF00]">
                {name}
              </span>
              {idx < loadOrder.length - 1 && (
                <ArrowRight className="w-3 h-3 text-slate-600" />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Addon Cards */}
      <div className="space-y-2.5 max-h-[52vh] overflow-y-auto pr-1">
        {addons.map((addon) => (
          <div
            key={addon.name}
            className="rounded-md border border-slate-800 bg-[#111522] p-3 space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-cyan-400 shrink-0" />
                <div>
                  <div className="font-[var(--font-display)] font-bold text-sm text-white">
                    {addon.displayName}{' '}
                    <span className="font-mono text-[11px] font-normal text-slate-400">
                      packages/{addon.name} · v{addon.version}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">{addon.summary}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-400 shrink-0">
                <CheckCircle2 className="w-3 h-3" />
                Installed
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-[11px]">
              <div className="font-mono text-slate-400">
                depends:{' '}
                <span className="text-slate-200">
                  {addon.depends.length > 0 ? addon.depends.join(', ') : 'none (root)'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {addon.models.map((modelKey) => {
                  const meta = models[modelKey];
                  if (!meta) return null;
                  return (
                    <button
                      key={modelKey}
                      type="button"
                      onClick={() => {
                        onJumpToModel(meta.navId);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-500/12 border border-cyan-400/40 hover:border-[#D4FF00] text-cyan-200 hover:text-[#D4FF00] font-mono text-[10.5px] transition-colors"
                    >
                      <Database className="w-2.5 h-2.5" />
                      <span>{modelKey}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </ModalFrame>
  );
};
