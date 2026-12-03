import React, {useMemo, useState} from 'react';
import {Archive, RotateCcw, Search, Trash2, ChevronDown, ChevronRight} from 'lucide-react';
import type {TaskItem} from '../types';
import {CATEGORY_META, formatCompletionDate} from '../utils/categories';

interface ArchiveFolderViewProps {
  archivedTasks: TaskItem[];
  onRestore: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onClearAll: () => void;
}

export const ArchiveFolderView: React.FC<ArchiveFolderViewProps> = ({
  archivedTasks,
  onRestore,
  onDelete,
  onClearAll,
}) => {
  const [query, setQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sorted = [...archivedTasks].sort((a, b) => {
      const ta = a.completedAt ? new Date(a.completedAt).getTime() : 0;
      const tb = b.completedAt ? new Date(b.completedAt).getTime() : 0;
      return tb - ta;
    });
    if (!q) return sorted;
    return sorted.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.notes.some((n) => n.content.toLowerCase().includes(q))
    );
  }, [archivedTasks, query]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({...prev, [id]: !prev[id]}));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Archive Folder
          </h2>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Completed tasks and their notes are stored here with exact completion dates.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search archive & notes..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          {archivedTasks.length > 0 && (
            confirmClear ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700 whitespace-nowrap shrink-0"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-rose-950/40 whitespace-nowrap shrink-0"
              >
                Empty Archive
              </button>
            )
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-900">
          <Archive className="mx-auto h-9 w-9 text-slate-300 dark:text-slate-600" />
          <h3 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-white">
            {query ? 'No matching archived tasks' : 'Archive folder is empty'}
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            {query
              ? 'Try another keyword across task titles or notes.'
              : 'When you complete any active task, it automatically moves here with its completion date and notes intact.'}
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="grid grid-cols-12 border-b border-slate-100 bg-slate-50/80 px-4 py-2.5 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
            <div className="col-span-6 sm:col-span-6">Completed Task</div>
            <div className="col-span-4 sm:col-span-3">Completion Date</div>
            <div className="col-span-2 sm:col-span-3 text-right">Actions</div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((task) => {
              const cat = CATEGORY_META[task.category];
              const isOpen = !!expandedIds[task.id];
              return (
                <div key={task.id} className="px-4 py-3 transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <div className="grid grid-cols-12 items-center gap-2">
                    <div className="col-span-6 sm:col-span-6 min-w-0">
                      <div className="flex items-center gap-2.5">
                        <span className={`h-2.5 w-2.5 shrink-0 rounded-sm ${cat.swatchClass}`} />
                        <span className="truncate font-medium text-slate-800 line-through decoration-slate-400/70 dark:text-slate-200">
                          {task.title}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 pl-5 text-xs text-slate-500 dark:text-slate-400">
                        <span className={cat.textClass}>{cat.label}</span>
                        {task.notes.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <button
                              type="button"
                              onClick={() => toggleExpand(task.id)}
                              className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                            >
                              {isOpen ? (
                                <ChevronDown className="h-3 w-3" />
                              ) : (
                                <ChevronRight className="h-3 w-3" />
                              )}
                              <span className="tabular-nums">
                                {task.notes.length} {task.notes.length === 1 ? 'note' : 'notes'}
                              </span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="col-span-4 sm:col-span-3 font-mono text-xs text-slate-600 tabular-nums dark:text-slate-300">
                      {formatCompletionDate(task.completedAt)}
                    </div>

                    <div className="col-span-2 sm:col-span-3 flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onRestore(task.id)}
                        title="Restore task to active list"
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50 whitespace-nowrap"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Restore</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(task.id)}
                        title="Delete permanently"
                        aria-label="Delete archived task permanently"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {isOpen && task.notes.length > 0 && (
                    <ul className="mt-2.5 ml-5 space-y-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                      {task.notes.map((note) => (
                        <li
                          key={note.id}
                          className="rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-slate-600 dark:bg-slate-950/60 dark:text-slate-300"
                        >
                          {note.content}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
