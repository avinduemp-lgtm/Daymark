import React, {useState} from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Pencil,
  Plus,
  Send,
  Trash2,
  Bell,
} from 'lucide-react';
import type {TaskItem} from '../types';
import {
  CATEGORY_META,
  PRIORITY_LABELS,
  formatCountdown,
  formatDueShort,
} from '../utils/categories';

interface TaskRowProps {
  task: TaskItem;
  onComplete: (taskId: string) => void;
  onEdit: (task: TaskItem) => void;
  onDelete: (taskId: string) => void;
  onAddNote: (taskId: string, content: string) => void;
  onUpdateNote: (taskId: string, noteId: string, content: string) => void;
  onDeleteNote: (taskId: string, noteId: string) => void;
  onSendSamsung: (task: TaskItem) => Promise<void>;
}

export const TaskRow: React.FC<TaskRowProps> = ({
  task,
  onComplete,
  onEdit,
  onDelete,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onSendSamsung,
}) => {
  const [expanded, setExpanded] = useState(task.notes.length > 0);
  const [newNote, setNewNote] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');
  const [sendingMobile, setSendingMobile] = useState(false);
  const [sentFeedback, setSentFeedback] = useState(false);

  const cat = CATEGORY_META[task.category];
  const prio = PRIORITY_LABELS[task.priority];
  const countdown = formatCountdown(task.dueAt);

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNote.trim()) return;
    onAddNote(task.id, newNote);
    setNewNote('');
    setExpanded(true);
  };

  const handleSamsungPing = async () => {
    setSendingMobile(true);
    try {
      await onSendSamsung(task);
      setSentFeedback(true);
      setTimeout(() => setSentFeedback(false), 2400);
    } finally {
      setSendingMobile(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      <div className="flex items-start gap-3.5 px-4 py-3.5 sm:px-5">
        <button
          type="button"
          onClick={() => onComplete(task.id)}
          aria-label={`Mark "${task.title}" complete and move to archive`}
          title="Complete & move to Archive"
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-transform active:scale-90 ${cat.ringClass}`}
        >
          <Check className="h-3.5 w-3.5 opacity-0 transition-opacity hover:opacity-100 text-slate-700 dark:text-slate-200" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="flex min-w-0 items-center gap-2 text-left group"
            >
              <span className={`h-2.5 w-2.5 shrink-0 rounded-sm ${cat.swatchClass}`} />
              <span className="font-display text-[15px] font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-400">
                {task.title}
              </span>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleSamsungPing}
                disabled={sendingMobile}
                title="Send reminder to Samsung phone now"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50 disabled:opacity-50 dark:text-blue-400 dark:hover:bg-blue-950/50 whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{sentFeedback ? 'Sent' : sendingMobile ? 'Sending...' : 'Samsung'}</span>
              </button>
              <button
                type="button"
                onClick={() => onEdit(task)}
                title="Edit task"
                aria-label="Edit task"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(task.id)}
                title="Delete task"
                aria-label="Delete task"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className={`font-medium ${cat.textClass}`}>{cat.label}</span>
            <span aria-hidden="true">·</span>
            <span className={prio.colorClass}>{prio.label}</span>
            {task.dueAt && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{formatDueShort(task.dueAt)}</span>
                {countdown.text && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-mono tabular-nums font-medium ${
                        countdown.overdue
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {countdown.text}
                    </span>
                  </>
                )}
              </>
            )}
            {task.reminderEnabled && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Bell className="h-3 w-3" />
                  <span>
                    {task.reminderDispatchedAt ? 'Alert sent' : 'Alert active'}
                  </span>
                </span>
              </>
            )}
            {task.recurrence !== 'none' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="capitalize">{task.recurrence}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
            >
              {expanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <span className="tabular-nums">
                {task.notes.length} {task.notes.length === 1 ? 'note' : 'notes'}
              </span>
            </button>
          </div>

          {expanded && (
            <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
              {task.notes.length > 0 && (
                <ul className="space-y-2">
                  {task.notes.map((note) => (
                    <li
                      key={note.id}
                      className="flex items-start justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700 dark:bg-slate-950/70 dark:text-slate-300"
                    >
                      {editingNoteId === note.id ? (
                        <form
                          className="flex flex-1 items-center gap-2"
                          onSubmit={(e) => {
                            e.preventDefault();
                            onUpdateNote(task.id, note.id, editingNoteText);
                            setEditingNoteId(null);
                          }}
                        >
                          <input
                            type="text"
                            autoFocus
                            value={editingNoteText}
                            onChange={(e) => setEditingNoteText(e.target.value)}
                            className="flex-1 rounded border border-blue-500 bg-white px-2.5 py-1 text-sm text-slate-900 outline-none dark:bg-slate-900 dark:text-white"
                          />
                          <button
                            type="submit"
                            className="rounded bg-blue-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingNoteId(null)}
                            className="rounded px-2 py-1 text-xs text-slate-500 hover:text-slate-800"
                          >
                            Cancel
                          </button>
                        </form>
                      ) : (
                        <>
                          <div className="min-w-0 flex-1">
                            <p className="leading-relaxed break-words">{note.content}</p>
                            <span className="mt-0.5 block font-mono text-[11px] text-slate-400 tabular-nums">
                              {new Date(note.createdAt).toLocaleString([], {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNoteId(note.id);
                                setEditingNoteText(note.content);
                              }}
                              aria-label="Edit note"
                              className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteNote(task.id, note.id)}
                              aria-label="Delete note"
                              className="rounded p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleNoteSubmit} className="mt-2.5 flex items-center gap-2">
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Add a note under this task..."
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-blue-600 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:border-blue-500"
                />
                <button
                  type="submit"
                  disabled={!newNote.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-40 dark:bg-slate-700 dark:hover:bg-slate-600 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Note</span>
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
