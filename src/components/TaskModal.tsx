import React, {useEffect, useState} from 'react';
import {X, Bell, Repeat} from 'lucide-react';
import type {TaskCategory, TaskItem, TaskPriority, TaskRecurrence} from '../types';
import {CATEGORY_META, toLocalDateTimeInputValue} from '../utils/categories';

interface TaskModalProps {
  open: boolean;
  editingTask: TaskItem | null;
  onClose: () => void;
  onSave: (data: {
    title: string;
    category: TaskCategory;
    priority: TaskPriority;
    dueAt: string | null;
    reminderEnabled: boolean;
    reminderMinutesBefore: number;
    recurrence: TaskRecurrence;
    initialNote?: string;
  }) => void;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  open,
  editingTask,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('work');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [hasDueDate, setHasDueDate] = useState(true);
  const [dueLocal, setDueLocal] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderMinutesBefore, setReminderMinutesBefore] = useState(10);
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('none');
  const [initialNote, setInitialNote] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingTask) {
      setTitle(editingTask.title);
      setCategory(editingTask.category);
      setPriority(editingTask.priority);
      setHasDueDate(Boolean(editingTask.dueAt));
      setDueLocal(toLocalDateTimeInputValue(editingTask.dueAt));
      setReminderEnabled(editingTask.reminderEnabled);
      setReminderMinutesBefore(editingTask.reminderMinutesBefore ?? 0);
      setRecurrence(editingTask.recurrence);
      setInitialNote('');
    } else {
      setTitle('');
      setCategory('work');
      setPriority('medium');
      setHasDueDate(true);
      setDueLocal(toLocalDateTimeInputValue(null));
      setReminderEnabled(true);
      setReminderMinutesBefore(10);
      setRecurrence('none');
      setInitialNote('');
    }
  }, [open, editingTask]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const dueIso =
      hasDueDate && dueLocal ? new Date(dueLocal).toISOString() : null;
    onSave({
      title: title.trim(),
      category,
      priority,
      dueAt: dueIso,
      reminderEnabled: Boolean(dueIso) && reminderEnabled,
      reminderMinutesBefore,
      recurrence,
      initialNote: editingTask ? undefined : initialNote.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {editingTask ? 'Edit Task & Reminder' : 'Create New Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <label
              htmlFor="task-title-input"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Task Title
            </label>
            <input
              id="task-title-input"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Submit monthly invoice report"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-blue-600 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:border-blue-500"
            />
          </div>

          {!editingTask && (
            <div>
              <label
                htmlFor="task-note-input"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Initial Note under Task (Optional)
              </label>
              <textarea
                id="task-note-input"
                rows={2}
                value={initialNote}
                onChange={(e) => setInitialNote(e.target.value)}
                placeholder="Add details, links, or checklist items under this task..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-blue-600 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:border-blue-500"
              />
            </div>
          )}

          <div>
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Color Category
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {(Object.keys(CATEGORY_META) as TaskCategory[]).map((catKey) => {
                const meta = CATEGORY_META[catKey];
                const selected = category === catKey;
                return (
                  <button
                    key={catKey}
                    type="button"
                    onClick={() => setCategory(catKey)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      selected
                        ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className={`h-2.5 w-2.5 rounded-sm ${meta.swatchClass}`} />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Priority
              </span>
              <div className="mt-1.5 flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                {(['low', 'medium', 'high'] as TaskPriority[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`flex-1 rounded-md py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                      priority === p
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="task-recurrence"
                className="flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                <Repeat className="h-3.5 w-3.5 text-slate-400" />
                <span>Repeat Schedule</span>
              </label>
              <select
                id="task-recurrence"
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as TaskRecurrence)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value="none">One-time task</option>
                <option value="daily">Repeats daily</option>
                <option value="weekly">Repeats weekly</option>
              </select>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={hasDueDate}
                  onChange={(e) => setHasDueDate(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>Schedule Due Date &amp; Reminder</span>
              </label>
            </div>

            {hasDueDate && (
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="task-due-input"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Due Date &amp; Time
                  </label>
                  <input
                    id="task-due-input"
                    type="datetime-local"
                    value={dueLocal}
                    onChange={(e) => setDueLocal(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="task-lead-time"
                    className="flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    <Bell className="h-3 w-3" />
                    <span>Alert Timing</span>
                  </label>
                  <select
                    id="task-lead-time"
                    value={reminderEnabled ? String(reminderMinutesBefore) : 'off'}
                    onChange={(e) => {
                      if (e.target.value === 'off') {
                        setReminderEnabled(false);
                      } else {
                        setReminderEnabled(true);
                        setReminderMinutesBefore(Number(e.target.value));
                      }
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="0">At exact due time</option>
                    <option value="10">10 minutes before</option>
                    <option value="30">30 minutes before</option>
                    <option value="60">1 hour before</option>
                    <option value="off">No notification alert</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {editingTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
