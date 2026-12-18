import type { AddonNavItem, NavSectionId } from '@craft/contract';

export type SurfaceId = 'deck' | 'workbench' | 'canvas' | 'observatory' | 'studio';

export type DestinationGroup = 'primary' | 'governance' | 'admin';

export interface Destination {
  id: NavSectionId;
  label: string;
  surface: SurfaceId;
  group: DestinationGroup;
  icon: string;
}

export const SURFACE_BY_NAV: Record<NavSectionId, SurfaceId> = {
  'command-center': 'deck',
  organization: 'workbench',
  resources: 'workbench',
  relationships: 'workbench',
  finance: 'workbench',
  workflow: 'workbench',
  intelligence: 'workbench',
  communication: 'workbench',
  observability: 'observatory',
  integrations: 'workbench',
  engineering: 'workbench',
  corpus: 'observatory',
  governance: 'observatory',
  audit: 'observatory',
  admin: 'studio',
  canvas: 'canvas',
  studio: 'studio',
  strategy: 'workbench',
};

const GOVERNANCE_DESTINATIONS: Array<Omit<Destination, 'group' | 'surface'>> = [
  { id: 'corpus', label: 'Divine Corpus', icon: 'scale' },
  { id: 'governance', label: 'Governance', icon: 'shield-check' },
  { id: 'audit', label: 'Audit Trail', icon: 'file-check' },
];

const ADMIN_DESTINATION: Omit<Destination, 'group' | 'surface'> = {
  id: 'admin',
  label: 'Administration',
  icon: 'shield',
};

export function surfaceForNav(id: NavSectionId): SurfaceId {
  return SURFACE_BY_NAV[id] ?? 'workbench';
}

export function buildDestinations(
  navigation: AddonNavItem[],
  options: { isAdmin?: boolean } = {},
): Destination[] {
  const byId = new Map<NavSectionId, Destination>();

  for (const item of navigation) {
    if (byId.has(item.id)) continue;
    byId.set(item.id, {
      id: item.id,
      label: item.label,
      surface: surfaceForNav(item.id),
      group: 'primary',
      icon: item.icon,
    });
  }

  for (const entry of GOVERNANCE_DESTINATIONS) {
    if (byId.has(entry.id)) continue;
    byId.set(entry.id, { ...entry, surface: surfaceForNav(entry.id), group: 'governance' });
  }

  if (options.isAdmin && !byId.has('admin')) {
    byId.set('admin', {
      ...ADMIN_DESTINATION,
      surface: surfaceForNav('admin'),
      group: 'admin',
    });
  }

  return [...byId.values()];
}

export function findDestination(
  destinations: Destination[],
  id: NavSectionId,
): Destination | null {
  return destinations.find((destination) => destination.id === id) ?? null;
}

