import {useCallback, useEffect, useRef, useState} from 'react';
import type {
  MobileSyncSettings,
  PushSubscriptionRecord,
  TaskCategory,
  TaskItem,
  TaskPriority,
  TaskRecurrence,
} from '../types';
import {playReminderChime} from '../utils/sound';
import {showNativeNotification} from '../utils/pushClient';

const ROOM_STORAGE_KEY = 'daymark_room_id';
const CACHE_STORAGE_PREFIX = 'daymark_cache_';

function getInitialRoomId(): string {
  const params = new URLSearchParams(window.location.search);
  const urlRoom = params.get('room');
  if (urlRoom && /^[a-zA-Z0-9_-]{2,48}$/.test(urlRoom)) {
    localStorage.setItem(ROOM_STORAGE_KEY, urlRoom);
    return urlRoom;
  }
  const saved = localStorage.getItem(ROOM_STORAGE_KEY);
  if (saved && /^[a-zA-Z0-9_-]{2,48}$/.test(saved)) {
    return saved;
  }
  const generated = `dm-${Math.floor(1000 + Math.random() * 9000)}`;
  localStorage.setItem(ROOM_STORAGE_KEY, generated);
  return generated;
}

const DEFAULT_SETTINGS: MobileSyncSettings = {
  ntfyTopic: '',
  webhookUrl: '',
  autoNotifySamsung: true,
  desktopAlertsEnabled: true,
  soundEnabled: true,
  deviceName: 'Windows 10 Desktop',
};

export interface InAppAlert {
  id: string;
  taskId: string;
  title: string;
  body: string;
  category: TaskCategory;
  firedAt: string;
}

export interface UndoArchiveAction {
  taskId: string;
  title: string;
  createdReplacementId?: string;
}

export function useWorkspaceStore() {
  const [roomId, setRoomId] = useState<string>(getInitialRoomId);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [settings, setSettings] = useState<MobileSyncSettings>(DEFAULT_SETTINGS);
  const [subscriptions, setSubscriptions] = useState<PushSubscriptionRecord[]>([]);
  const [vapidPublicKey, setVapidPublicKey] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [activeAlerts, setActiveAlerts] = useState<InAppAlert[]>([]);
  const [undoBanner, setUndoBanner] = useState<UndoArchiveAction | null>(null);
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);

  const tasksRef = useRef<TaskItem[]>(tasks);
  const settingsRef = useRef<MobileSyncSettings>(settings);
  tasksRef.current = tasks;
  settingsRef.current = settings;

  const persistToLocalCache = useCallback(
    (id: string, nextTasks: TaskItem[], nextSettings: MobileSyncSettings) => {
      try {
        localStorage.setItem(
          `${CACHE_STORAGE_PREFIX}${id}`,
          JSON.stringify({tasks: nextTasks, settings: nextSettings})
        );
      } catch {
        // Ignore quota errors
      }
    },
    []
  );

  const loadWorkspace = useCallback(
    async (targetRoom: string) => {
      setLoading(true);
      setLastSyncError(null);
      try {
        const res = await fetch(`/api/workspace/${encodeURIComponent(targetRoom)}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        setTasks(data.tasks || []);
        setSettings(data.settings || {...DEFAULT_SETTINGS, ntfyTopic: `daymark-${targetRoom}`});
        setSubscriptions(data.subscriptions || []);
        setVapidPublicKey(data.vapidPublicKey || '');
        persistToLocalCache(
          targetRoom,
          data.tasks || [],
          data.settings || DEFAULT_SETTINGS
        );
      } catch {
        // Fallback to cached local data if offline
        try {
          const cached = localStorage.getItem(`${CACHE_STORAGE_PREFIX}${targetRoom}`);
          if (cached) {
            const parsed = JSON.parse(cached);
            setTasks(parsed.tasks || []);
            setSettings(parsed.settings || DEFAULT_SETTINGS);
          }
        } catch {
          // ignore
        }
        setLastSyncError('Offline or server unreachable — using local workspace cache.');
      } finally {
        setLoading(false);
      }
    },
    [persistToLocalCache]
  );

  useEffect(() => {
    loadWorkspace(roomId);
  }, [roomId, loadWorkspace]);

  const syncRemote = useCallback(
    async (nextTasks: TaskItem[], nextSettings: MobileSyncSettings) => {
      persistToLocalCache(roomId, nextTasks, nextSettings);
      setSyncing(true);
      try {
        const res = await fetch(`/api/workspace/${encodeURIComponent(roomId)}`, {
          method: 'PUT',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({tasks: nextTasks, settings: nextSettings}),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setLastSyncError(null);
      } catch {
        setLastSyncError('Changes saved locally; sync will retry when online.');
      } finally {
        setSyncing(false);
      }
    },
    [roomId, persistToLocalCache]
  );

  const changeRoom = useCallback((nextRoomRaw: string) => {
    const cleaned = nextRoomRaw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
    if (!cleaned) return;
    localStorage.setItem(ROOM_STORAGE_KEY, cleaned);
    setRoomId(cleaned);
  }, []);

  const createTask = useCallback(
    (input: {
      title: string;
      category: TaskCategory;
      priority: TaskPriority;
      dueAt: string | null;
      reminderEnabled: boolean;
      reminderMinutesBefore: number;
      recurrence: TaskRecurrence;
      initialNote?: string;
    }) => {
      const now = new Date().toISOString();
      const newTask: TaskItem = {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: input.title.trim(),
        category: input.category,
        priority: input.priority,
        status: 'active',
        dueAt: input.dueAt,
        reminderEnabled: input.reminderEnabled,
        reminderMinutesBefore: input.reminderMinutesBefore,
        reminderDispatchedAt: null,
        recurrence: input.recurrence,
        notes: input.initialNote?.trim()
          ? [
              {
                id: `note-${Date.now()}`,
                content: input.initialNote.trim(),
                createdAt: now,
              },
            ]
          : [],
        createdAt: now,
        completedAt: null,
      };
      const next = [newTask, ...tasksRef.current];
      setTasks(next);
      syncRemote(next, settingsRef.current);
      return newTask;
    },
    [syncRemote]
  );

  const updateTask = useCallback(
    (taskId: string, patch: Partial<TaskItem>) => {
      const next = tasksRef.current.map((t) => (t.id === taskId ? {...t, ...patch} : t));
      setTasks(next);
      syncRemote(next, settingsRef.current);
    },
    [syncRemote]
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      const next = tasksRef.current.filter((t) => t.id !== taskId);
      setTasks(next);
      syncRemote(next, settingsRef.current);
    },
    [syncRemote]
  );

  const completeAndArchiveTask = useCallback(
    (taskId: string) => {
      const target = tasksRef.current.find((t) => t.id === taskId);
      if (!target || target.status === 'archived') return;

      const completedAt = new Date().toISOString();
      let replacementId: string | undefined;
      const updated = tasksRef.current.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: 'archived' as const,
              completedAt,
            }
          : t
      );

      // If task repeats daily or weekly, schedule the next active instance while archiving this completed one
      if (target.recurrence !== 'none') {
        const baseDue = target.dueAt ? new Date(target.dueAt) : new Date();
        const deltaDays = target.recurrence === 'daily' ? 1 : 7;
        baseDue.setDate(baseDue.getDate() + deltaDays);
        replacementId = `task-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
        const nextTask: TaskItem = {
          ...target,
          id: replacementId,
          status: 'active',
          dueAt: baseDue.toISOString(),
          reminderDispatchedAt: null,
          createdAt: new Date().toISOString(),
          completedAt: null,
        };
        updated.unshift(nextTask);
      }

      setTasks(updated);
      syncRemote(updated, settingsRef.current);
      setUndoBanner({
        taskId,
        title: target.title,
        createdReplacementId: replacementId,
      });
    },
    [syncRemote]
  );

  const restoreFromArchive = useCallback(
    (taskId: string, removeReplacementId?: string) => {
      let next = tasksRef.current.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: 'active' as const,
              completedAt: null,
            }
          : t
      );
      if (removeReplacementId) {
        next = next.filter((t) => t.id !== removeReplacementId);
      }
      setTasks(next);
      setUndoBanner(null);
      syncRemote(next, settingsRef.current);
    },
    [syncRemote]
  );

  const clearArchive = useCallback(() => {
    const next = tasksRef.current.filter((t) => t.status !== 'archived');
    setTasks(next);
    syncRemote(next, settingsRef.current);
  }, [syncRemote]);

  const addNoteToTask = useCallback(
    (taskId: string, content: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      const now = new Date().toISOString();
      const next = tasksRef.current.map((t) =>
        t.id === taskId
          ? {
              ...t,
              notes: [
                ...t.notes,
                {
                  id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                  content: trimmed,
                  createdAt: now,
                },
              ],
            }
          : t
      );
      setTasks(next);
      syncRemote(next, settingsRef.current);
    },
    [syncRemote]
  );

  const updateNoteInTask = useCallback(
    (taskId: string, noteId: string, content: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      const now = new Date().toISOString();
      const next = tasksRef.current.map((t) =>
        t.id === taskId
          ? {
              ...t,
              notes: t.notes.map((n) =>
                n.id === noteId ? {...n, content: trimmed, updatedAt: now} : n
              ),
            }
          : t
      );
      setTasks(next);
      syncRemote(next, settingsRef.current);
    },
    [syncRemote]
  );

  const deleteNoteFromTask = useCallback(
    (taskId: string, noteId: string) => {
      const next = tasksRef.current.map((t) =>
        t.id === taskId
          ? {
              ...t,
              notes: t.notes.filter((n) => n.id !== noteId),
            }
          : t
      );
      setTasks(next);
      syncRemote(next, settingsRef.current);
    },
    [syncRemote]
  );

  const updateSettings = useCallback(
    (patch: Partial<MobileSyncSettings>) => {
      const next = {...settingsRef.current, ...patch};
      setSettings(next);
      syncRemote(tasksRef.current, next);
    },
    [syncRemote]
  );

  const sendTaskToSamsung = useCallback(
    async (task: TaskItem) => {
      const firstNote = task.notes[0]?.content;
      const dueStr = task.dueAt
        ? new Date(task.dueAt).toLocaleString([], {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })
        : 'No due time set';
      const body = firstNote ? `${firstNote} · ${dueStr}` : `Due: ${dueStr}`;

      const res = await fetch('/api/notify/samsung', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          roomId,
          taskId: task.id,
          title: `Reminder: ${task.title}`,
          body,
          priority: task.priority,
          ntfyTopic: settingsRef.current.ntfyTopic,
          webhookUrl: settingsRef.current.webhookUrl,
        }),
      });
      return res.json();
    },
    [roomId]
  );

  const dismissAlert = useCallback((alertId: string) => {
    setActiveAlerts((prev) => prev.filter((a) => a.id !== alertId));
  }, []);

  // Client-side reminder scheduler (fires desktop OS notification, sound chime, & in-app alert banner)
  useEffect(() => {
    const checkReminders = () => {
      const nowMs = Date.now();
      const currentTasks = tasksRef.current;
      const currentSettings = settingsRef.current;
      let changed = false;

      const updated = currentTasks.map((task) => {
        if (
          task.status === 'active' &&
          task.reminderEnabled &&
          task.dueAt &&
          !task.reminderDispatchedAt
        ) {
          const triggerMs =
            new Date(task.dueAt).getTime() - (task.reminderMinutesBefore || 0) * 60 * 1000;
          if (!Number.isNaN(triggerMs) && nowMs >= triggerMs) {
            changed = true;
            const noteLine = task.notes[0]?.content;
            const alertBody = noteLine
              ? `${noteLine} (Due ${new Date(task.dueAt).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})})`
              : `Scheduled for ${new Date(task.dueAt).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}`;

            if (currentSettings.desktopAlertsEnabled) {
              showNativeNotification(`Reminder: ${task.title}`, alertBody, task.id);
            }
            if (currentSettings.soundEnabled) {
              playReminderChime();
            }

            setActiveAlerts((prev) => [
              {
                id: `alert-${task.id}-${Date.now()}`,
                taskId: task.id,
                title: task.title,
                body: alertBody,
                category: task.category,
                firedAt: new Date().toISOString(),
              },
              ...prev.slice(0, 3),
            ]);

            if (currentSettings.autoNotifySamsung) {
              fetch('/api/notify/samsung', {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({
                  roomId,
                  taskId: task.id,
                  title: `Reminder: ${task.title}`,
                  body: alertBody,
                  priority: task.priority,
                  ntfyTopic: currentSettings.ntfyTopic,
                  webhookUrl: currentSettings.webhookUrl,
                }),
              }).catch(() => {});
            }

            return {
              ...task,
              reminderDispatchedAt: new Date().toISOString(),
            };
          }
        }
        return task;
      });

      if (changed) {
        setTasks(updated);
        syncRemote(updated, currentSettings);
      }
    };

    const interval = setInterval(checkReminders, 10000);
    return () => clearInterval(interval);
  }, [roomId, syncRemote]);

  // Auto-hide undo banner after 6 seconds
  useEffect(() => {
    if (!undoBanner) return;
    const timer = setTimeout(() => setUndoBanner(null), 6000);
    return () => clearTimeout(timer);
  }, [undoBanner]);

  return {
    roomId,
    changeRoom,
    tasks,
    settings,
    subscriptions,
    vapidPublicKey,
    loading,
    syncing,
    lastSyncError,
    activeAlerts,
    dismissAlert,
    undoBanner,
    dismissUndo: () => setUndoBanner(null),
    reloadWorkspace: () => loadWorkspace(roomId),
    createTask,
    updateTask,
    deleteTask,
    completeAndArchiveTask,
    restoreFromArchive,
    clearArchive,
    addNoteToTask,
    updateNoteInTask,
    deleteNoteFromTask,
    updateSettings,
    sendTaskToSamsung,
  };
}
