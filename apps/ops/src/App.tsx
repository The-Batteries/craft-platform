import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityCategory,
  AgentProposedActionDto,
  AgentProviderId,
  AuthSessionDto,
  AuthStatusDto,
  BootstrapMetadataResponse,
  CoreLayerId,
  DashboardSnapshotResponse,
  DomainNode,
  GetViewsResponse,
  MetricsTimeframe,
  NavSectionId,
  One2manyCommand,
  WorkspaceDto,
} from '@craft/contract';
import { MetadataFormModal, MetadataModelView } from '@craft/ui';
import { apiClient } from './lib/apiClient';
import { OpsCommandResult } from './lib/dashboardLogic';
import { TopBar } from './components/TopBar';
import { LeftSidebar } from './components/LeftSidebar';
import { CommandCenterStage } from './components/CommandCenterStage';
import { ExecutiveOverview } from './components/ExecutiveOverview';
import { CorpusView } from './components/CorpusView';
import { GovernanceView } from './components/GovernanceView';
import { AuditTrailView } from './components/AuditTrailView';
import { AdminConsoleView } from './components/AdminConsoleView';
import { AuthGateScreen } from './components/AuthGateScreen';
import { RightRail } from './components/RightRail';
import { AddonRegistryModal } from './components/AddonRegistryModal';
import {
  AgentInspectorDrawer,
  CommandPaletteModal,
  CreateWorkspaceModal,
  HealthInspectorModal,
  InfoModal,
} from './components/OpsModals';

const VIEW_MODE_KEY = 'craft_ops_view_mode';

export default function App() {
  const [authStatus, setAuthStatus] = useState<AuthStatusDto | null>(null);
  const [session, setSession] = useState<AuthSessionDto | null>(null);

  const [bootstrap, setBootstrap] = useState<BootstrapMetadataResponse | null>(null);
  const [dashboard, setDashboard] = useState<DashboardSnapshotResponse | null>(null);
  const [activeViews, setActiveViews] = useState<GetViewsResponse | null>(null);
  const [modelRecords, setModelRecords] = useState<Record<string, unknown>[]>([]);
  const [relationLabelMap, setRelationLabelMap] = useState<Record<string, Record<string, string>>>({});
  const [includeArchived, setIncludeArchived] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSearchFilters, setActiveSearchFilters] = useState<string[]>([]);
  const [activeGroupBy, setActiveGroupBy] = useState('');
  const [activeSortCol, setActiveSortCol] = useState('');
  const [activeSortDir, setActiveSortDir] = useState<'asc' | 'desc'>('asc');
  const [pendingOpenRecord, setPendingOpenRecord] = useState<{
    model: string;
    id: string;
  } | null>(null);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionAlert, setActionAlert] = useState<string | null>(null);

  const [activeOrgId, setActiveOrgId] = useState('rocksoul-dx');
  const [activeNav, setActiveNav] = useState<NavSectionId>('command-center');
  const [viewMode, setViewMode] = useState<'command' | 'executive'>(() => {
    try {
      return localStorage.getItem(VIEW_MODE_KEY) === 'executive' ? 'executive' : 'command';
    } catch {
      return 'command';
    }
  });
  const [activeWorkspaceId, setActiveWorkspaceId] = useState('company');
  const [highlightedLayer, setHighlightedLayer] = useState<CoreLayerId | null>(null);
  const [metricsTimeframe, setMetricsTimeframe] =
    useState<MetricsTimeframe>('this-month');
  const [activityFilter, setActivityFilter] = useState<'all' | ActivityCategory>('all');

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [addonRegistryOpen, setAddonRegistryOpen] = useState(false);
  const [deployAgentOpen, setDeployAgentOpen] = useState(false);
  const [createWorkspaceOpen, setCreateWorkspaceOpen] = useState(false);
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [selectedSubsystemId, setSelectedSubsystemId] = useState<string | null>(null);
  const [infoModalMode, setInfoModalMode] = useState<'help' | 'cassette' | 'mascot' | null>(
    null,
  );

  const handleChangeViewMode = (mode: 'command' | 'executive') => {
    setViewMode(mode);
    setActiveNav('command-center');
    try {
      localStorage.setItem(VIEW_MODE_KEY, mode);
    } catch {
      // Ignore storage errors in restricted environments
    }
  };

  const refreshAuthStatus = useCallback(async () => {
    const status = await apiClient.getAuthStatus();
    setAuthStatus(status);
    if (status.authenticated && status.user && status.env) {
      setSession((prev) => prev ?? {
        token: apiClient.getSessionToken() ?? '',
        expiresAt: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
        user: status.user!,
        env: status.env!,
      });
      apiClient.setActiveCompanyId(status.env.companyId);
      setActiveOrgId(status.env.companyId);
    }
  }, []);

  useEffect(() => {
    apiClient.setOnUnauthorized(() => {
      apiClient.setSessionToken(null);
      setSession(null);
      setBootstrap(null);
      setDashboard(null);
      void refreshAuthStatus().catch(() => {});
    });
    return () => apiClient.setOnUnauthorized(null);
  }, [refreshAuthStatus]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const status = await apiClient.getAuthStatus();
        if (!cancelled) {
          setAuthStatus(status);
          if (status.authenticated && status.user && status.env) {
            setSession({
              token: apiClient.getSessionToken() ?? '',
              expiresAt: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
              user: status.user,
              env: status.env,
            });
            apiClient.setActiveCompanyId(status.env.companyId);
            setActiveOrgId(status.env.companyId);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Failed to connect to CRAFT API kernel.',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshDashboard = useCallback(async () => {
    const snap = await apiClient.getDashboard();
    setDashboard(snap);
  }, []);

  const isAdmin = session?.user.groupXmlIds.includes('group_admin') ?? false;
  const isDedicatedFullView =
    activeNav === 'corpus' ||
    activeNav === 'governance' ||
    activeNav === 'audit' ||
    activeNav === 'admin';
  const activeModelKey =
    activeNav !== 'command-center' && !isDedicatedFullView
      ? bootstrap?.navToModel[activeNav] ?? null
      : null;
  const activeModelMeta =
    activeViews?.metadata ??
    (activeModelKey && bootstrap ? bootstrap.models[activeModelKey] ?? null : null);

  const refreshActiveModelRecords = useCallback(
    async (
      modelKey: string,
      opts?: {
        archived?: boolean;
        search?: string;
        filters?: string[];
        groupBy?: string;
        sortCol?: string;
        sortDir?: 'asc' | 'desc';
      },
    ) => {
      const archivedFlag = opts?.archived ?? includeArchived;
      const searchStr = opts?.search ?? searchQuery;
      const filterNames = opts?.filters ?? activeSearchFilters;
      const groupByStr = opts?.groupBy ?? activeGroupBy;
      const sortColStr = opts?.sortCol !== undefined ? opts.sortCol : activeSortCol;
      const sortDirStr = opts?.sortDir !== undefined ? opts.sortDir : activeSortDir;
      const order = sortColStr ? `${sortColStr} ${sortDirStr}` : undefined;

      const presets = bootstrap?.models[modelKey]?.view.searchFilters ?? [];
      const domain: DomainNode[] = [];
      for (const fname of filterNames) {
        const found = presets.find((p) => p.name === fname);
        if (found) domain.push(...found.domain);
      }

      setRecordsLoading(true);
      try {
        const [viewsRes, searchRes] = await Promise.all([
          apiClient.getViews(modelKey),
          apiClient.webSearchRead(modelKey, {
            domain,
            search: searchStr,
            order,
            groupBy: groupByStr || undefined,
            includeArchived: archivedFlag,
            limit: 200,
          }),
        ]);
        setActiveViews(viewsRes);
        setModelRecords(searchRes.records);
        setRelationLabelMap(searchRes.relations ?? {});
      } finally {
        setRecordsLoading(false);
      }
    },
    [includeArchived, searchQuery, activeSearchFilters, activeGroupBy, activeSortCol, activeSortDir, bootstrap],
  );

  // Reset search facets when switching between models
  useEffect(() => {
    setSearchQuery('');
    setActiveSearchFilters([]);
    setActiveGroupBy('');
    setActiveSortCol('');
    setActiveSortDir('asc');
    setRelationLabelMap({});
  }, [activeModelKey]);

  // Boot bootstrap & dashboard once authenticated
  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    apiClient.setActiveCompanyId(activeOrgId);
    (async () => {
      try {
        const [meta, snap] = await Promise.all([
          apiClient.getBootstrap(),
          apiClient.getDashboard(),
        ]);
        if (cancelled) return;
        setBootstrap(meta);
        setDashboard(snap);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Failed to connect to CRAFT API kernel.',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session, activeOrgId]);

  useEffect(() => {
    if (!session || !activeModelKey) {
      setActiveViews(null);
      return;
    }
    const timer = setTimeout(() => {
      refreshActiveModelRecords(activeModelKey, {
        archived: includeArchived,
        search: searchQuery,
        filters: activeSearchFilters,
        groupBy: activeGroupBy,
        sortCol: activeSortCol,
        sortDir: activeSortDir,
      }).catch((err) => {
        setActionAlert(
          err instanceof Error ? err.message : 'Unable to load model records.',
        );
      });
    }, searchQuery ? 160 : 0);
    return () => clearTimeout(timer);
  }, [
    session,
    activeModelKey,
    includeArchived,
    searchQuery,
    activeSearchFilters,
    activeGroupBy,
    activeSortCol,
    activeSortDir,
    activeOrgId,
    refreshActiveModelRecords,
  ]);

  // Live SSE Event Stream Subscription
  const sseRefreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!session) return;
    const unsubscribe = apiClient.subscribeEventStream((ev) => {
      if (ev.type === 'activity' && ev.activity) {
        const incoming = ev.activity;
        setDashboard((prev) => {
          if (!prev) return prev;
          if (prev.activities.some((a) => a.id === incoming.id)) return prev;
          return {
            ...prev,
            activities: [incoming, ...prev.activities].slice(0, 25),
          };
        });
      } else if (ev.type === 'record_mutated' || ev.type === 'agent_executed') {
        if (sseRefreshTimer.current) clearTimeout(sseRefreshTimer.current);
        sseRefreshTimer.current = setTimeout(() => {
          void refreshDashboard().catch(() => {});
        }, 250);
      }
    });
    return () => {
      if (sseRefreshTimer.current) clearTimeout(sseRefreshTimer.current);
      unsubscribe();
    };
  }, [session?.token, activeOrgId, refreshDashboard]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
      } else if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
        setAddonRegistryOpen(false);
        setDeployAgentOpen(false);
        setCreateWorkspaceOpen(false);
        setSelectedAgentId(null);
        setSelectedSubsystemId(null);
        setInfoModalMode(null);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleAuthenticated = (nextSession: AuthSessionDto) => {
    apiClient.setSessionToken(nextSession.token);
    apiClient.setActiveCompanyId(nextSession.env.companyId);
    setActiveOrgId(nextSession.env.companyId);
    setSession(nextSession);
    setLoadError(null);
    setActionAlert(null);
  };

  const handleLogout = async () => {
    await apiClient.logout().catch(() => {});
    setSession(null);
    setBootstrap(null);
    setDashboard(null);
    setActiveNav('command-center');
    await refreshAuthStatus().catch(() => {});
  };

  const handleSelectOrg = (orgId: string) => {
    apiClient.setActiveCompanyId(orgId);
    setActiveOrgId(orgId);
  };

  const activeOrg = useMemo(() => {
    if (!dashboard?.organizations.length) return null;
    return (
      dashboard.organizations.find((o) => o.id === activeOrgId) ??
      dashboard.organizations[0]
    );
  }, [dashboard, activeOrgId]);

  const selectedAgent = useMemo(
    () => dashboard?.agents.find((a) => a.id === selectedAgentId) ?? null,
    [dashboard, selectedAgentId],
  );

  const selectedSubsystem = useMemo(
    () =>
      dashboard?.healthSubsystems.find((s) => s.id === selectedSubsystemId) ?? null,
    [dashboard, selectedSubsystemId],
  );

  const allModels = useMemo(
    () => (bootstrap ? Object.values(bootstrap.models) : []),
    [bootstrap],
  );

  const runGuarded = async (fn: () => Promise<void>) => {
    setActionAlert(null);
    try {
      await fn();
    } catch (err) {
      setActionAlert(
        err instanceof Error ? err.message : 'Action was rejected by CRAFT runtime gate.',
      );
      await refreshDashboard().catch(() => {});
    }
  };

  const handleAdvanceWorkflow = (workflowId: string) =>
    runGuarded(async () => {
      await apiClient.executeAction('workflow.pipeline', workflowId, 'advance_step');
      await refreshDashboard();
      if (activeModelKey === 'workflow.pipeline') {
        await refreshActiveModelRecords('workflow.pipeline');
      }
    });

  const handleResolveSubsystem = (subsystemId: string) =>
    runGuarded(async () => {
      await apiClient.executeAction('observability.health', subsystemId, 'resolve_alert');
      await refreshDashboard();
      if (activeModelKey === 'observability.health') {
        await refreshActiveModelRecords('observability.health');
      }
    });

  const handleToggleProvider = async (providerId: AgentProviderId) => {
    const updatedProviders = await apiClient.toggleProvider(providerId);
    setDashboard((prev) =>
      prev ? { ...prev, engineeringProviders: updatedProviders } : prev,
    );
  };

  const handleCreateRecord = async (
    modelKey: string,
    values: Record<string, unknown>,
  ) => {
    setActionAlert(null);
    await apiClient.webSave(modelKey, { id: null, values });
    await refreshDashboard();
    if (activeModelKey === modelKey) {
      await refreshActiveModelRecords(modelKey);
    }
  };

  const handleSaveRecord = async (
    modelKey: string,
    payload: {
      id: string | null;
      values: Record<string, unknown>;
      one2many: Record<string, One2manyCommand[]>;
    },
  ) => {
    setActionAlert(null);
    await apiClient.webSave(modelKey, payload);
    await refreshDashboard();
    if (activeModelKey === modelKey) {
      await refreshActiveModelRecords(modelKey);
    }
  };

  const handleArchiveOrDelete = async (
    modelKey: string,
    id: string,
    mode: 'archive' | 'unlink',
  ) => {
    await runGuarded(async () => {
      await apiClient.unlinkOrArchive(modelKey, [id], mode);
      await refreshDashboard();
      if (activeModelKey === modelKey) {
        await refreshActiveModelRecords(modelKey);
      }
    });
  };

  const handleRunModelAction = async (
    modelKey: string,
    actionName: string,
    recordId?: string,
    payload: Record<string, unknown> = {},
  ) => {
    if (!recordId) return;
    await runGuarded(async () => {
      await apiClient.executeAction(modelKey, recordId, actionName, payload);
      await refreshDashboard();
      if (activeModelKey === modelKey) {
        await refreshActiveModelRecords(modelKey);
      }
    });
  };

  const handleExecuteLiveAgent = async (agentId: string, objective: string) => {
    const result = await apiClient.executeLiveAgent(agentId, objective);
    await refreshDashboard();
    if (activeModelKey === 'intelligence.agent') {
      await refreshActiveModelRecords('intelligence.agent');
    }
    return result;
  };

  const handleApplyAgentProposal = async (
    agentId: string,
    proposal: AgentProposedActionDto,
  ) => {
    const res = await apiClient.applyAgentAction(agentId, {
      proposalId: proposal.id,
      title: proposal.title,
      operation: proposal.operation,
      model: proposal.model,
      recordId: proposal.recordId,
      actionName: proposal.actionName,
      values: proposal.values ?? {},
      chatterBody: proposal.chatterBody,
    });
    await refreshDashboard();
    if (activeModelKey && (activeModelKey === res.model || activeModelKey === 'intelligence.agent')) {
      await refreshActiveModelRecords(activeModelKey);
    }
    return { model: res.model, recordId: res.recordId };
  };

  const handleOpenLinkedRecord = useCallback(
    (targetModel: string, recordId: string) => {
      const targetMeta = bootstrap?.models[targetModel];
      if (!targetMeta) return;
      setPendingOpenRecord({ model: targetModel, id: recordId });
      setActiveNav(targetMeta.navId);
    },
    [bootstrap],
  );

  const handleCreateWorkspace = async (
    name: string,
    icon: WorkspaceDto['icon'],
  ) => {
    const ws = await apiClient.createWorkspace(name, icon);
    setActiveWorkspaceId(ws.id);
    await refreshDashboard();
  };

  const handleResetDemoData = async () => {
    const fresh = await apiClient.resetDemoData();
    setDashboard(fresh);
    if (activeModelKey) {
      await refreshActiveModelRecords(activeModelKey);
    }
  };

  const handleCommandSelect = (result: OpsCommandResult) => {
    if (result.kind === 'module' && result.targetNav) {
      setActiveNav(result.targetNav);
    } else if (result.kind === 'workflow' && result.entityId) {
      handleAdvanceWorkflow(result.entityId);
    } else if (result.kind === 'agent' && result.entityId) {
      setSelectedAgentId(result.entityId);
    } else if (result.kind === 'action') {
      if (result.entityId === 'addon-registry') setAddonRegistryOpen(true);
      if (result.entityId === 'deploy-agent') setDeployAgentOpen(true);
    }
  };

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#07090E] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md rounded-lg border border-rose-500/50 bg-[#0D1019] p-6 space-y-3 text-center">
          <h1 className="font-[var(--font-display)] font-bold text-lg text-white">
            Unable to Connect to CRAFT API Kernel
          </h1>
          <p className="text-xs text-slate-400">{loadError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 chamfer-sm bg-[#D4FF00] text-[#07090E] text-xs font-bold"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (!authStatus) {
    return (
      <div className="min-h-screen bg-[#07090E] text-slate-100 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="font-[var(--font-display)] font-bold text-lg tracking-[0.16em] text-[#D4FF00]">
            CRAFT COMPANY OS
          </div>
          <div className="font-mono text-xs text-slate-400">
            Verifying Kernel Session State...
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <AuthGateScreen
        status={authStatus}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  if (!bootstrap || !dashboard || !activeOrg) {
    return (
      <div className="min-h-screen bg-[#07090E] text-slate-100 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="font-[var(--font-display)] font-bold text-lg tracking-[0.16em] text-[#D4FF00]">
            CRAFT COMPANY OS
          </div>
          <div className="font-mono text-xs text-slate-400">
            Booting Addon Kernel &amp; Metadata UI...
          </div>
        </div>
      </div>
    );
  }

  const agentMetadata = bootstrap.models['intelligence.agent'];
  const allowedOrganizations = dashboard.organizations.filter((org) =>
    session.user.allowedCompanyIds.includes(org.id),
  );
  const visibleOrganizations =
    allowedOrganizations.length > 0 ? allowedOrganizations : dashboard.organizations;

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 flex flex-col cyber-grid-bg">
      <TopBar
        version={bootstrap.version}
        addonCount={bootstrap.addons.length}
        organizations={visibleOrganizations}
        activeOrg={activeOrg}
        activeNav={activeNav}
        viewMode={viewMode}
        onChangeViewMode={handleChangeViewMode}
        onSelectOrg={handleSelectOrg}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        notifications={dashboard.notifications}
        onMarkAllRead={async () => {
          const updated = await apiClient.markAllNotificationsRead();
          setDashboard((prev) =>
            prev ? { ...prev, notifications: updated } : prev,
          );
        }}
        onOpenHelp={() => setInfoModalMode('help')}
        onOpenAddons={() => setAddonRegistryOpen(true)}
        onOpenGovernance={() => setActiveNav('governance')}
        onOpenCorpus={() => setActiveNav('corpus')}
        onOpenAudit={() => setActiveNav('audit')}
        onOpenAdmin={() => setActiveNav('admin')}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        onResetDemoData={handleResetDemoData}
        currentUser={session.user}
        onLogout={() => void handleLogout()}
      />

      <div className="flex flex-1 min-h-0">
        <LeftSidebar
          navigation={bootstrap.navigation}
          activeNav={activeNav}
          onSelectNav={setActiveNav}
          workspaces={dashboard.workspaces}
          activeWorkspaceId={activeWorkspaceId}
          onSelectWorkspace={setActiveWorkspaceId}
          onOpenCreateWorkspace={() => setCreateWorkspaceOpen(true)}
          onOpenCassetteInfo={() => setInfoModalMode('cassette')}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          isAdmin={isAdmin}
        />

        <div className="flex-1 min-w-0 p-3 flex flex-col xl:flex-row gap-3">
          <main className="flex-1 min-w-0 space-y-3">
            {actionAlert && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-rose-500/12 border border-rose-500/45 flex items-center justify-between gap-3 text-xs text-rose-100"
              >
                <span>{actionAlert}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActionAlert(null);
                      setActiveNav('audit');
                    }}
                    className="underline text-cyan-200 font-semibold"
                  >
                    Audit Trail
                  </button>
                  <button
                    type="button"
                    onClick={() => setActionAlert(null)}
                    className="text-slate-300 hover:text-white"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {activeNav === 'corpus' ? (
              <CorpusView
                onBack={() => setActiveNav('command-center')}
                onEvaluated={refreshDashboard}
              />
            ) : activeNav === 'governance' ? (
              <GovernanceView
                onBack={() => setActiveNav('command-center')}
                onGateExecuted={refreshDashboard}
              />
            ) : activeNav === 'audit' ? (
              <AuditTrailView onBack={() => setActiveNav('command-center')} />
            ) : activeNav === 'admin' ? (
              <AdminConsoleView onBack={() => setActiveNav('command-center')} />
            ) : activeNav === 'command-center' || !activeModelMeta ? (
              viewMode === 'executive' ? (
                <ExecutiveOverview
                  organization={activeOrg}
                  liveKpis={dashboard.liveKpis}
                  workflows={dashboard.workflows}
                  agents={dashboard.agents}
                  healthSubsystems={dashboard.healthSubsystems}
                  recentDecisions={dashboard.recentDecisions}
                  onNavigate={setActiveNav}
                  onAdvanceWorkflow={handleAdvanceWorkflow}
                  onInspectAgent={(agent) => setSelectedAgentId(agent.id)}
                />
              ) : (
                <CommandCenterStage
                  models={allModels}
                  highlightedLayer={highlightedLayer}
                  onHighlightLayer={setHighlightedLayer}
                  onSelectModule={setActiveNav}
                  onMascotClick={() => setInfoModalMode('mascot')}
                  providers={dashboard.engineeringProviders}
                  onToggleProvider={handleToggleProvider}
                  workflows={dashboard.workflows}
                  onAdvanceWorkflow={handleAdvanceWorkflow}
                  healthSubsystems={dashboard.healthSubsystems}
                  onInspectSubsystem={(sub) => setSelectedSubsystemId(sub.id)}
                  organization={activeOrg}
                  liveKpis={dashboard.liveKpis}
                  timeframe={metricsTimeframe}
                  onChangeTimeframe={setMetricsTimeframe}
                />
              )
            ) : (
              <MetadataModelView
                key={activeModelMeta.model}
                metadata={activeModelMeta}
                childMetadataMap={bootstrap.models}
                records={modelRecords}
                relations={activeViews?.relations}
                relationLabelMap={relationLabelMap}
                permissions={activeViews?.permissions}
                loading={recordsLoading}
                includeArchived={includeArchived}
                onToggleArchived={setIncludeArchived}
                searchQuery={searchQuery}
                onSearchQueryChange={setSearchQuery}
                activeFilters={activeSearchFilters}
                onToggleFilter={(fname) =>
                  setActiveSearchFilters((prev) =>
                    prev.includes(fname)
                      ? prev.filter((x) => x !== fname)
                      : [...prev, fname],
                  )
                }
                groupByField={activeGroupBy}
                onGroupByChange={setActiveGroupBy}
                initialRecordId={
                  pendingOpenRecord?.model === activeModelMeta.model
                    ? pendingOpenRecord.id
                    : null
                }
                onConsumeInitialRecordId={() => setPendingOpenRecord(null)}
                onOpenRelation={handleOpenLinkedRecord}
                onBack={() => setActiveNav('command-center')}
                onCreateRecord={(values) =>
                  handleCreateRecord(activeModelMeta.model, values)
                }
                onSaveRecord={(payload) =>
                  handleSaveRecord(activeModelMeta.model, payload)
                }
                onLoadRecordDetail={(id) =>
                  apiClient.readRecord(activeModelMeta.model, id)
                }
                onArchiveOrDelete={(id, mode) =>
                  handleArchiveOrDelete(activeModelMeta.model, id, mode)
                }
                onOnchange={(payload) =>
                  apiClient.onchange(activeModelMeta.model, payload)
                }
                onLoadReadGroup={(req) =>
                  apiClient.readGroup(activeModelMeta.model, req)
                }
                onPostChatterMessage={(recId, body) =>
                  apiClient.postChatterMessage(activeModelMeta.model, recId, body).then(() => {})
                }
                onScheduleActivity={(recId, input) =>
                  apiClient.scheduleActivity(activeModelMeta.model, recId, input).then(() => {})
                }
                sortColumn={activeSortCol}
                sortDirection={activeSortDir}
                onSortChange={(col, dir) => {
                  setActiveSortCol(col);
                  setActiveSortDir(dir);
                }}
                onNavigateSmartButton={(btn) => {
                  if (btn.targetNavId) {
                    setActiveNav(btn.targetNavId as NavSectionId);
                  } else if (btn.targetModel && bootstrap.models[btn.targetModel]?.navId) {
                    setActiveNav(bootstrap.models[btn.targetModel].navId as NavSectionId);
                  }
                }}
                onUploadAttachment={async (model, recordId, file) => {
                  const reader = new FileReader();
                  const base64 = await new Promise<string>((resolve, reject) => {
                    reader.onload = () => {
                      const result = reader.result as string;
                      const payload = result.split(',')[1] ?? '';
                      resolve(payload);
                    };
                    reader.onerror = reject;
                    reader.readAsDataURL(file);
                  });
                  await apiClient.uploadAttachment(model, recordId, {
                    name: file.name,
                    mimetype: file.type || 'application/octet-stream',
                    contentBase64: base64,
                  });
                }}
                onDownloadAttachment={(attId, filename) =>
                  apiClient.downloadAttachment(attId, filename)
                }
                onDeleteAttachment={(attId) =>
                  apiClient.deleteAttachment(attId).then(() => {})
                }
                onRunAction={(actionName, recordId, payload) =>
                  handleRunModelAction(
                    activeModelMeta.model,
                    actionName,
                    recordId,
                    payload,
                  )
                }
              />
            )}
          </main>

          {!isDedicatedFullView && (
            <RightRail
              agents={dashboard.agents}
              onSelectAgent={(agent) => setSelectedAgentId(agent.id)}
              onOpenDeployAgent={() => setDeployAgentOpen(true)}
              onManageAgents={() => setActiveNav('intelligence')}
              activities={dashboard.activities}
              activityFilter={activityFilter}
              onChangeActivityFilter={setActivityFilter}
              onViewAllActivity={() => setActiveNav('audit')}
            />
          )}
        </div>
      </div>

      {/* Modals & Drawers */}
      <CommandPaletteModal
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        models={allModels}
        workflows={dashboard.workflows}
        agents={dashboard.agents}
        onSelectResult={handleCommandSelect}
      />

      <AddonRegistryModal
        open={addonRegistryOpen}
        onClose={() => setAddonRegistryOpen(false)}
        addons={bootstrap.addons}
        loadOrder={bootstrap.loadOrder}
        models={bootstrap.models}
        onJumpToModel={setActiveNav}
      />

      <AgentInspectorDrawer
        agent={selectedAgent}
        onClose={() => setSelectedAgentId(null)}
        onTogglePause={(agentId) =>
          handleRunModelAction('intelligence.agent', 'toggle_pause', agentId)
        }
        onDispatchTask={(agentId, task) =>
          handleRunModelAction('intelligence.agent', 'dispatch_task', agentId, {
            task,
          })
        }
        onRunLiveAi={handleExecuteLiveAgent}
        onApplyProposal={handleApplyAgentProposal}
        onOpenLinkedRecord={handleOpenLinkedRecord}
        onOpenAudit={() => setActiveNav('audit')}
      />

      {agentMetadata && (
        <MetadataFormModal
          open={deployAgentOpen}
          metadata={agentMetadata}
          onClose={() => setDeployAgentOpen(false)}
          onSubmit={(values) => handleCreateRecord('intelligence.agent', values)}
        />
      )}

      <CreateWorkspaceModal
        open={createWorkspaceOpen}
        onClose={() => setCreateWorkspaceOpen(false)}
        onCreate={handleCreateWorkspace}
      />

      <HealthInspectorModal
        subsystem={selectedSubsystem}
        onClose={() => setSelectedSubsystemId(null)}
        onResolve={handleResolveSubsystem}
        onOpenObservability={() => setActiveNav('observability')}
      />

      <InfoModal
        mode={infoModalMode}
        onClose={() => setInfoModalMode(null)}
        onQuickJump={setActiveNav}
        onOpenAddons={() => setAddonRegistryOpen(true)}
      />
    </div>
  );
}
