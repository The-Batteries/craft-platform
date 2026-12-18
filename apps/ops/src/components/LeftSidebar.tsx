import React from 'react';
import {
  Home,
  Users,
  Boxes,
  Network,
  Landmark,
  GitBranch,
  Sparkles,
  MessageSquare,
  Gauge,
  Sun,
  Code2,
  Plus,
  Building,
  Package,
  Cog,
  TrendingUp,
  Wallet,
  X,
  Scale,
  Shield,
  ShieldCheck,
  FileCheck2,
  Radar,
} from 'lucide-react';
import { AddonNavItem, NavSectionId, WorkspaceDto } from '@craft/contract';
import { CraftHexLogo } from '@craft/ui';
import { OPS_ASSETS } from '../lib/dashboardLogic';

interface LeftSidebarProps {
  navigation: AddonNavItem[];
  activeNav: NavSectionId;
  onSelectNav: (id: NavSectionId) => void;
  workspaces: WorkspaceDto[];
  activeWorkspaceId: string;
  onSelectWorkspace: (id: string) => void;
  onOpenCreateWorkspace: () => void;
  onOpenCassetteInfo: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  isAdmin?: boolean;
}

function getNavIcon(icon: string) {
  switch (icon) {
    case 'home':
      return Home;
    case 'users':
      return Users;
    case 'boxes':
      return Boxes;
    case 'network':
      return Network;
    case 'landmark':
      return Landmark;
    case 'git-branch':
      return GitBranch;
    case 'sparkles':
      return Sparkles;
    case 'message-square':
      return MessageSquare;
    case 'gauge':
      return Gauge;
    case 'sun':
      return Sun;
    case 'code':
      return Code2;
    case 'radar':
      return Radar;
    default:
      return Package;
  }
}

function getWorkspaceIcon(icon: WorkspaceDto['icon']) {
  switch (icon) {
    case 'company':
      return Building;
    case 'engineering':
      return Code2;
    case 'product':
      return Package;
    case 'operations':
      return Cog;
    case 'growth':
      return TrendingUp;
    case 'finance':
      return Wallet;
  }
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  navigation,
  activeNav,
  onSelectNav,
  workspaces,
  activeWorkspaceId,
  onSelectWorkspace,
  onOpenCreateWorkspace,
  onOpenCassetteInfo,
  mobileOpen,
  onCloseMobile,
  isAdmin = false,
}) => {
  const sidebarContent = (
    <div className="h-full flex flex-col bg-[#0B0D14] border-r border-slate-800/90 select-none">
      {/* Brand Lockup */}
      <div className="relative px-3.5 pt-3.5 pb-3 border-b border-slate-800/80 overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute top-0 right-0 w-10 h-full opacity-90 pointer-events-none"
          style={{
            background:
              'linear-gradient(135deg, transparent 48%, rgba(255,31,142,0.85) 49%, rgba(255,31,142,0.85) 62%, transparent 63%, transparent 74%, rgba(255,31,142,0.45) 75%)',
          }}
        />
        <div className="flex items-center justify-between relative z-10">
          <button
            type="button"
            onClick={() => {
              onSelectNav('command-center');
              onCloseMobile();
            }}
            className="flex items-center gap-2.5 text-left group"
          >
            <CraftHexLogo size={34} glow />
            <div>
              <div className="font-[var(--font-display)] font-bold text-lg leading-none tracking-[0.12em] text-white group-hover:text-[#D4FF00] transition-colors">
                CRAFT
              </div>
              <div className="font-[var(--font-display)] text-[10px] tracking-[0.18em] text-slate-400 mt-0.5">
                COMPANY OS
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-1 rounded text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Addon-Driven Navigation */}
      <nav
        aria-label="Primary OS modules"
        className="px-2.5 py-2.5 space-y-0.5 flex-shrink-0"
      >
        {navigation.map((item) => {
          const Icon = getNavIcon(item.icon);
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectNav(item.id);
                onCloseMobile();
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-2.5 px-3 py-[7px] text-[13px] font-medium transition-all whitespace-nowrap ${
                isActive
                  ? 'chamfer-sm bg-[#D4FF00] text-[#080A10] font-bold shadow-[0_0_18px_rgba(212,255,0,0.35)]'
                  : 'rounded text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-[#080A10]' : 'text-slate-400'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Governance, Corpus & Audit Dedicated Views */}
      <div className="px-2.5 py-2 border-t border-slate-800/80 space-y-0.5 flex-shrink-0">
        <div className="px-1.5 pb-1 text-[10px] font-mono uppercase tracking-wider text-slate-500">
          Governance &amp; Audit
        </div>
        {[
          { id: 'corpus' as const, label: 'Divine Corpus', Icon: Scale },
          { id: 'governance' as const, label: 'Governance', Icon: ShieldCheck },
          { id: 'audit' as const, label: 'Audit Trail', Icon: FileCheck2 },
          ...(isAdmin
            ? [{ id: 'admin' as const, label: 'Administration', Icon: Shield }]
            : []),
        ].map(({ id, label, Icon }) => {
          const isActive = activeNav === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onSelectNav(id);
                onCloseMobile();
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-2.5 px-3 py-[6px] text-[12.5px] font-medium transition-all whitespace-nowrap ${
                isActive
                  ? 'chamfer-sm bg-[#D4FF00] text-[#080A10] font-bold shadow-[0_0_14px_rgba(212,255,0,0.3)]'
                  : 'rounded text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#080A10]' : 'text-cyan-300'}`} />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Workspaces */}
      <div className="px-3 pt-2.5 pb-2 border-t border-slate-800/80 flex-1 overflow-y-auto">
        <div className="flex items-center justify-between mb-1.5 px-1">
          <span className="text-[11px] font-semibold tracking-wider text-slate-400">
            Workspaces
          </span>
          <button
            type="button"
            onClick={onOpenCreateWorkspace}
            aria-label="Create workspace"
            className="w-5 h-5 rounded hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-[#D4FF00] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-0.5">
          {workspaces.map((ws) => {
            const Icon = getWorkspaceIcon(ws.icon);
            const active = ws.id === activeWorkspaceId;
            return (
              <button
                key={ws.id}
                type="button"
                onClick={() => {
                  onSelectWorkspace(ws.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded text-xs transition-colors ${
                  active
                    ? 'bg-slate-800/90 text-white font-semibold border border-slate-700/80'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/45 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      active ? 'text-[#D4FF00]' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{ws.name}</span>
                </span>
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    active
                      ? 'bg-[#D4FF00] shadow-[0_0_6px_#D4FF00]'
                      : 'bg-slate-500/80'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* RockSoul DX Cassette Footer */}
      <div className="p-2.5 border-t border-slate-800/80 bg-[#080A10]">
        <button
          type="button"
          onClick={onOpenCassetteInfo}
          aria-label="RockSoul DX The Living Universe deck"
          className="w-full group relative rounded-md overflow-hidden border border-slate-800/90 hover:border-[#FF1F8E]/60 transition-all bg-[#07090F] p-2 text-center"
        >
          <div className="w-full h-20 overflow-hidden rounded-sm mb-1.5 flex items-center justify-center bg-[#07090F]">
            <img
              src={OPS_ASSETS.cassetteArt}
              alt="RockSoul DX retro cyberpunk cassette artwork"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-105 group-hover:scale-110 transition-transform duration-300"
            />
          </div>
          <div className="font-[var(--font-display)] font-bold text-xs tracking-[0.14em] text-[#FF3CA6] leading-tight">
            ROCKSOUL DX
          </div>
          <div className="font-mono text-[9px] tracking-[0.18em] text-cyan-300/90 mt-0.5">
            THE LIVING UNIVERSE
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[212px] xl:w-[222px] shrink-0 h-[calc(100vh-3rem)] sticky top-12">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[250px] max-w-[82vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
