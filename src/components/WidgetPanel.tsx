import React, {useState} from 'react';
import {Check, Plus, Send, StickyNote, Maximize2} from 'lucide-react';
import type {TaskCategory, TaskItem} from '../types';
import {CATEGORY_META, formatCountdown, formatDueShort} from '../utils/categories';

export type WidgetAccent = 'cobalt' | 'emerald' | 'coral' | 'violet';

const WIDGET_THEMES: Record<
  WidgetAccent,
  {label: string; headerBg: string; dot: string; buttonBg: string}
> = {
  cobalt: {
    label: 'Cobalt',
    headerBg: 'bg-blue-600',
    dot: 'bg-blue-600',
    buttonBg: 'bg-blue-600 hover:bg-blue-700',
  },
  emerald: {
    label: 'Emerald',
    headerBg: 'bg-emerald-600',
    dot: 'bg-emerald-600',
    buttonBg: 'bg-emerald-600 hover:bg-emerald-700',
  },
  coral: {
    label: 'Coral',
    headerBg: 'bg-rose-600',
    dot: 'bg-rose-600',
    buttonBg: 'bg-rose-600 hover:bg-rose-700',
  },
  violet: {
    label: 'Violet',
    headerBg: 'bg-violet-600',
    dot: 'bg-violet-600',
    buttonBg: 'bg-violet-600 hover:bg-violet-700',
  },
};

interface WidgetPanelProps {
  tasks: TaskItem[];
  archivedCount: number;
  roomId: string;
  standalone?: boolean;
  onComplete: (taskId: string) => void;
  onQuickAdd: (title: string, note: string, category: TaskCategory) => void;
  onSendSamsung: (task: TaskItem) => Promise<void>;
}

export const WidgetPanel: React.FC<WidgetPanelProps> = ({
  tasks,
  archivedCount,
  roomId,
  standalone = false,
  onComplete,
  onQuickAdd,
  onSendSamsung,
}) => {
  const [accent, setAccent] = useState<WidgetAccent>('cobalt');
  const [showNotes, setShowNotes] = useState(true);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickNote, setQuickNote] = useState('');
  const [quickCategory, setQuickCategory] = useState<TaskCategory>('work');
  const [sentTaskId, setSentTaskId] = useState<string | null>(null);

  const theme = WIDGET_THEMES[accent];
  const activeTasks = [...tasks]
    .filter((t) => t.status === 'active')
    .sort((a, b) => {
      if (!a.dueAt && !b.dueAt) return 0;
      if (!a.dueAt) return 1;
      if (!b.dueAt) return -1;
      return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
    });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    onQuickAdd(quickTitle.trim(), quickNote.trim(), quickCategory);
    setQuickTitle('');
    setQuickNote('');
  };

  const handleSamsung = async (task: TaskItem) => {
    await onSendSamsung(task);
    setSentTaskId(task.id);
    setTimeout(() => setSentTaskId(null), 2000);
  };

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg dark:border-slate-800 dark:bg-slate-900 ${
        standalone ? 'min-h-screen rounded-none border-0 shadow-none' : 'w-full max-w-[390px]'
      }`}
    >
      <div className={`${theme.headerBg} px-4 py-3.5 text-white`}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold tracking-tight">
              Daymark Widget
            </h3>
            <p className="mt-0.5 font-mono text-[11px] text-white/85 tabular-nums">
              {activeTasks.length} active · {archivedCount} archived
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {(Object.keys(WIDGET_THEMES) as WidgetAccent[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setAccent(key)}
                title={`${WIDGET_THEMES[key].label} theme`}
                aria-label={`Select ${WIDGET_THEMES[key].label} widget theme`}
                className={`h-4 w-4 rounded-full border-2 transition-transform ${
                  WIDGET_THEMES[key].dot
                } ${accent === key ? 'border-white scale-110' : 'border-white/40'}`}
              />
            ))}
            {standalone && (
              <a
                href={`/?room=${encodeURIComponent(roomId)}`}
                title="Open full Daymark workspace"
                className="ml-1 rounded-md bg-white/15 p-1.5 text-white hover:bg-white/25"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="border-b border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="Quick task..."
            className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <button
            type="submit"
            disabled={!quickTitle.trim()}
            aria-label="Add widget task"
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white transition-colors disabled:opacity-40 ${theme.buttonBg}`}
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2">
          <input
            type="text"
            value={quickNote}
            onChange={(e) => setQuickNote(e.target.value)}
            placeholder="Optional note under task..."
            className="flex-1 rounded-md border border-slate-200/80 bg-white px-2.5 py-1 text-xs text-slate-700 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          />
          <select
            value={quickCategory}
            onChange={(e) => setQuickCategory(e.target.value as TaskCategory)}
            aria-label="Category"
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {(Object.keys(CATEGORY_META) as TaskCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_META[cat].label}
              </option>
            ))}
          </select>
        </div>
      </form>

      <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span className="font-medium">Upcoming Queue</span>
        <button
          type="button"
          onClick={() => setShowNotes((prev) => !prev)}
          className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
        >
          <StickyNote className="h-3.5 w-3.5" />
          <span>{showNotes ? 'Hide notes' : 'Show notes'}</span>
        </button>
      </div>

      <div className={`divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800 ${standalone ? 'max-h-[calc(100vh-195px)]' : 'max-h-[340px]'}`}>
        {activeTasks.length === 0 ? (
          <div className="px-4 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
            All tasks completed and moved to Archive.
          </div>
        ) : (
          activeTasks.map((task) => {
            const cat = CATEGORY_META[task.category];
            const countdown = formatCountdown(task.dueAt);
            return (
              <div
                key={task.id}
                className="flex items-start gap-2.5 px-3.5 py-2.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <button
                  type="button"
                  onClick={() => onComplete(task.id)}
                  title="Complete & archive"
                  aria-label={`Complete ${task.title}`}
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-transform active:scale-90 ${cat.ringClass}`}
                >
                  <Check className="h-3 w-3 opacity-0 hover:opacity-100 text-slate-700 dark:text-slate-200" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {task.title}
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleSamsung(task)}
                      title="Send to Samsung phone"
                      className="shrink-0 rounded p-1 text-slate-400 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/50 dark:hover:text-blue-400"
                    >
                      {sentTaskId === task.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className={cat.textClass}>{cat.label}</span>
                    {task.dueAt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatDueShort(task.dueAt)}
                        </span>
                      </>
                    )}
                    {countdown.text && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-mono tabular-nums ${
                            countdown.overdue
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {countdown.text}
                        </span>
                      </>
                    )}
                  </div>
                  {showNotes && task.notes.length > 0 && (
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                      {task.notes[0].content}
                      {task.notes.length > 1 ? ` (+${task.notes.length - 1} more)` : ''}
                    </p>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
