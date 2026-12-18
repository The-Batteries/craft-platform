import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Download,
  Edit2,
  KeyRound,
  Layers,
  Paperclip,
  Play,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import type {
  IrAttachmentDto,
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

type AdminTab = 'users' | 'security' | 'automation' | 'modules' | 'attachments';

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
  const [attachments, setAttachments] = useState<IrAttachmentDto[]>([]);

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

  // Password reset feedback
  const [resetNotice, setResetNotice] = useState<{ user: string; tempPass?: string } | null>(null);

  // Record Rule Creation state
  const [newRuleOpen, setNewRuleOpen] = useState(false);
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleModel, setNewRuleModel] = useState('');
  const [newRuleGroup, setNewRuleGroup] = useState('');
  const [newRuleDomain, setNewRuleDomain] = useState('[["company_id", "in", ["company_id"]]]');
  const [newRulePerms, setNewRulePerms] = useState({
    permRead: true,
    permWrite: true,
    permCreate: true,
    permUnlink: true,
  });
  const [creatingRule, setCreatingRule] = useState(false);

  // Sequence inline edit state
  const [editingSeqId, setEditingSeqId] = useState<string | null>(null);
  const [seqPrefix, setSeqPrefix] = useState('');
  const [seqPadding, setSeqPadding] = useState(4);
  const [seqNext, setSeqNext] = useState(1);
  const [savingSeq, setSavingSeq] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [u, g, acl, rules, seq, cr, mods, irs, atts] = await Promise.all([
        apiClient.listUsers(),
        apiClient.listGroups(),
        apiClient.listAccessControls(),
        apiClient.listRules(),
        apiClient.listSequences(),
        apiClient.listCrons(),
        apiClient.listModules(),
        apiClient.listIrModels(),
        apiClient.listAllAttachments(),
      ]);
      setUsers(u);
      setGroups(g);
      setAccessRules(acl);
      setRecordRules(rules);
      setSequences(seq);
      setCrons(cr);
      setModules(mods);
      setIrModels(irs);
      setAttachments(atts);
      if (irs.length > 0 && !newRuleModel) {
        setNewRuleModel(irs[0].model);
      }
      if (g.length > 0 && !newRuleGroup) {
        setNewRuleGroup(g[0].xmlId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load administration console.');
    } finally {
      setLoading(false);
    }
  }, [newRuleModel, newRuleGroup]);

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

  const handleResetPassword = async (user: ResUserDto) => {
    setError(null);
    try {
      const res = await apiClient.resetUserPassword(user.id);
      setResetNotice({ user: user.login, tempPass: res.tempPassword });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset user password.');
    }
  };

  const handleToggleUserActive = async (user: ResUserDto) => {
    setError(null);
    try {
      const updated = await apiClient.toggleUserActive(user.id, !user.active);
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to toggle user active status.');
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

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleName.trim() || !newRuleModel.trim() || !newRuleDomain.trim()) return;
    setCreatingRule(true);
    setError(null);
    try {
      let parsedDomain: unknown;
      try {
        parsedDomain = JSON.parse(newRuleDomain);
      } catch {
        throw new Error('Invalid JSON domain. Example: [["company_id", "in", ["company_id"]]]');
      }
      await apiClient.createRule({
        name: newRuleName.trim(),
        model: newRuleModel.trim(),
        domainJson: newRuleDomain.trim(),
        groupsJson: newRuleGroup.trim() ? JSON.stringify([newRuleGroup.trim()]) : '[]',
        global: !newRuleGroup.trim(),
        active: true,
        ...newRulePerms,
      });
      setNewRuleName('');
      setNewRuleOpen(false);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create record rule.');
    } finally {
      setCreatingRule(false);
    }
  };

  const handleToggleRuleActive = async (rule: IrRuleDto) => {
    setError(null);
    try {
      const updated = await apiClient.updateRule(rule.id, { active: !rule.active });
      setRecordRules((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to toggle rule status.');
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    setError(null);
    try {
      await apiClient.deleteRule(ruleId);
      setRecordRules((prev) => prev.filter((r) => r.id !== ruleId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete rule.');
    }
  };

  const handleSaveSequence = async (seqId: string) => {
    setSavingSeq(true);
    setError(null);
    try {
      const updated = await apiClient.updateSequence(seqId, {
        prefix: seqPrefix,
        padding: Number(seqPadding),
        numberNext: Number(seqNext),
      });
      setSequences((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setEditingSeqId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update sequence counter.');
    } finally {
      setSavingSeq(false);
    }
  };

  const handleDeleteAttachment = async (attId: string) => {
    setError(null);
    try {
      await apiClient.deleteAttachment(attId);
      setAttachments((prev) => prev.filter((a) => a.id !== attId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete attachment.');
    }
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
      setError(err instanceof Error ? err.message : 'Unable to update user access controls.');
    } finally {
      setSavingUser(false);
    }
  };

  return (
    <section className="space-y-4" data-testid="admin-console-view">
      {/* Top Header */}
      <div className="rounded-lg border border-slate-800/95 bg-[#0D1019] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#131826] border border-slate-700/80 text-xs text-cyan-300 hover:text-[#D4FF00] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </button>
          <div>
            <h1 className="font-[var(--font-display)] font-bold text-xl text-white">
              System Administration Console
            </h1>
            <p className="text-xs text-slate-400">
              Odoo ir.* Registry, Security ACLs, Multi-Company Rules, Attachments &amp; Automations
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadAll()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#131826] border border-slate-700 text-xs text-slate-200 hover:border-cyan-400/50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
          <span>Refresh All</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2">
        {(
          [
            { id: 'users', label: 'Users & Auth', Icon: Users },
            { id: 'security', label: 'ir.rule & ir.model.access', Icon: Shield },
            { id: 'automation', label: 'ir.sequence & ir.cron', Icon: Clock },
            { id: 'attachments', label: 'ir.attachment Drive', Icon: Paperclip },
            { id: 'modules', label: 'ir.module Registry', Icon: Layers },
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

      {resetNotice && (
        <div className="p-3 rounded bg-cyan-500/15 border border-cyan-400/50 text-xs text-cyan-100 flex items-center justify-between">
          <div>
            <span className="font-semibold text-white">Temporary password generated for {resetNotice.user}: </span>
            <code className="font-mono bg-[#07090E] px-2 py-0.5 rounded text-[#D4FF00] font-bold select-all ml-1">
              {resetNotice.tempPass}
            </code>
          </div>
          <button
            type="button"
            onClick={() => setResetNotice(null)}
            className="text-slate-400 hover:text-white ml-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* USERS TAB */}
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
                  <th className="px-3.5 py-2.5">Status</th>
                  <th className="px-3.5 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {users.map((u) => {
                  const isEditing = editingUserId === u.id;
                  const isActive = u.active !== false;
                  return (
                    <React.Fragment key={u.id}>
                      <tr className={!isActive ? 'opacity-60 bg-slate-900/40' : ''}>
                        <td className="px-3.5 py-2.5">
                          <div className="font-semibold text-white flex items-center gap-1.5">
                            <span>{u.name}</span>
                            {!isActive && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono text-[9px]">
                                Inactive
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-[11px] text-slate-400">{u.login}</div>
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-[11px] text-cyan-300">
                          {u.groupXmlIds.join(', ')}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-[11px] text-slate-300">
                          {u.allowedCompanyIds.join(', ')}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-[11px]">
                          <span className={isActive ? 'text-emerald-400' : 'text-slate-500'}>
                            {isActive ? '● Active' : '○ Deactivated'}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleResetPassword(u)}
                              title="Reset password"
                              className="px-2 py-1 rounded border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 text-[10.5px] font-semibold inline-flex items-center gap-1"
                            >
                              <KeyRound className="w-3 h-3" />
                              <span>Reset Pass</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleToggleUserActive(u)}
                              title={isActive ? 'Deactivate user' : 'Reactivate user'}
                              className={`px-2 py-1 rounded border text-[10.5px] font-semibold inline-flex items-center gap-1 ${
                                isActive
                                  ? 'border-slate-700 bg-slate-800/80 text-slate-300 hover:text-rose-300 hover:border-rose-500/50'
                                  : 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                              }`}
                            >
                              {isActive ? <UserX className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                              <span>{isActive ? 'Deactivate' : 'Activate'}</span>
                            </button>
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
                              className="px-2.5 py-1 rounded border border-cyan-500/45 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 text-[10.5px] font-semibold"
                            >
                              {isEditing ? 'Close' : 'Edit Groups'}
                            </button>
                          </div>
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

      {/* SECURITY TAB */}
      {tab === 'security' && (
        <div className="space-y-4">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-[var(--font-display)] font-bold text-sm text-white">
                ir.rule Multi-Company Record Rules ({recordRules.length})
              </h2>
              <button
                type="button"
                onClick={() => setNewRuleOpen((v) => !v)}
                className="inline-flex items-center gap-1 px-3 py-1.5 chamfer-sm bg-[#D4FF00] text-[#07090E] text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Record Rule</span>
              </button>
            </div>

            {newRuleOpen && (
              <form
                onSubmit={handleCreateRule}
                className="p-3.5 rounded border border-cyan-400/40 bg-[#0F1421] space-y-3"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-300 mb-1">Rule Name</label>
                    <input
                      type="text"
                      required
                      value={newRuleName}
                      onChange={(e) => setNewRuleName(e.target.value)}
                      placeholder="Organization Company Isolation"
                      className="w-full px-2.5 py-1.5 rounded bg-[#080B12] border border-slate-700 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-300 mb-1">Target Model</label>
                    <select
                      value={newRuleModel}
                      onChange={(e) => setNewRuleModel(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded bg-[#080B12] border border-slate-700 text-xs text-white"
                    >
                      {irModels.map((m) => (
                        <option key={m.id} value={m.model}>
                          {m.model} ({m.addonName})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-300 mb-1">Security Group</label>
                    <select
                      value={newRuleGroup}
                      onChange={(e) => setNewRuleGroup(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded bg-[#080B12] border border-slate-700 text-xs text-white"
                    >
                      <option value="">Global (All Groups)</option>
                      {groups.map((g) => (
                        <option key={g.id} value={g.xmlId}>
                          {g.xmlId}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-300 mb-1">
                    Domain Expression (JSON Array)
                  </label>
                  <input
                    type="text"
                    required
                    value={newRuleDomain}
                    onChange={(e) => setNewRuleDomain(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded bg-[#080B12] border border-slate-700 text-xs font-mono text-cyan-200"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-800">
                  <div className="flex items-center gap-3">
                    {(['permRead', 'permWrite', 'permCreate', 'permUnlink'] as const).map((p) => (
                      <label key={p} className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newRulePerms[p]}
                          onChange={(e) =>
                            setNewRulePerms((prev) => ({ ...prev, [p]: e.target.checked }))
                          }
                          className="rounded border-slate-600 bg-[#080B12]"
                        />
                        <span>{p.replace('perm', '')}</span>
                      </label>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setNewRuleOpen(false)}
                      className="px-3 py-1 rounded text-xs text-slate-400 hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={creatingRule}
                      className="px-3.5 py-1 chamfer-sm bg-[#D4FF00] text-[#07090E] text-xs font-bold"
                    >
                      {creatingRule ? 'Creating...' : 'Create Rule'}
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {recordRules.map((r) => (
                <div
                  key={r.id}
                  className={`p-3 rounded bg-[#0F1421] border transition-colors ${
                    r.active ? 'border-slate-800' : 'border-slate-800/60 opacity-60'
                  } text-xs space-y-2`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-white flex items-center gap-1.5">
                        <span>{r.name}</span>
                        {!r.active && (
                          <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 font-mono text-[9px]">
                            Inactive
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[10.5px] text-cyan-300">
                        {r.model} {r.global ? '· Global' : `· ${r.groupsJson}`}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleToggleRuleActive(r)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                          r.active
                            ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                            : 'bg-slate-800 border border-slate-700 text-slate-400'
                        }`}
                      >
                        {r.active ? 'Active' : 'Disabled'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteRule(r.id)}
                        title="Delete rule"
                        className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="p-1.5 rounded bg-[#080B12] font-mono text-[10.5px] text-[#D4FF00] overflow-x-auto">
                    {r.domainJson}
                  </div>

                  <div className="flex items-center gap-2 text-[10.5px] font-mono text-slate-400">
                    <span>Perms:</span>
                    <span className={r.permRead ? 'text-emerald-300' : 'text-slate-600'}>R</span>
                    <span className={r.permWrite ? 'text-emerald-300' : 'text-slate-600'}>W</span>
                    <span className={r.permCreate ? 'text-emerald-300' : 'text-slate-600'}>C</span>
                    <span className={r.permUnlink ? 'text-emerald-300' : 'text-slate-600'}>U</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="font-[var(--font-display)] font-bold text-sm text-white">
              ir.model.access Matrix (Live Permission Toggle)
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

      {/* AUTOMATION TAB */}
      {tab === 'automation' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-2.5">
            <h2 className="font-[var(--font-display)] font-bold text-sm text-white">
              ir.sequence Numbering Counters
            </h2>
            {sequences.map((seq) => {
              const isEditing = editingSeqId === seq.id;
              return (
                <div
                  key={seq.id}
                  className="p-3 rounded bg-[#0F1421] border border-slate-800 text-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-white">{seq.name}</div>
                      <div className="font-mono text-[11px] text-slate-400">{seq.code}</div>
                    </div>
                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSeqId(seq.id);
                          setSeqPrefix(seq.prefix);
                          setSeqPadding(seq.padding);
                          setSeqNext(seq.numberNext);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#131826] border border-slate-700 text-[11px] text-slate-300 hover:text-white"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="p-2.5 rounded bg-[#080B12] border border-slate-700 space-y-2">
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="text-[10px] font-mono text-slate-400 block mb-0.5">Prefix</label>
                          <input
                            type="text"
                            value={seqPrefix}
                            onChange={(e) => setSeqPrefix(e.target.value)}
                            className="w-full px-2 py-1 rounded bg-[#131826] border border-slate-600 text-xs text-white font-mono"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-mono text-slate-400 block mb-0.5">Padding</label>
                          <input
                            type="number"
                            min={1}
                            max={12}
                            value={seqPadding}
                            onChange={(e) => setSeqPadding(Number(e.target.value))}
                            className="w-full px-2 py-1 rounded bg-[#131826] border border-slate-600 text-xs text-white font-mono tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-mono text-slate-400 block mb-0.5">Next #</label>
                          <input
                            type="number"
                            min={1}
                            value={seqNext}
                            onChange={(e) => setSeqNext(Number(e.target.value))}
                            className="w-full px-2 py-1 rounded bg-[#131826] border border-slate-600 text-xs text-white font-mono tabular-nums"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingSeqId(null)}
                          className="px-2.5 py-1 rounded text-xs text-slate-400 hover:text-white"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={savingSeq}
                          onClick={() => void handleSaveSequence(seq.id)}
                          className="px-3 py-1 chamfer-sm bg-[#D4FF00] text-[#07090E] text-xs font-bold"
                        >
                          {savingSeq ? 'Saving...' : 'Save'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between font-mono text-[11px] pt-1 border-t border-slate-800/80">
                      <span className="text-slate-400">
                        Prefix: <span className="text-white font-bold">{seq.prefix}</span> · Padding: {seq.padding}
                      </span>
                      <span className="text-[#D4FF00] font-bold tabular-nums">
                        Next #{seq.numberNext}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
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

      {/* ATTACHMENTS TAB */}
      {tab === 'attachments' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-[var(--font-display)] font-bold text-sm text-white">
                ir.attachment Enterprise Drive ({attachments.length})
              </h2>
              <p className="text-xs text-slate-400">
                Relational file storage indexed by target model and record ID
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadAll()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#131826] border border-slate-700 text-xs text-slate-200"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Refresh</span>
            </button>
          </div>

          <div className="overflow-x-auto rounded border border-slate-800 bg-[#080B12]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-[#0A0E17] font-mono text-[11px] text-slate-400">
                  <th className="px-3.5 py-2.5">File Name</th>
                  <th className="px-3.5 py-2.5">Target Model</th>
                  <th className="px-3.5 py-2.5">Record ID</th>
                  <th className="px-3.5 py-2.5">File Size</th>
                  <th className="px-3.5 py-2.5">Mime Type</th>
                  <th className="px-3.5 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {attachments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500 italic">
                      No enterprise attachments stored yet. Upload files from record form view.
                    </td>
                  </tr>
                ) : (
                  attachments.map((att) => (
                    <tr key={att.id} className="hover:bg-slate-800/30">
                      <td className="px-3.5 py-2.5 font-medium text-white">
                        <div className="flex items-center gap-2">
                          <Paperclip className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          <span className="truncate max-w-xs" title={att.name}>{att.name}</span>
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-[11px] text-cyan-300">
                        {att.resModel}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-[11px] text-slate-400">
                        {att.resId}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono tabular-nums text-slate-200">
                        {att.fileSize ? `${Math.round(att.fileSize / 1024)} KB` : '—'}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-[10.5px] text-slate-400">
                        {att.mimetype}
                      </td>
                      <td className="px-3.5 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void apiClient.downloadAttachment(att.id, att.name)}
                            title="Download attachment"
                            className="p-1 rounded bg-[#131826] border border-slate-700 text-slate-300 hover:text-cyan-300"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteAttachment(att.id)}
                            title="Delete attachment"
                            className="p-1 rounded bg-[#131826] border border-slate-700 text-slate-400 hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODULES TAB */}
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
