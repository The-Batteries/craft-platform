import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Layers,
  Play,
  Plus,
  RefreshCw,
  Shield,
  Users,
} from 'lucide-react';
import type {
  IrCronDto,
  IrModelAccessDto,
  IrModelSummaryDto,
  IrModuleDto,
  IrRuleDto,
  IrSequenceDto,
  ResGroupDto,
  ResUserDto,
} from '@craft/contract';
import { apiClient } from '../lib/apiClient';

interface AdminConsoleViewProps {
  onBack: () => void;
}

type AdminTab = 'users' | 'security' | 'automation' | 'modules';

export const AdminConsoleView: React.FC<AdminConsoleViewProps> = ({ onBack }) => {
  const [tab, setTab] = useState<AdminTab>('users');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [users, setUsers] = useState<ResUserDto[]>([]);
  const [groups, setGroups] = useState<ResGroupDto[]>([]);
  const [accessRules, setAccessRules] = useState<IrModelAccessDto[]>([]);
  const [recordRules, setRecordRules] = useState<IrRuleDto[]>([]);
  const [sequences, setSequences] = useState<IrSequenceDto[]>([]);
  const [crons, setCrons] = useState<IrCronDto[]>([]);
  const [modules, setModules] = useState<IrModuleDto[]>([]);
  const [irModels, setIrModels] = useState<IrModelSummaryDto[]>([]);

  // New user form state
  const [newUserOpen, setNewUserOpen] = useState(false);
  const [newLogin, setNewLogin] = useState('');
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newGroupXmlId, setNewGroupXmlId] = useState('group_finance');
  const [creating, setCreating] = useState(false);

  // Edit existing user groups & companies
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editGroups, setEditGroups] = useState<string[]>([]);
  const [editCompanies, setEditCompanies] = useState<string[]>([]);
  const [savingUser, setSavingUser] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [u, g, acl, rules, seq, cr, mods, irs] = await Promise.all([
        apiClient.listUsers(),
        apiClient.listGroups(),
        apiClient.listAccessControls(),
        apiClient.listRules(),
        apiClient.listSequences(),
        apiClient.listCrons(),
        apiClient.listModules(),
        apiClient.listIrModels(),
      ]);
      setUsers(u);
      setGroups(g);
      setAccessRules(acl);
      setRecordRules(rules);
      setSequences(seq);
      setCrons(cr);
      setModules(mods);
      setIrModels(irs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load administration console.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLogin.trim() || !newName.trim()) return;
    setCreating(true);
    setError(null);
    try {
      await apiClient.createUser({
        login: newLogin.trim(),
        name: newName.trim(),
        email: newLogin.trim(),
        password: newPassword.trim().length >= 8 ? newPassword.trim() : undefined,
        companyId: 'rocksoul-dx',
        allowedCompanyIds: ['rocksoul-dx', 'novalabs'],
        groupXmlIds: [newGroupXmlId],
      });
      setNewLogin('');
      setNewName('');
      setNewPassword('');
      setNewUserOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create user.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleAcl = async (
    acl: IrModelAccessDto,
    field: 'permRead' | 'permWrite' | 'permCreate' | 'permUnlink',
  ) => {
    const updated = await apiClient.updateAccessControl(acl.id, {
      permRead: acl.permRead,
      permWrite: acl.permWrite,
      permCreate: acl.permCreate,
      permUnlink: acl.permUnlink,
      [field]: !acl[field],
    });
    setAccessRules((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
  };

  const handleRunCron = async (id: string) => {
    const updated = await apiClient.runCronJob(id);
    setCrons((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const handleSaveUserEdit = async (userId: string) => {
    if (editGroups.length === 0 || editCompanies.length === 0) {
      setError('A user must belong to at least one security group and one company.');
      return;
    }
    setSavingUser(true);
    setError(null);
    try {
      const updated = await apiClient.updateUser(userId, {
        groupXmlIds: editGroups,
        allowedCompanyIds: editCompanies,
        companyId: editCompanies[0],
      });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      setEditingUserId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update user access.');
    } finally {
      setSavingUser(false);
    }
  };

  return (
    <section
      aria-label="CRAFT Administration Console"
      className="rounded-lg border border-slate-800/95 bg-[#0B0F18] p-4 lg:p-5 space-y-4 shadow-xl"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-800">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-400 hover:text-[#D4FF00]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Command Center</span>
          </button>
          <h1 className="font-[var(--font-display)] font-bold text-xl text-white">
            Kernel Administration &amp; Security Registry
          </h1>
          <p className="text-xs text-slate-400">
            Manage res.users, res.groups, ir.model.access ACLs, ir.rule isolation, ir.sequence counters, ir.cron, and _inherit module graphs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadAll()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#121622] border border-slate-700 text-xs text-slate-200 hover:border-cyan-400"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-800/80 pb-3">
        {(
          [
            { id: 'users', label: `Users & Groups (${users.length})`, Icon: Users },
            { id: 'security', label: `ACLs & Rules (${accessRules.length})`, Icon: Shield },
            { id: 'automation', label: `Sequences & Cron (${sequences.length + crons.length})`, Icon: Clock },
            { id: 'modules', label: `Modules & _inherit (${modules.length})`, Icon: Layers },
          ] as const
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
              tab === id
                ? 'bg-[#D4FF00] text-[#07090E]'
                : 'bg-[#121622] text-slate-300 border border-slate-800 hover:text-white'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {error && (
        <div className="p-3 rounded bg-rose-500/10 border border-rose-500/40 text-xs text-rose-200">
          {error}
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-[var(--font-display)] font-bold text-sm text-white">
              res.users Directory ({users.length})
            </h2>
            <button
              type="button"
              onClick={() => setNewUserOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1.5 chamfer-sm bg-[#D4FF00] text-[#07090E] text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add User</span>
            </button>
          </div>

          {newUserOpen && (
            <form
              onSubmit={handleCreateUser}
              className="p-3.5 rounded border border-cyan-400/40 bg-[#0F1421] grid grid-cols-1 md:grid-cols-4 gap-2.5 items-end"
            >
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">Email / Login</label>
                <input
                  type="email"
                  required
                  value={newLogin}
                  onChange={(e) => setNewLogin(e.target.value)}
                  placeholder="controller@rocksoul.io"
                  className="w-full px-2.5 py-1.5 rounded bg-[#080B12] border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Sara Chen"
                  className="w-full px-2.5 py-1.5 rounded bg-[#080B12] border border-slate-700 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300 mb-1">Password (min 8)</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-2.5 py-1.5 rounded bg-[#080B12] border border-slate-700 text-xs text-white"
                />
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={newGroupXmlId}
                  onChange={(e) => setNewGroupXmlId(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 rounded bg-[#080B12] border border-slate-700 text-xs text-white"
                >
                  {groups.map((g) => (
                    <option key={g.id} value={g.xmlId}>
                      {g.xmlId}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-3 py-1.5 chamfer-sm bg-[#D4FF00] text-[#07090E] text-xs font-bold"
                >
                  {creating ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded border border-slate-800 bg-[#080B12]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-[#0A0E17] font-mono text-[11px] text-slate-400">
                  <th className="px-3.5 py-2.5">Name &amp; Login</th>
                  <th className="px-3.5 py-2.5">Security Groups</th>
                  <th className="px-3.5 py-2.5">Companies</th>
                  <th className="px-3.5 py-2.5">Auth State</th>
                  <th className="px-3.5 py-2.5 text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {users.map((u) => {
                  const isEditing = editingUserId === u.id;
                  return (
                    <React.Fragment key={u.id}>
                      <tr>
                        <td className="px-3.5 py-2.5">
                          <div className="font-semibold text-white">{u.name}</div>
                          <div className="font-mono text-[11px] text-slate-400">{u.login}</div>
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-[11px] text-cyan-300">
                          {u.groupXmlIds.join(', ')}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-[11px] text-slate-300">
                          {u.allowedCompanyIds.join(', ')}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-[11px]">
                          <span
                            className={
                              u.loginEnabled ? 'text-emerald-400' : 'text-amber-300'
                            }
                          >
                            {u.loginEnabled ? 'Password Active' : 'Directory Only'}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              if (isEditing) {
                                setEditingUserId(null);
                              } else {
                                setEditingUserId(u.id);
                                setEditGroups([...u.groupXmlIds]);
                                setEditCompanies([...u.allowedCompanyIds]);
                              }
                            }}
                            className="px-2.5 py-1 rounded border border-cyan-500/45 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 text-[11px] font-semibold"
                          >
                            {isEditing ? 'Close' : 'Edit Groups'}
                          </button>
                        </td>
                      </tr>
                      {isEditing && (
                        <tr className="bg-[#0F1421]">
                          <td colSpan={5} className="px-4 py-3 space-y-2.5">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              <div>
                                <div className="font-mono text-[10.5px] text-slate-400 mb-1.5">
                                  res.groups Membership (Many2many)
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  {groups.map((g) => {
                                    const checked = editGroups.includes(g.xmlId);
                                    return (
                                      <label
                                        key={g.id}
                                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-slate-700 bg-[#080B12] text-[11px] text-slate-200 cursor-pointer"
                                      >
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() =>
                                            setEditGroups((prev) =>
                                              checked
                                                ? prev.filter((x) => x !== g.xmlId)
                                                : [...prev, g.xmlId],
                                            )
                                          }
                                          className="rounded border-slate-600 bg-[#080B12]"
                                        />
                                        <span className="font-mono">{g.xmlId}</span>
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>
                              <div>
                                <div className="font-mono text-[10.5px] text-slate-400 mb-1.5">
                                  Allowed Companies (ir.rule)
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  {['rocksoul-dx', 'novalabs'].map((cid) => {
                                    const checked = editCompanies.includes(cid);
                                    return (
                                      <label
                                        key={cid}
                                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded border border-slate-700 bg-[#080B12] text-[11px] text-slate-200 cursor-pointer"
                                      >
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() =>
                                            setEditCompanies((prev) =>
                                              checked
                                                ? prev.filter((x) => x !== cid)
                                                : [...prev, cid],
                                            )
                                          }
                                          className="rounded border-slate-600 bg-[#080B12]"
                                        />
                                        <span className="font-mono">{cid}</span>
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingUserId(null)}
                                className="px-3 py-1 rounded text-xs text-slate-300 hover:bg-slate-800"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={savingUser}
                                onClick={() => void handleSaveUserEdit(u.id)}
                                className="px-3.5 py-1 chamfer-sm bg-[#D4FF00] text-[#07090E] text-xs font-bold"
                              >
                                {savingUser ? 'Saving...' : 'Save Access'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'security' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <h2 className="font-[var(--font-display)] font-bold text-sm text-white">
              ir.rule Multi-Company Record Rules
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {recordRules.map((r) => (
                <div
                  key={r.id}
                  className="p-3 rounded bg-[#0F1421] border border-slate-800 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{r.name}</span>
                    <span className="font-mono text-[10px] text-cyan-300">{r.model}</span>
                  </div>
                  <div className="font-mono text-[11px] text-[#D4FF00]">{r.domainJson}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="font-[var(--font-display)] font-bold text-sm text-white">
              ir.model.access Matrix (Live Toggle)
            </h2>
            <div className="overflow-x-auto rounded border border-slate-800 bg-[#080B12] max-h-[420px]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#0A0E17] font-mono text-[11px] text-slate-400">
                    <th className="px-3 py-2">Model</th>
                    <th className="px-3 py-2">Group</th>
                    <th className="px-3 py-2 text-center">Read</th>
                    <th className="px-3 py-2 text-center">Write</th>
                    <th className="px-3 py-2 text-center">Create</th>
                    <th className="px-3 py-2 text-center">Unlink</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {accessRules.map((acl) => (
                    <tr key={acl.id}>
                      <td className="px-3 py-2 font-mono text-white">{acl.model}</td>
                      <td className="px-3 py-2 font-mono text-cyan-300">{acl.groupXmlId}</td>
                      {(['permRead', 'permWrite', 'permCreate', 'permUnlink'] as const).map(
                        (f) => (
                          <td key={f} className="px-3 py-2 text-center">
                            <input
                              type="checkbox"
                              checked={acl[f]}
                              onChange={() => void handleToggleAcl(acl, f)}
                              className="rounded border-slate-600 bg-[#080B12]"
                            />
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'automation' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-2.5">
            <h2 className="font-[var(--font-display)] font-bold text-sm text-white">
              ir.sequence Counters
            </h2>
            {sequences.map((seq) => (
              <div
                key={seq.id}
                className="p-3 rounded bg-[#0F1421] border border-slate-800 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-semibold text-white">{seq.name}</div>
                  <div className="font-mono text-[11px] text-slate-400">
                    {seq.code} · Prefix {seq.prefix} · +{seq.numberIncrement}
                  </div>
                </div>
                <div className="text-right font-mono">
                  <div className="text-[#D4FF00] font-bold tabular-nums">
                    Next #{seq.numberNext}
                  </div>
                  <div className="text-[10px] text-slate-500">Padding {seq.padding}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            <h2 className="font-[var(--font-display)] font-bold text-sm text-white">
              ir.cron Scheduled Jobs
            </h2>
            {crons.map((c) => (
              <div
                key={c.id}
                className="p-3 rounded bg-[#0F1421] border border-slate-800 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-white">{c.name}</div>
                  <div className="font-mono text-[11px] text-cyan-300">
                    {c.model}.{c.methodName}() · Every {c.intervalNumber} {c.intervalType}
                  </div>
                  {c.lastStatus && (
                    <div className="text-[11px] text-emerald-300 mt-0.5">{c.lastStatus}</div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void handleRunCron(c.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D4FF00]/50 bg-[#D4FF00]/10 text-[#D4FF00] text-[11px] font-semibold shrink-0"
                >
                  <Play className="w-3 h-3" />
                  <span>Run Now</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'modules' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {modules.map((m) => (
              <div
                key={m.id}
                className="p-3.5 rounded bg-[#0F1421] border border-slate-800 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">{m.displayName}</span>
                  <span className="font-mono text-[11px] text-[#D4FF00]">
                    v{m.version} · {m.state}
                  </span>
                </div>
                <div className="font-mono text-[11px] text-cyan-300">
                  {m.name} · depends: [{m.depends.join(', ') || 'root'}]
                </div>
                <div className="text-[11px] text-slate-400">
                  Models: {m.models.join(', ')}
                </div>
                {m.extensions.length > 0 && (
                  <div className="pt-1 text-[11px] font-mono text-fuchsia-300">
                    _inherit extensions:{' '}
                    {m.extensions
                      .map((e) => `${e.baseModel} (+${e.addedFields.join(', ')})`)
                      .join(' | ')}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <h2 className="font-[var(--font-display)] font-bold text-sm text-white">
              ir.model Catalog &amp; Inheritance Graph ({irModels.length})
            </h2>
            <div className="overflow-x-auto rounded border border-slate-800 bg-[#080B12]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-[#0A0E17] font-mono text-[11px] text-slate-400">
                    <th className="px-3 py-2">Model</th>
                    <th className="px-3 py-2">Addon</th>
                    <th className="px-3 py-2">Fields</th>
                    <th className="px-3 py-2">Inheritance Lineage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {irModels.map((im) => (
                    <tr key={im.id}>
                      <td className="px-3 py-2 font-mono text-white">{im.model}</td>
                      <td className="px-3 py-2 font-mono text-cyan-300">{im.addonName}</td>
                      <td className="px-3 py-2 font-mono tabular-nums text-slate-200">
                        {im.fieldCount}
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px] text-fuchsia-300">
                        {im.inheritsFrom.join(' -> ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
