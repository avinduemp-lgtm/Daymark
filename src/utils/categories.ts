import type {TaskCategory, TaskPriority} from '../types';

export interface CategoryMeta {
  id: TaskCategory;
  label: string;
  swatchClass: string;
  ringClass: string;
  softBgClass: string;
  textClass: string;
  barColor: string;
}

export const CATEGORY_META: Record<TaskCategory, CategoryMeta> = {
  work: {
    id: 'work',
    label: 'Work',
    swatchClass: 'bg-blue-600',
    ringClass: 'border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/50',
    softBgClass: 'bg-blue-50 dark:bg-blue-950/40',
    textClass: 'text-blue-700 dark:text-blue-300',
    barColor: '#2563EB',
  },
  personal: {
    id: 'personal',
    label: 'Personal',
    swatchClass: 'bg-emerald-500',
    ringClass: 'border-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/50',
    softBgClass: 'bg-emerald-50 dark:bg-emerald-950/40',
    textClass: 'text-emerald-700 dark:text-emerald-300',
    barColor: '#10B981',
  },
  urgent: {
    id: 'urgent',
    label: 'Urgent',
    swatchClass: 'bg-rose-500',
    ringClass: 'border-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50',
    softBgClass: 'bg-rose-50 dark:bg-rose-950/40',
    textClass: 'text-rose-700 dark:text-rose-300',
    barColor: '#F43F5E',
  },
  errands: {
    id: 'errands',
    label: 'Errands',
    swatchClass: 'bg-amber-500',
    ringClass: 'border-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/50',
    softBgClass: 'bg-amber-50 dark:bg-amber-950/40',
    textClass: 'text-amber-700 dark:text-amber-300',
    barColor: '#F59E0B',
  },
  focus: {
    id: 'focus',
    label: 'Focus',
    swatchClass: 'bg-violet-500',
    ringClass: 'border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-950/50',
    softBgClass: 'bg-violet-50 dark:bg-violet-950/40',
    textClass: 'text-violet-700 dark:text-violet-300',
    barColor: '#8B5CF6',
  },
};

export const PRIORITY_LABELS: Record<TaskPriority, {label: string; colorClass: string}> = {
  high: {label: 'High priority', colorClass: 'text-rose-600 dark:text-rose-400'},
  medium: {label: 'Normal', colorClass: 'text-amber-600 dark:text-amber-400'},
  low: {label: 'Low', colorClass: 'text-slate-500 dark:text-slate-400'},
};

export function formatDueShort(iso: string | null): string {
  if (!iso) return 'No due date';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'No due date';

  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const isTomorrow =
    date.getFullYear() === tomorrow.getFullYear() &&
    date.getMonth() === tomorrow.getMonth() &&
    date.getDate() === tomorrow.getDate();

  const timeStr = date.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
  if (isToday) return `Today, ${timeStr}`;
  if (isTomorrow) return `Tomorrow, ${timeStr}`;
  return `${date.toLocaleDateString([], {month: 'short', day: 'numeric'})}, ${timeStr}`;
}

export function formatCompletionDate(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

export function formatCountdown(iso: string | null): {text: string; overdue: boolean} {
  if (!iso) return {text: '', overdue: false};
  const target = new Date(iso).getTime();
  const diffMin = Math.round((target - Date.now()) / 60000);
  if (diffMin < 0) {
    const abs = Math.abs(diffMin);
    if (abs < 60) return {text: `${abs}m overdue`, overdue: true};
    const hrs = Math.round(abs / 60);
    if (hrs < 24) return {text: `${hrs}h overdue`, overdue: true};
    return {text: `${Math.round(hrs / 24)}d overdue`, overdue: true};
  }
  if (diffMin === 0) return {text: 'Due now', overdue: false};
  if (diffMin < 60) return {text: `In ${diffMin}m`, overdue: false};
  const hrs = Math.floor(diffMin / 60);
  if (hrs < 24) return {text: `In ${hrs}h`, overdue: false};
  return {text: `In ${Math.round(hrs / 24)}d`, overdue: false};
}

export function toLocalDateTimeInputValue(iso: string | null): string {
  const d = iso ? new Date(iso) : new Date(Date.now() + 60 * 60 * 1000);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
