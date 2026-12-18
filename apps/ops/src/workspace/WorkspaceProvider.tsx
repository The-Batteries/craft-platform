import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { WorkspaceDto, WorkspaceLayoutPrefsDto } from '@craft/contract';
import { apiClient } from '../lib/apiClient';

export interface WorkspaceContextValue {
  activeWorkspaceId: string;
  workspaces: WorkspaceDto[];
  activeWorkspace: WorkspaceDto | null;
  modelScopes: Record<string, import('@craft/contract').DomainNode[]>;
  pinnedRecordIds: string[];
  layoutPrefs: WorkspaceLayoutPrefsDto;
  selectWorkspace: (id: string) => void;
  refreshContext: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export interface WorkspaceProviderProps {
  activeWorkspaceId: string;
  workspaces: WorkspaceDto[];
  onSelectWorkspace: (id: string) => void;
  children: React.ReactNode;
}

export const WorkspaceProvider: React.FC<WorkspaceProviderProps> = ({
  activeWorkspaceId,
  workspaces,
  onSelectWorkspace,
  children,
}) => {
  const [modelScopes, setModelScopes] = useState<
    Record<string, import('@craft/contract').DomainNode[]>
  >({});
  const [pinnedRecordIds, setPinnedRecordIds] = useState<string[]>([]);
  const [layoutPrefs, setLayoutPrefs] = useState<WorkspaceLayoutPrefsDto>({});

  const refreshContext = useCallback(async () => {
    const context = await apiClient.getWorkspaceContext(activeWorkspaceId);
    setModelScopes(context.modelScopes);
    setPinnedRecordIds(context.pinnedRecordIds);
    setLayoutPrefs(context.layoutPrefs);
  }, [activeWorkspaceId]);

  useEffect(() => {
    let cancelled = false;
    apiClient
      .getWorkspaceContext(activeWorkspaceId)
      .then((context) => {
        if (cancelled) return;
        setModelScopes(context.modelScopes);
        setPinnedRecordIds(context.pinnedRecordIds);
        setLayoutPrefs(context.layoutPrefs);
      })
      .catch(() => {
        if (cancelled) return;
        setModelScopes({});
        setPinnedRecordIds([]);
        setLayoutPrefs({});
      });
    return () => {
      cancelled = true;
    };
  }, [activeWorkspaceId]);

  const activeWorkspace = useMemo(
    () => workspaces.find((workspace) => workspace.id === activeWorkspaceId) ?? null,
    [workspaces, activeWorkspaceId],
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      activeWorkspaceId,
      workspaces,
      activeWorkspace,
      modelScopes,
      pinnedRecordIds,
      layoutPrefs,
      selectWorkspace: onSelectWorkspace,
      refreshContext,
    }),
    [
      activeWorkspaceId,
      workspaces,
      activeWorkspace,
      modelScopes,
      pinnedRecordIds,
      layoutPrefs,
      onSelectWorkspace,
      refreshContext,
    ],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export function useWorkspace(): WorkspaceContextValue {
  const value = useContext(WorkspaceContext);
  if (!value) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider.');
  }
  return value;
}

