import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  ChevronDown,
  HelpCircle,
  Menu,
  Search,
  Check,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  Building2,
  Package,
  Scale,
  Shield,
  ShieldCheck,
  LogOut,
} from 'lucide-react';
import {
  NavSectionId,
  NotificationDto,
  OrganizationDto,
  ResUserDto,
} from '@craft/contract';
import { CraftHexLogo } from '@craft/ui';
import { OPS_ASSETS } from '../lib/dashboardLogic';

interface TopBarProps {
  version: string;
  addonCount: number;
  organizations: OrganizationDto[];
  activeOrg: OrganizationDto;
  activeNav: NavSectionId;
  viewMode: 'command' | 'executive';
  onChangeViewMode: (mode: 'command' | 'executive') => void;
  onSelectOrg: (orgId: string) => void;
  onOpenCommandPalette: () => void;
  notifications: NotificationDto[];
  onMarkAllRead: () => void;
  onOpenHelp: () => void;
  onOpenAddons: () => void;
  onOpenGovernance: () => void;
  onOpenCorpus: () => void;
  onOpenAudit: () => void;
  onOpenMobileMenu: () => void;
  onResetDemoData: () => void;
  currentUser?: ResUserDto | null;
  onOpenAdmin?: () => void;
  onLogout?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  version,
  addonCount,
  organizations,
  activeOrg,
  activeNav,
  viewMode,
  onChangeViewMode,
  onSelectOrg,
  onOpenCommandPalette,
  notifications,
  onMarkAllRead,
  onOpenHelp,
  onOpenAddons,
  onOpenGovernance,
  onOpenCorpus,
  onOpenAudit,
  onOpenMobileMenu,
  onResetDemoData,
  currentUser,
  onOpenAdmin,
  onLogout,
}) => {
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOrgMenuOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 h-12 w-full bg-[#090B12]/95 backdrop-blur-md border-b border-slate-800/90 flex items-center justify-between px-3 lg:px-4 gap-3"
    >
      {/* Left: Mobile drawer toggle + CRAFT version + Org Switcher */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:flex items-center gap-2 pr-3 border-r border-slate-800/90 shrink-0">
          <CraftHexLogo size={18} />
          <span className="font-[var(--font-display)] font-bold text-xs tracking-wider text-slate-100 whitespace-nowrap">
            CRAFT
          </span>
          <span className="font-mono text-[11px] text-slate-400 whitespace-nowrap">
            v{version}
          </span>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setOrgMenuOpen((v) => !v);
              setNotifOpen(false);
              setProfileOpen(false);
            }}
            aria-expanded={orgMenuOpen}
            aria-label="Switch organization"
            className="flex items-center gap-2 px-2.5 sm:px-3 py-1.5 bg-[#121622] hover:bg-[#181D2C] border border-slate-700/80 hover:border-[#D4FF00]/50 rounded text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <span className="w-4 h-4 rounded-sm bg-[#D4FF00]/15 border border-[#D4FF00]/50 flex items-center justify-center">
              <Building2 className="w-2.5 h-2.5 text-[#D4FF00]" />
            </span>
            <span className="max-w-[88px] sm:max-w-[170px] truncate font-medium">
              {activeOrg.name}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {orgMenuOpen && (
            <div
              role="menu"
              className="absolute left-0 mt-1.5 w-60 bg-[#0E121D] border border-slate-700/90 shadow-2xl rounded-md py-1.5 z-50"
            >
              <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Active Company OS Tenant
              </div>
              {organizations.map((org) => {
                const selected = org.id === activeOrg.id;
                return (
                  <button
                    key={org.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSelectOrg(org.id);
                      setOrgMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2 flex items-center justify-between text-left text-xs transition-colors ${
                      selected
                        ? 'bg-[#D4FF00]/12 text-[#D4FF00]'
                        : 'text-slate-200 hover:bg-slate-800/70'
                    }`}
                  >
                    <div>
                      <div className="font-semibold">{org.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {org.tagline}
                      </div>
                    </div>
                    {selected && <Check className="w-3.5 h-3.5 text-[#D4FF00]" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Center: Omnibox Command Bar */}
      <button
        type="button"
        onClick={onOpenCommandPalette}
        aria-label="Open CRAFT Command Palette"
        className="flex-1 min-w-0 max-w-[540px] h-8 px-2 sm:px-2.5 bg-[#0D1018] hover:bg-[#131826] border border-slate-700/80 hover:border-cyan-400/60 rounded flex items-center gap-1.5 sm:gap-2.5 text-left transition-all group"
      >
        <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-slate-800/90 border border-slate-700 font-mono text-[10px] font-semibold text-slate-200 shrink-0">
          ⌘ K
        </span>
        <Search className="w-3.5 h-3.5 text-slate-400 sm:hidden shrink-0" />
        <span className="text-xs text-slate-400 group-hover:text-slate-200 truncate flex-1 hidden sm:inline">
          Ask CRAFT, search company, run agent, or execute workflow...
        </span>
        <span className="text-xs text-slate-400 truncate flex-1 sm:hidden">
          Ask CRAFT...
        </span>
        <Search className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 shrink-0 hidden sm:block" />
      </button>

      {/* Right: Mode Switcher, Addons, Corpus, Governance, Notifications, Profile */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div
          role="group"
          aria-label="Home workspace mode"
          className="hidden xl:inline-flex items-center rounded bg-[#0D1018] border border-slate-700/80 p-0.5"
        >
          <button
            type="button"
            onClick={() => onChangeViewMode('command')}
            aria-pressed={activeNav === 'command-center' && viewMode === 'command'}
            className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors ${
              activeNav === 'command-center' && viewMode === 'command'
                ? 'bg-[#D4FF00] text-[#07090E]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Command
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('executive')}
            aria-pressed={activeNav === 'command-center' && viewMode === 'executive'}
            className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors ${
              activeNav === 'command-center' && viewMode === 'executive'
                ? 'bg-cyan-400 text-[#07090E]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Executive
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenAddons}
          aria-label="Open Addon Kernel Registry"
          title={`Loaded Odoo-style Addons (${addonCount})`}
          className="hidden lg:inline-flex items-center gap-1.5 px-2.5 h-8 rounded bg-[#121622] hover:bg-[#181D2C] border border-slate-700/80 hover:border-cyan-400/60 text-xs text-slate-200 transition-colors whitespace-nowrap"
        >
          <Package className="w-3.5 h-3.5 text-cyan-400" />
          <span className="font-mono text-[11px] tabular-nums">
            {addonCount} Addons
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenCorpus}
          aria-label="Open Divine Corpus and Scoring Matrix View"
          aria-current={activeNav === 'corpus' ? 'page' : undefined}
          className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 h-8 rounded border text-xs transition-colors whitespace-nowrap ${
            activeNav === 'corpus'
              ? 'bg-cyan-400/20 border-cyan-300 text-cyan-100 font-semibold'
              : 'bg-[#121622] hover:bg-[#181D2C] border-cyan-400/40 hover:border-cyan-400/80 text-slate-100'
          }`}
        >
          <Scale className="w-3.5 h-3.5 text-cyan-300" />
          <span className="font-mono text-[11px]">Corpus Matrix</span>
        </button>

        <button
          type="button"
          onClick={onOpenGovernance}
          aria-label="Open Enterprise Governance View"
          aria-current={activeNav === 'governance' ? 'page' : undefined}
          className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 h-8 rounded border text-xs transition-colors whitespace-nowrap ${
            activeNav === 'governance'
              ? 'bg-[#D4FF00]/20 border-[#D4FF00] text-[#D4FF00] font-semibold'
              : 'bg-[#121622] hover:bg-[#181D2C] border-[#D4FF00]/40 hover:border-[#D4FF00]/80 text-slate-100'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-[#D4FF00]" />
          <span className="font-mono text-[11px]">Enterprise</span>
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              setOrgMenuOpen(false);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            aria-expanded={notifOpen}
            className="relative w-8 h-8 rounded hover:bg-slate-800/80 flex items-center justify-center text-slate-300 hover:text-white transition-colors"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#FF1F8E] ring-2 ring-[#090B12]" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-1.5 w-80 bg-[#0E121D] border border-slate-700/90 shadow-2xl rounded-md overflow-hidden z-50">
              <div className="px-3 py-2.5 border-b border-slate-800 flex items-center justify-between">
                <span className="font-[var(--font-display)] text-xs font-bold tracking-wide text-slate-100">
                  Notifications ({unreadCount} unread)
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="text-[11px] text-cyan-400 hover:text-cyan-300 font-medium"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="divide-y divide-slate-800/80 max-h-72 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`px-3 py-2.5 text-xs ${
                      n.read ? 'opacity-70' : 'bg-slate-900/50'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {n.severity === 'warning' ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 mt-0.5 shrink-0" />
                      ) : n.severity === 'success' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5 text-cyan-400 mt-0.5 shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-slate-100">{n.title}</div>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                          {n.detail}
                        </p>
                        <div className="text-[10px] font-mono text-slate-500 mt-1">
                          {n.time}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenHelp}
          aria-label="Open CRAFT OS Guide and Shortcuts"
          className="hidden sm:flex w-8 h-8 rounded hover:bg-slate-800/80 items-center justify-center text-slate-300 hover:text-white transition-colors"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        {/* User Avatar */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((v) => !v);
              setNotifOpen(false);
              setOrgMenuOpen(false);
            }}
            aria-label="Account menu"
            aria-expanded={profileOpen}
            className="flex items-center gap-1.5 pl-1 pr-1.5 py-0.5 rounded-full hover:bg-slate-800/80 transition-colors"
          >
            <div className="w-7 h-7 rounded-full overflow-hidden ring-2 ring-[#FF1F8E]/60 bg-violet-950 shrink-0">
              <img
                src={OPS_ASSETS.commanderAvatar}
                alt="Commander profile avatar"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          </button>

          {profileOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-1.5 w-60 bg-[#0E121D] border border-slate-700/90 shadow-2xl rounded-md py-1.5 z-50"
            >
              <div className="px-3 py-2 border-b border-slate-800 space-y-0.5">
                <div className="text-xs font-semibold text-slate-100">
                  {currentUser?.name ?? 'Executive Operator'}
                </div>
                {currentUser?.login && (
                  <div className="text-[10.5px] text-cyan-300 font-mono truncate">
                    {currentUser.login}
                  </div>
                )}
                <div className="text-[10.5px] text-slate-400 font-mono">
                  {activeOrg.name}
                </div>
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onChangeViewMode(viewMode === 'executive' ? 'command' : 'executive');
                  setProfileOpen(false);
                }}
                className="w-full px-3 py-2 text-left text-xs text-cyan-200 hover:bg-slate-800/70 transition-colors"
              >
                Switch to {viewMode === 'executive' ? 'Command Center' : 'Executive Mode'}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenCorpus();
                  setProfileOpen(false);
                }}
                className="w-full px-3 py-2 text-left text-xs text-[#D4FF00] hover:bg-slate-800/70 transition-colors"
              >
                Divine Corpus &amp; Scoring Matrix
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenGovernance();
                  setProfileOpen(false);
                }}
                className="w-full px-3 py-2 text-left text-xs text-emerald-300 hover:bg-slate-800/70 transition-colors"
              >
                Enterprise Governance &amp; Gates
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenAudit();
                  setProfileOpen(false);
                }}
                className="w-full px-3 py-2 text-left text-xs text-amber-200 hover:bg-slate-800/70 transition-colors"
              >
                Decision Audit Trail &amp; Export
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenAddons();
                  setProfileOpen(false);
                }}
                className="w-full px-3 py-2 text-left text-xs text-cyan-300 hover:bg-slate-800/70 transition-colors"
              >
                Addon Kernel &amp; MikroORM Registry
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenHelp();
                  setProfileOpen(false);
                }}
                className="w-full px-3 py-2 text-left text-xs text-slate-200 hover:bg-slate-800/70 transition-colors"
              >
                Keyboard Shortcuts &amp; Guide
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onResetDemoData();
                  setProfileOpen(false);
                }}
                className="w-full px-3 py-2 text-left text-xs text-amber-300 hover:bg-slate-800/70 transition-colors"
              >
                Reset MikroORM Seed Data
              </button>
              {onOpenAdmin && currentUser?.groupXmlIds.includes('group_admin') && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onOpenAdmin();
                    setProfileOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left text-xs text-fuchsia-300 hover:bg-slate-800/70 transition-colors flex items-center gap-1.5"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Administration &amp; RBAC</span>
                </button>
              )}
              {onLogout && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onLogout();
                    setProfileOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left text-xs text-rose-300 hover:bg-slate-800/70 border-t border-slate-800 transition-colors flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
