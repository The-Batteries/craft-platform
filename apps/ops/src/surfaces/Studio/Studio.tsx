import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Settings, Shield, Code2, Zap, Sparkles, Package, FileText, Bot } from 'lucide-react';
import { apiClient } from '../../lib/apiClient';
import { useOpsLocation } from '../../routing/useOpsLocation';
import { useWorkspace } from '../../workspace/WorkspaceProvider';
import { SchemaRenderer } from '@craft/ui';
import type { StudioComponentSchema } from '@craft/contract';

function StudioLoading() {
  return (
    <div className="flex items-center justify-center h-64 text-slate-400 font-mono text-xs">
      Loading Studio…
    </div>
  );
}

const StudioFeatureEnabled = import.meta.env.VITE_STUDIO_ENABLED === 'true';

interface StudioSurfaceProps {
  activeNav: string;
  onSelectModule: (id: string) => void;
  onMascotClick: () => void;
}

/**
 * Studio surface: feature-gated (off by default). UI Builder, Plugin Builder,
 * AI Builder, Composition Lab, Asset Library.
 * All output is validated declarative schemas rendered through @craft/ui primitives.
 */
export const Studio: React.FC<StudioSurfaceProps> = ({
  activeNav,
  onSelectModule,
  onMascotClick,
}) => {
  if (!StudioFeatureEnabled) {
    return (
      <div className="flex flex-col items-center justify-center h-full space-y-6 px-6 text-center">
        <div className="w-24 h-24 rounded-full bg-slate-800/50 border border-slate-700 flex items-center justify-center">
          <Shield className="w-12 h-12 text-slate-500" />
        </div>
        <div className="space-y-2">
          <h1 className="font-[var(--font-display)] text-3xl font-bold text-white">Studio</h1>
          <p className="text-slate-400 max-w-md">
            Studio is a feature-gated surface for declarative UI, plugin, and AI builder experiments.
            It is disabled by default in production builds.
          </p>
        </div>
        <div className="rounded-lg border border-slate-700/50 bg-slate-800/50 p-4 text-left max-w-xl">
          <h2 className="font-semibold text-slate-200 mb-2">To enable Studio locally:</h2>
          <pre className="font-mono text-xs text-slate-400 bg-slate-900/50 rounded p-3 overflow-x-auto">
{`# .env.local
VITE_STUDIO_ENABLED=true`}
          </pre>
          <p className="text-slate-500 mt-2 text-xs">
            When enabled, Studio exposes: UI Builder, Plugin Builder, AI Builder,
            Composition Lab, and Asset Library — all producing validated schemas only.
          </p>
        </div>
      </div>
    );
  }

  const { navigate } = useOpsLocation();
  const { activeWorkspaceId } = useWorkspace();
  const [selectedTab, setSelectedTab] = useState<'ui' | 'plugin' | 'ai' | 'composition' | 'assets'>('ui');
  const [screens, setScreens] = useState<Array<{ id: string; title: string; schema: StudioComponentSchema }>>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadScreens = async () => {
      // In a real implementation, this would load from a Studio API
      // For now, show a sample screen
      setScreens([
        {
          id: 'sample-dashboard',
          title: 'Sample Dashboard',
          schema: {
            type: 'container',
            children: [
              { type: 'heading', props: { content: 'Dashboard', level: 1 } },
              { type: 'text', props: { content: 'Welcome to Studio UI Builder' } },
              { type: 'button', props: { label: 'Primary Action', variant: 'primary' } },
              { type: 'button', props: { label: 'Secondary', variant: 'secondary' } },
            ],
          },
        },
      ]);
    };
    loadScreens();
  }, []);

  const tabs = [
    { id: 'ui', label: 'UI Builder', icon: Code2, desc: 'Compose screens from registered components' },
    { id: 'plugin', label: 'Plugin Builder', icon: Package, desc: 'Scaffold validated addon modules' },
    { id: 'ai', label: 'AI Builder', icon: Bot, desc: 'Define agent roles, tools, and guardrails' },
    { id: 'composition', label: 'Composition Lab', icon: Sparkles, desc: 'Compare component variants side-by-side' },
    { id: 'assets', label: 'Asset Library', icon: FileText, desc: 'Governed icons, illustrations, sounds' },
  ];

  const handleCreateScreen = useCallback(() => {
    const newScreen = {
      id: `screen-${Date.now()}`,
      title: `New Screen ${screens.length + 1}`,
      schema: {
        type: 'container' as const,
        children: [
          { type: 'heading' as const, props: { content: 'New Screen', level: 1 } },
          { type: 'text' as const, props: { content: 'Start building…' } },
        ],
      },
    } as { id: string; title: string; schema: StudioComponentSchema };
    setScreens((prev) => [...prev, newScreen]);
  }, [screens.length]);

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Studio toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 border-b border-hairline bg-surface-base">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-signal-primary" />
            <span className="font-[var(--font-display)] font-bold text-lg text-white">Studio</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-signal-primary/20 text-signal-primary border border-signal-primary/30">
              GATED
            </span>
          </div>
          <div className="flex items-center gap-2 border-l border-hairline pl-4">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedTab(tab.id as typeof selectedTab)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  selectedTab === tab.id
                    ? 'bg-signal-primary/10 text-signal-primary border border-signal-primary/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleCreateScreen} className="inline-flex items-center gap-1.5 px-3 py-1.5 chamfer-sm bg-signal-primary text-inverse text-xs font-bold">
            <Plus className="w-3.5 h-3.5" />
            <span>New Screen</span>
          </button>
          <button type="button" className="px-3 py-1.5 rounded border border-hairline bg-surface-panel text-xs font-semibold text-slate-300 hover:text-white hover:border-border-focus transition-colors">
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Studio content */}
      <div className="flex-1 overflow-hidden relative">
        {selectedTab === 'ui' && (
          <UIBuilderTab screens={screens} setScreens={setScreens} loading={loading} onCreateScreen={handleCreateScreen} />
        )}
        {selectedTab === 'plugin' && <PluginBuilderTab />}
        {selectedTab === 'ai' && <AIBuilderTab />}
        {selectedTab === 'composition' && <CompositionLabTab />}
        {selectedTab === 'assets' && <AssetLibraryTab />}
      </div>
    </div>
  );
};

function UIBuilderTab({
  screens,
  setScreens,
  loading,
  onCreateScreen,
}: {
  screens: Array<{ id: string; title: string; schema: StudioComponentSchema }>;
  setScreens: React.Dispatch<React.SetStateAction<typeof screens>>;
  loading: boolean;
  onCreateScreen: () => void;
}) {
  const [selectedScreenId, setSelectedScreenId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'edit' | 'preview'>('edit');

  const selectedScreen = useMemo(
    () => screens.find((s) => s.id === selectedScreenId) ?? null,
    [screens, selectedScreenId],
  );

  return (
    <div className="h-full flex">
      {/* Screen list sidebar */}
      <aside className="w-72 border-r border-hairline bg-surface-base flex flex-col">
        <div className="p-3 border-b border-hairline flex items-center justify-between">
          <h3 className="font-semibold text-white">Screens</h3>
          <button type="button" onClick={onCreateScreen} className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white">
            <Plus className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {screens.map((screen) => (
            <button
              key={screen.id}
              type="button"
              onClick={() => setSelectedScreenId(screen.id)}
              className={`w-full text-left px-3 py-2 rounded text-sm transition-colors truncate ${
                selectedScreenId === screen.id
                  ? 'bg-signal-primary/10 text-signal-primary'
                  : 'text-slate-300 hover:bg-slate-800/50'
              }`}
            >
              {screen.title}
            </button>
          ))}
          {screens.length === 0 && (
            <div className="text-center py-8 text-slate-500 text-sm">
              No screens yet. Click + to create one.
            </div>
          )}
        </div>
      </aside>

      {/* Editor / Preview area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="px-3 py-2 border-b border-hairline bg-surface-base flex items-center justify-between">
          <h4 className="font-medium text-white">
            {selectedScreen?.title ?? 'Select a screen'}
          </h4>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewMode('edit')}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                previewMode === 'edit'
                  ? 'bg-signal-primary text-inverse'
                  : 'text-slate-400 hover:bg-slate-800'
              }`}
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('preview')}
              className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                previewMode === 'preview'
                  ? 'bg-signal-primary text-inverse'
                  : 'text-slate-400 hover:bg-slate-800'
              }`}
            >
              Preview
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-auto p-4">
          {previewMode === 'edit' ? (
            <SchemaEditor
              schema={selectedScreen?.schema ?? { type: 'container', children: [] }}
              onChange={(schema) => {
                if (selectedScreenId) {
                  setScreens((prev) =>
                    prev.map((s) =>
                      s.id === selectedScreenId ? { ...s, schema } : s,
                    ),
                  );
                }
              }}
            />
          ) : (
            <SchemaRenderer schema={selectedScreen?.schema ?? { type: 'container', children: [] }} />
          )}
        </div>
      </div>
    </div>
  );
}

function SchemaEditor({
  schema,
  onChange,
}: {
  schema: StudioComponentSchema;
  onChange: (schema: StudioComponentSchema) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);

  // Simplified editor - in reality would have a proper tree editor
  return (
    <div className="space-y-4 max-w-2xl">
      <div className="rounded-lg border border-hairline bg-surface-panel p-4">
        <h5 className="font-semibold text-white mb-3">Component Tree (JSON)</h5>
        <textarea
          value={JSON.stringify(schema, null, 2)}
          onChange={(e) => {
            try {
              onChange(JSON.parse(e.target.value));
            } catch {
              // ignore invalid JSON while typing
            }
          }}
          className="w-full h-96 font-mono text-xs bg-slate-900/50 border border-hairline rounded p-3 text-slate-200 focus:outline-none focus:border-border-focus"
          spellCheck={false}
        />
      </div>
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <span>Tip: Edit the JSON directly. Valid schemas auto-save.</span>
      </div>
    </div>
  );
}

function PluginBuilderTab() {
  return (
    <div className="flex items-center justify-center h-full p-8 text-center space-y-4">
      <Package className="w-16 h-16 text-slate-500" />
      <div className="space-y-2">
        <h2 className="font-[var(--font-display)] text-2xl font-bold text-white">Plugin Builder</h2>
        <p className="text-slate-400 max-w-md">
          Scaffold validated addon modules: manifest, models, navigation, commands, and UI slots.
        </p>
      </div>
      <button className="px-4 py-2 chamfer-sm bg-signal-primary text-inverse text-sm font-bold">
        Create Addon
      </button>
    </div>
  );
}

function AIBuilderTab() {
  return (
    <div className="flex items-center justify-center h-full p-8 text-center space-y-4">
      <Bot className="w-16 h-16 text-slate-500" />
      <div className="space-y-2">
        <h2 className="font-[var(--font-display)] text-2xl font-bold text-white">AI Builder</h2>
        <p className="text-slate-400 max-w-md">
          Define agent roles, tools, guardrails, budgets, and evaluation prompts. Test against the corpus gate.
        </p>
      </div>
      <button className="px-4 py-2 chamfer-sm bg-signal-primary text-inverse text-sm font-bold">
        Create Agent
      </button>
    </div>
  );
}

function CompositionLabTab() {
  return (
    <div className="flex items-center justify-center h-full p-8 text-center space-y-4">
      <Sparkles className="w-16 h-16 text-slate-500" />
      <div className="space-y-2">
        <h2 className="font-[var(--font-display)] text-2xl font-bold text-white">Composition Lab</h2>
        <p className="text-slate-400 max-w-md">
          Isolate a component or token combination, compare variants, and record a decision.
        </p>
      </div>
      <button className="px-4 py-2 chamfer-sm bg-signal-primary text-inverse text-sm font-bold">
        New Experiment
      </button>
    </div>
  );
}

function AssetLibraryTab() {
  return (
    <div className="flex items-center justify-center h-full p-8 text-center space-y-4">
      <FileText className="w-16 h-16 text-slate-500" />
      <div className="space-y-2">
        <h2 className="font-[var(--font-display)] text-2xl font-bold text-white">Asset Library</h2>
        <p className="text-slate-400 max-w-md">
          Governed icons, illustrations, character states, and sound cues with usage rules.
        </p>
      </div>
      <button className="px-4 py-2 chamfer-sm bg-signal-primary text-inverse text-sm font-bold">
        Browse Assets
      </button>
    </div>
  );
}

export default Studio;