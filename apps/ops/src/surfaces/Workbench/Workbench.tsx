import React from 'react';
import { MetadataModelView, type MetadataModelViewProps } from '@craft/ui';
import { useWorkspace } from '../../workspace/WorkspaceProvider';
import { Building } from 'lucide-react';

export interface WorkbenchProps extends MetadataModelViewProps {}

/**
 * Workbench surface: the metadata-driven record stage for business modules.
 * It wraps MetadataModelView and surfaces the active workspace context so the
 * operator always knows which saved scope is applied to the queries.
 */
export const Workbench: React.FC<WorkbenchProps> = (props) => {
  const { activeWorkspace } = useWorkspace();

  return (
    <div className="space-y-2" data-testid="workbench-surface">
      <div className="flex items-center gap-2 text-[11px] font-mono text-muted px-1">
        <Building className="w-3 h-3 text-signal-primary" aria-hidden="true" />
        <span>
          Workspace:{' '}
          <strong className="text-signal-primary font-semibold">
            {activeWorkspace?.name ?? 'Company'}
          </strong>
        </span>
        {activeWorkspace && (
          <span className="text-muted">
            · {activeWorkspace.icon} · scoped records only
          </span>
        )}
      </div>
      <MetadataModelView {...props} />
    </div>
  );
};

export default Workbench;
