import React, {useEffect, useMemo, useState} from 'react';
import {
  Archive,
  Bell,
  CalendarClock,
  CheckCircle2,
  LayoutGrid,
  ListTodo,
  Menu,
  Moon,
  Plus,
  Search,
  Smartphone,
  Sun,
  X,
} from 'lucide-react';
import {ArchiveFolderView} from './components/ArchiveFolderView';
import {DesktopWidgetView} from './components/DesktopWidgetView';
import {OfflineIndicator, PWAInstallButton} from './components/PWAInstallButton';
import {SamsungSyncView} from './components/SamsungSyncView';
import {TaskModal} from './components/TaskModal';
import {TaskRow} from './components/TaskRow';
import {WidgetPanel} from './components/WidgetPanel';
import {useWorkspaceStore} from './hooks/useWorkspaceStore';
import type {TaskCategory, TaskItem, WorkspaceTab} from './types';
import {CATEGORY_META, formatDueShort, toLocalDateTimeInputValue} from './utils/categories';
import {subscribeBrowserPush} from './utils/pushClient';

const THEME_STORAGE_KEY = 'daymark_theme';

export default function App() {
  const store = useWorkspaceStore();

  const isStandaloneWidget = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('view') === 'widget';
  }, []);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('today');
  const [categoryFilter, setCategoryFilter] = useState<TaskCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'due' | 'priority' | 'newest'>('due');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [floatingWidgetOpen, setFloatingWidgetOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Quick inline task + note bar state
  const [quickTitle, setQuickTitle] = useState('');
  const [quickNote, setQuickNote] = useState('');
  const [quickCategory, setQuickCategory] = useState<TaskCategory>('work');
  const [quickDueLocal, setQuickDueLocal] = useState(() => toLocalDateTimeInputValue(null));

  // Theme state synced with <html class="dark">
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark';
  });

  // Notification permission state
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );
  const [notifBannerDismissed, setNotifBannerDismissed] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem(THEME_STORAGE_KEY, 'light');
    }
  }, [darkMode]);

  const activeTasks = useMemo(
    () => store.tasks.filter((t) => t.status === 'active'),
    [store.tasks]
  );

  const archivedTasks = useMemo(
    () => store.tasks.filter((t) => t.status === 'archived'),
    [store.tasks]
  );

  const dueTodayCount = useMemo(() => {
    const now = new Date();
    return activeTasks.filter((t) => {
      if (!t.dueAt) return false;
      const d = new Date(t.dueAt);
      return (
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth() &&
        d.getDate() === now.getDate()
      );
    }).length;
  }, [activeTasks]);

  const nextReminderTask = useMemo(() => {
    const upcoming = activeTasks
      .filter((t) => t.dueAt)
      .sort((a, b) => new Date(a.dueAt!).getTime() - new Date(b.dueAt!).getTime());
    return upcoming[0] || null;
  }, [activeTasks]);

  const filteredActiveTasks = useMemo(() => {
    const now = new Date();
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    const q = searchQuery.trim().toLowerCase();

    const list = activeTasks.filter((t) => {
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (activeTab === 'today') {
        if (t.dueAt && new Date(t.dueAt).getTime() > endOfToday.getTime()) {
          return false;
        }
      }
      if (q) {
        const matchesTitle = t.title.toLowerCase().includes(q);
        const matchesNote = t.notes.some((n) => n.content.toLowerCase().includes(q));
        if (!matchesTitle && !matchesNote) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'priority') {
        const rank = {high: 0, medium: 1, low: 2};
        return rank[a.priority] - rank[b.priority];
      }
      if (sortBy === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (!a.dueAt && !b.dueAt) return 0;
      if (!a.dueAt) return 1;
      if (!b.dueAt) return -1;
      return new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime();
    });
  }, [activeTasks, categoryFilter, activeTab, searchQuery, sortBy]);

  const categoryBreakdown = useMemo(() => {
    const total = activeTasks.length || 1;
    return (Object.keys(CATEGORY_META) as TaskCategory[]).map((key) => {
      const count = activeTasks.filter((t) => t.category === key).length;
      return {
        key,
        count,
        percent: (count / total) * 100,
        meta: CATEGORY_META[key],
      };
    });
  }, [activeTasks]);

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    store.createTask({
      title: quickTitle.trim(),
      category: quickCategory,
      priority: 'medium',
      dueAt: quickDueLocal ? new Date(quickDueLocal).toISOString() : null,
      reminderEnabled: Boolean(quickDueLocal),
      reminderMinutesBefore: 10,
      recurrence: 'none',
      initialNote: quickNote.trim(),
    });
    setQuickTitle('');
    setQuickNote('');
  };

  const handleWidgetQuickAdd = (title: string, note: string, category: TaskCategory) => {
    store.createTask({
      title,
      category,
      priority: 'medium',
      dueAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      reminderEnabled: true,
      reminderMinutesBefore: 10,
      recurrence: 'none',
      initialNote: note,
    });
  };

  const handleEnableNotifications = async () => {
    const res = await subscribeBrowserPush(
      store.roomId,
      store.vapidPublicKey,
      store.settings.deviceName || 'Windows 10 Desktop'
    );
    if (typeof Notification !== 'undefined') {
      setNotifPermission(Notification.permission);
    }
    if (res.ok) {
      store.updateSettings({desktopAlertsEnabled: true});
    }
  };

  const handleSendSamsungWrapper = async (task: TaskItem) => {
    await store.sendTaskToSamsung(task);
  };

  // Dedicated Windows 10 Desktop Widget View (?view=widget)
  if (isStandaloneWidget) {
    return (
      <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100">
        <WidgetPanel
          tasks={store.tasks}
          archivedCount={archivedTasks.length}
          roomId={store.roomId}
          standalone
          onComplete={store.completeAndArchiveTask}
          onQuickAdd={handleWidgetQuickAdd}
          onSendSamsung={handleSendSamsungWrapper}
        />
        <OfflineIndicator />
      </div>
    );
  }

  const navItems: {id: WorkspaceTab; label: string; icon: React.ReactNode; count?: number}[] = [
    {id: 'today', label: 'Today', icon: <CalendarClock className="h-4 w-4" />},
    {
      id: 'all',
      label: 'All Tasks',
      icon: <ListTodo className="h-4 w-4" />,
      count: activeTasks.length,
    },
    {
      id: 'archive',
      label: 'Archive',
      icon: <Archive className="h-4 w-4" />,
      count: archivedTasks.length,
    },
    {id: 'widget', label: 'Widget', icon: <LayoutGrid className="h-4 w-4" />},
    {id: 'mobile', label: 'Samsung Sync', icon: <Smartphone className="h-4 w-4" />},
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle workspace menu"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('today');
              }}
              className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
            >
              Daymark
            </a>
          </div>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                      : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingTask(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>New Task</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main 1440px Sidebar + Workspace Layout */}
      <div className="mx-auto flex max-w-[1440px] gap-6 px-4 py-6 sm:px-6">
        {/* Left Sidebar */}
        <aside
          className={`${
            mobileMenuOpen ? 'fixed inset-y-0 left-0 z-40 block w-72 bg-white p-5 shadow-2xl dark:bg-slate-900' : 'hidden'
          } lg:static lg:block lg:w-64 lg:shrink-0 lg:bg-transparent lg:p-0 lg:shadow-none`}
        >
          <div className="space-y-6">
            {mobileMenuOpen && (
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 lg:hidden dark:border-slate-800">
                <span className="font-display font-bold text-slate-900 dark:text-white">
                  Workspace
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded p-1 text-slate-500"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            )}

            {/* Views */}
            <div>
              <p className="px-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Workspace
              </p>
              <div className="mt-2 space-y-1">
                {navItems.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        active
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        {item.icon}
                        <span>{item.label}</span>
                      </span>
                      {typeof item.count === 'number' && (
                        <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Category Color Filters */}
            <div>
              <p className="px-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Color Categories
              </p>
              <div className="mt-2 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('all');
                    if (activeTab === 'archive' || activeTab === 'widget' || activeTab === 'mobile') {
                      setActiveTab('all');
                    }
                    setMobileMenuOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-sm transition-colors ${
                    categoryFilter === 'all'
                      ? 'bg-slate-200/70 font-semibold text-slate-900 dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
                  }`}
                >
                  <span>All Categories</span>
                  <span className="font-mono text-xs tabular-nums">{activeTasks.length}</span>
                </button>
                {(Object.keys(CATEGORY_META) as TaskCategory[]).map((catKey) => {
                  const meta = CATEGORY_META[catKey];
                  const count = activeTasks.filter((t) => t.category === catKey).length;
                  const active = categoryFilter === catKey;
                  return (
                    <button
                      key={catKey}
                      type="button"
                      onClick={() => {
                        setCategoryFilter(catKey);
                        if (activeTab === 'archive' || activeTab === 'widget' || activeTab === 'mobile') {
                          setActiveTab('all');
                        }
                        setMobileMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-sm transition-colors ${
                        active
                          ? 'bg-slate-200/70 font-semibold text-slate-900 dark:bg-slate-800 dark:text-white'
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className={`h-2.5 w-2.5 rounded-sm ${meta.swatchClass}`} />
                        <span>{meta.label}</span>
                      </span>
                      <span className="font-mono text-xs tabular-nums">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Windows 10 Desktop App, Widget & Theme */}
            <div className="space-y-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
              <PWAInstallButton
                compact
                onOpenInstallGuide={() => {
                  setActiveTab('widget');
                  setMobileMenuOpen(false);
                }}
              />

              <button
                type="button"
                onClick={() => {
                  setFloatingWidgetOpen((prev) => !prev);
                  setMobileMenuOpen(false);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <LayoutGrid className="h-4 w-4 text-emerald-600" />
                <span>{floatingWidgetOpen ? 'Hide Floating Widget' : 'Show Floating Widget'}</span>
              </button>

              <button
                type="button"
                onClick={() => setDarkMode((prev) => !prev)}
                className="flex w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <span>Appearance</span>
                <span className="inline-flex items-center gap-1.5">
                  {darkMode ? <Moon className="h-3.5 w-3.5 text-blue-400" /> : <Sun className="h-3.5 w-3.5 text-amber-500" />}
                  <span>{darkMode ? 'Dark' : 'Light'}</span>
                </span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <main className="min-w-0 flex-1 space-y-5">
          {/* Active Due Reminder Alert Banner(s) */}
          {store.activeAlerts.map((alert) => (
            <div
              key={alert.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Bell className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div className="min-w-0">
                  <p className="font-display font-semibold truncate">
                    Reminder Due: {alert.title}
                  </p>
                  <p className="text-xs text-amber-800 dark:text-amber-200 truncate">
                    {alert.body}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    store.completeAndArchiveTask(alert.taskId);
                    store.dismissAlert(alert.id);
                  }}
                  className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 whitespace-nowrap"
                >
                  Complete &amp; Archive
                </button>
                <button
                  type="button"
                  onClick={() => store.dismissAlert(alert.id)}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-200/60 dark:text-amber-200 dark:hover:bg-amber-900"
                >
                  Dismiss
                </button>
              </div>
            </div>
          ))}

          {/* Desktop Notification Permission Prompt (clean, dismissible) */}
          {notifPermission === 'default' && !notifBannerDismissed && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-3 dark:border-blue-900 dark:bg-blue-950/40">
              <div className="flex items-center gap-3">
                <Bell className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                <p className="text-sm text-slate-700 dark:text-slate-200">
                  Enable Windows 10 desktop notification alerts so due reminders pop up on your screen.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleEnableNotifications()}
                  className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
                >
                  Enable Alerts
                </button>
                <button
                  type="button"
                  onClick={() => setNotifBannerDismissed(true)}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-blue-100 dark:text-slate-300 dark:hover:bg-blue-900/50"
                >
                  Later
                </button>
              </div>
            </div>
          )}

          {/* Summary Strip + Proportional Color Bar */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Active Tasks
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
                  {activeTasks.length}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Due Today
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-blue-600 tabular-nums dark:text-blue-400">
                  {dueTodayCount}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Archived Folder
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                  {archivedTasks.length}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Next Reminder
                </p>
                <p className="mt-1 truncate font-mono text-sm font-semibold text-slate-800 tabular-nums dark:text-slate-200">
                  {nextReminderTask ? formatDueShort(nextReminderTask.dueAt) : 'None scheduled'}
                </p>
              </div>
            </div>

            {activeTasks.length > 0 && (
              <div className="mt-3.5">
                <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  {categoryBreakdown.map((seg) =>
                    seg.count > 0 ? (
                      <div
                        key={seg.key}
                        style={{
                          width: `${seg.percent}%`,
                          backgroundColor: seg.meta.barColor,
                        }}
                        title={`${seg.meta.label}: ${seg.count}`}
                      />
                    ) : null
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Tab Views */}
          {(activeTab === 'today' || activeTab === 'all') && (
            <div className="space-y-4">
              {/* Quick Inline Task + Note Composer */}
              <form
                onSubmit={handleQuickCreate}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                    placeholder="Add a new task..."
                    className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-900 outline-none transition-colors focus:border-blue-600 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={quickCategory}
                      onChange={(e) => setQuickCategory(e.target.value as TaskCategory)}
                      aria-label="Category"
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                    >
                      {(Object.keys(CATEGORY_META) as TaskCategory[]).map((c) => (
                        <option key={c} value={c}>
                          {CATEGORY_META[c].label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="datetime-local"
                      value={quickDueLocal}
                      onChange={(e) => setQuickDueLocal(e.target.value)}
                      aria-label="Due date and time"
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-700 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                    />
                    <button
                      type="submit"
                      disabled={!quickTitle.trim()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-40 whitespace-nowrap shrink-0"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Task</span>
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={quickNote}
                  onChange={(e) => setQuickNote(e.target.value)}
                  placeholder="Optional note under this task (e.g. phone number, checklist, link)..."
                  className="mt-2.5 w-full rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-1.5 text-xs text-slate-700 outline-none transition-colors focus:border-blue-600 focus:bg-white dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300"
                />
              </form>

              {/* Toolbar: Search + Sort */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {activeTab === 'today' ? "Today's Tasks & Overdue" : 'All Active Tasks'}
                  </h1>
                  {categoryFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setCategoryFilter('all')}
                      className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                    >
                      Clear {CATEGORY_META[categoryFilter].label} filter
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="relative flex-1 sm:w-56">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter tasks or notes..."
                      className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'due' | 'priority' | 'newest')}
                    aria-label="Sort tasks"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <option value="due">Soonest due</option>
                    <option value="priority">Highest priority</option>
                    <option value="newest">Newest added</option>
                  </select>
                </div>
              </div>

              {/* Task List */}
              {store.loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-20 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                    />
                  ))}
                </div>
              ) : filteredActiveTasks.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-900">
                  <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-500" />
                  <h3 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-white">
                    {searchQuery || categoryFilter !== 'all'
                      ? 'No matching tasks found'
                      : 'You are all caught up'}
                  </h3>
                  <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                    {searchQuery || categoryFilter !== 'all'
                      ? 'Adjust your search or category filter to view more tasks.'
                      : 'Create a task above with notes and a reminder time, or inspect completed items in the Archive folder.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTask(null);
                      setModalOpen(true);
                    }}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Schedule a Task</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredActiveTasks.map((task) => (
                    <TaskRow
                      key={task.id}
                      task={task}
                      onComplete={store.completeAndArchiveTask}
                      onEdit={(t) => {
                        setEditingTask(t);
                        setModalOpen(true);
                      }}
                      onDelete={store.deleteTask}
                      onAddNote={store.addNoteToTask}
                      onUpdateNote={store.updateNoteInTask}
                      onDeleteNote={store.deleteNoteFromTask}
                      onSendSamsung={handleSendSamsungWrapper}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'archive' && (
            <ArchiveFolderView
              archivedTasks={archivedTasks}
              onRestore={(id) => store.restoreFromArchive(id)}
              onDelete={store.deleteTask}
              onClearAll={store.clearArchive}
            />
          )}

          {activeTab === 'widget' && (
            <DesktopWidgetView
              tasks={store.tasks}
              archivedCount={archivedTasks.length}
              roomId={store.roomId}
              ntfyTopic={store.settings.ntfyTopic}
              floatingWidgetOpen={floatingWidgetOpen}
              onToggleFloatingWidget={() => setFloatingWidgetOpen((prev) => !prev)}
              onComplete={store.completeAndArchiveTask}
              onQuickAdd={handleWidgetQuickAdd}
              onSendSamsung={handleSendSamsungWrapper}
            />
          )}

          {activeTab === 'mobile' && (
            <SamsungSyncView
              roomId={store.roomId}
              settings={store.settings}
              subscriptions={store.subscriptions}
              vapidPublicKey={store.vapidPublicKey}
              onChangeRoom={store.changeRoom}
              onUpdateSettings={store.updateSettings}
            />
          )}
        </main>
      </div>

      {/* Optional In-App Floating Desktop Widget Dock */}
      {floatingWidgetOpen && (
        <div className="fixed bottom-4 right-4 z-40 w-[360px] max-w-[calc(100vw-2rem)] shadow-2xl">
          <div className="mb-1.5 flex justify-end">
            <button
              type="button"
              onClick={() => setFloatingWidgetOpen(false)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <X className="h-3.5 w-3.5" />
              <span>Close Widget</span>
            </button>
          </div>
          <WidgetPanel
            tasks={store.tasks}
            archivedCount={archivedTasks.length}
            roomId={store.roomId}
            onComplete={store.completeAndArchiveTask}
            onQuickAdd={handleWidgetQuickAdd}
            onSendSamsung={handleSendSamsungWrapper}
          />
        </div>
      )}

      {/* Undo Archive Toast */}
      {store.undoBanner && (
        <div className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-4 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-xl dark:bg-slate-800">
          <span className="truncate max-w-[260px] sm:max-w-sm">
            Moved <strong className="font-semibold">{store.undoBanner.title}</strong> to Archive
          </span>
          <button
            type="button"
            onClick={() =>
              store.restoreFromArchive(
                store.undoBanner!.taskId,
                store.undoBanner!.createdReplacementId
              )
            }
            className="font-semibold text-blue-400 hover:text-blue-300 whitespace-nowrap"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={store.dismissUndo}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <TaskModal
        open={modalOpen}
        editingTask={editingTask}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSave={(data) => {
          if (editingTask) {
            store.updateTask(editingTask.id, {
              title: data.title,
              category: data.category,
              priority: data.priority,
              dueAt: data.dueAt,
              reminderEnabled: data.reminderEnabled,
              reminderMinutesBefore: data.reminderMinutesBefore,
              recurrence: data.recurrence,
              reminderDispatchedAt: null,
            });
          } else {
            store.createTask(data);
          }
        }}
      />

      <OfflineIndicator />
    </div>
  );
}
