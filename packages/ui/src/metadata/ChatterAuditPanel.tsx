import React, { useState } from 'react';
import {
  CalendarClock,
  History,
  MessageSquarePlus,
  Send,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import type { RecordChatterDto } from '@craft/contract';

export interface ChatterAuditPanelProps {
  chatter: RecordChatterDto | null;
  hasThread?: boolean;
  onPostMessage: (body: string) => Promise<void>;
  onScheduleActivity: (input: {
    activityType: string;
    summary: string;
    dueDate: string;
    note?: string;
  }) => Promise<void>;
}

export const ChatterAuditPanel: React.FC<ChatterAuditPanelProps> = ({
  chatter,
  hasThread = true,
  onPostMessage,
  onScheduleActivity,
}) => {
  const [noteBody, setNoteBody] = useState('');
  const [posting, setPosting] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [activitySummary, setActivitySummary] = useState('');
  const [activityDueDate, setActivityDueDate] = useState('2026-12-28');
  const [scheduling, setScheduling] = useState(false);
  const [tab, setTab] = useState<'all' | 'diffs'>('all');

  if (!hasThread) return null;

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteBody.trim()) return;
    setPosting(true);
    try {
      await onPostMessage(noteBody.trim());
      setNoteBody('');
    } finally {
      setPosting(false);
    }
  };

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activitySummary.trim()) return;
    setScheduling(true);
    try {
      await onScheduleActivity({
        activityType: 'Follow-Up',
        summary: activitySummary.trim(),
        dueDate: activityDueDate,
      });
      setActivitySummary('');
      setActivityOpen(false);
    } finally {
      setScheduling(false);
    }
  };

  const messages = chatter?.messages ?? [];
  const activities = chatter?.activities ?? [];
  const fieldAudits = chatter?.fieldAudits ?? [];

  return (
    <aside
      aria-label="Record Chatter and Audit Timeline"
      className="rounded-lg border border-slate-800/95 bg-[#0A0E17] flex flex-col min-h-[420px]"
    >
      {/* Header & Tabs */}
      <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <History className="w-3.5 h-3.5 text-cyan-400" />
          <span className="font-[var(--font-display)] font-bold text-xs uppercase tracking-wider text-white">
            Chatter &amp; Audit
          </span>
        </div>
        <div className="inline-flex rounded bg-[#121622] border border-slate-800 p-0.5 text-[10.5px]">
          <button
            type="button"
            onClick={() => setTab('all')}
            className={`px-2 py-0.5 rounded font-semibold transition-colors ${
              tab === 'all' ? 'bg-[#D4FF00] text-[#07090E]' : 'text-slate-400 hover:text-white'
            }`}
          >
            Thread ({messages.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('diffs')}
            className={`px-2 py-0.5 rounded font-semibold transition-colors ${
              tab === 'diffs' ? 'bg-cyan-400 text-[#07090E]' : 'text-slate-400 hover:text-white'
            }`}
          >
            Field Diffs ({fieldAudits.length})
          </button>
        </div>
      </div>

      {/* Composer */}
      <div className="p-3 border-b border-slate-800/80 space-y-2">
        <form onSubmit={handlePost} className="space-y-2">
          <textarea
            rows={2}
            value={noteBody}
            onChange={(e) => setNoteBody(e.target.value)}
            placeholder="Log an internal Chatter note or decision rationale..."
            aria-label="Chatter internal note"
            className="w-full px-2.5 py-1.5 rounded bg-[#07090E] border border-slate-700/80 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 resize-none"
          />
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActivityOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-700/80 text-[11px] text-slate-300 hover:text-white hover:border-cyan-400/50 transition-colors"
            >
              <CalendarClock className="w-3 h-3 text-amber-300" />
              <span>Schedule Activity</span>
            </button>
            <button
              type="submit"
              disabled={posting || !noteBody.trim()}
              className="inline-flex items-center gap-1 px-2.5 py-1 chamfer-sm bg-[#D4FF00] disabled:opacity-50 text-[#07090E] text-[11px] font-bold"
            >
              <Send className="w-3 h-3" />
              <span>{posting ? 'Posting...' : 'Log Note'}</span>
            </button>
          </div>
        </form>

        {activityOpen && (
          <form
            onSubmit={handleSchedule}
            className="p-2.5 rounded bg-[#101522] border border-amber-400/35 space-y-2"
          >
            <input
              type="text"
              value={activitySummary}
              onChange={(e) => setActivitySummary(e.target.value)}
              placeholder="Activity summary (e.g. Confirm wire transfer)"
              className="w-full px-2.5 py-1 rounded bg-[#07090E] border border-slate-700 text-xs text-white"
            />
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={activityDueDate}
                onChange={(e) => setActivityDueDate(e.target.value)}
                className="flex-1 px-2 py-1 rounded bg-[#07090E] border border-slate-700 text-xs text-slate-200"
              />
              <button
                type="submit"
                disabled={scheduling || !activitySummary.trim()}
                className="px-2.5 py-1 rounded bg-amber-300 text-[#07090E] text-[11px] font-bold disabled:opacity-50"
              >
                {scheduling ? 'Saving...' : 'Schedule'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Planned Activities Strip */}
      {activities.length > 0 && (
        <div className="px-3 py-2 border-b border-slate-800/80 bg-[#0D121E] space-y-1.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
            Planned Activities ({activities.length})
          </div>
          {activities.map((act) => (
            <div
              key={act.id}
              className="flex items-start justify-between gap-2 text-[11px] p-2 rounded bg-[#080B12] border border-slate-800"
            >
              <div className="min-w-0">
                <div className="font-semibold text-slate-100 truncate">{act.summary}</div>
                <div className="text-[10px] text-slate-400 font-mono">
                  Due {act.dueDate} · {act.assignedUserName}
                </div>
              </div>
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
            </div>
          ))}
        </div>
      )}

      {/* Timeline Stream */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 max-h-[540px]">
        {tab === 'diffs' ? (
          fieldAudits.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              No field change diffs logged on this record yet.
            </div>
          ) : (
            fieldAudits.map((log) => (
              <div
                key={log.id}
                className="p-2.5 rounded bg-[#0F1421] border border-slate-800/90 space-y-1.5"
              >
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span className="text-cyan-300 uppercase">{log.method}</span>
                  <span>{log.userName}</span>
                </div>
                <div className="space-y-1">
                  {log.lines.map((line) => (
                    <div
                      key={line.id}
                      className="flex flex-wrap items-center gap-1.5 text-[11px]"
                    >
                      <span className="font-semibold text-slate-300">{line.fieldLabel}:</span>
                      <span className="font-mono text-rose-300/90 line-through">
                        {line.oldValue || '∅'}
                      </span>
                      <ArrowRight className="w-3 h-3 text-slate-500" />
                      <span className="font-mono text-[#D4FF00]">
                        {line.newValue || '∅'}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="text-[10px] font-mono text-slate-500">
                  {new Date(log.timestamp).toLocaleString()}
                </div>
              </div>
            ))
          )
        ) : messages.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 space-y-1">
            <MessageSquarePlus className="w-5 h-5 mx-auto text-slate-600" />
            <div>Save record or post a note to start audit Chatter.</div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className="p-2.5 rounded bg-[#0F1421] border border-slate-800/90 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="font-semibold text-white">{msg.authorName}</span>
                <span className="font-mono text-[10px] text-slate-400">
                  {msg.subtype} · {new Date(msg.createdAt).toLocaleTimeString()}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{msg.body}</p>
              {msg.trackingValues.length > 0 && (
                <div className="pt-1.5 border-t border-slate-800/80 space-y-1">
                  {msg.trackingValues.map((tv) => (
                    <div
                      key={tv.id}
                      className="flex flex-wrap items-center gap-1.5 text-[11px]"
                    >
                      <span className="text-slate-400">{tv.fieldDesc}:</span>
                      <span className="font-mono text-rose-300/90 line-through">
                        {tv.oldValue || '∅'}
                      </span>
                      <ArrowRight className="w-3 h-3 text-slate-500" />
                      <span className="font-mono text-emerald-300 font-semibold">
                        {tv.newValue || '∅'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </aside>
  );
};
