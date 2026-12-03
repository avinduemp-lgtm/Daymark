export type TaskCategory = 'work' | 'personal' | 'urgent' | 'errands' | 'focus';

export type TaskPriority = 'low' | 'medium' | 'high';

export type TaskRecurrence = 'none' | 'daily' | 'weekly';

export interface TaskNote {
  id: string;
  content: string;
  createdAt: string;
  updatedAt?: string;
}

export interface TaskItem {
  id: string;
  title: string;
  category: TaskCategory;
  priority: TaskPriority;
  status: 'active' | 'archived';
  dueAt: string | null; // ISO string
  reminderEnabled: boolean;
  reminderMinutesBefore: number; // 0 = at due time, 10, 30, 60
  reminderDispatchedAt: string | null;
  recurrence: TaskRecurrence;
  notes: TaskNote[];
  createdAt: string;
  completedAt: string | null;
}

export interface MobileSyncSettings {
  ntfyTopic: string;
  webhookUrl: string;
  autoNotifySamsung: boolean;
  desktopAlertsEnabled: boolean;
  soundEnabled: boolean;
  deviceName: string;
}

export interface WorkspacePayload {
  roomId: string;
  tasks: TaskItem[];
  settings: MobileSyncSettings;
  updatedAt: string;
}

export interface PushSubscriptionRecord {
  endpoint: string;
  deviceLabel: string;
  createdAt: string;
}

export type WorkspaceTab = 'today' | 'all' | 'archive' | 'widget' | 'mobile';
