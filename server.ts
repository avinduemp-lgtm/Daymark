import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import * as webpush from 'web-push';
import {fileURLToPath} from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT =
  process.env.NODE_ENV === 'production'
    ? Number(process.env.PORT || 3000)
    : 3000;
const DATA_DIR = path.join(__dirname, 'data');
const WORKSPACES_FILE = path.join(DATA_DIR, 'workspaces.json');
const VAPID_FILE = path.join(DATA_DIR, 'vapid.json');

interface ServerTaskNote {
  id: string;
  content: string;
  createdAt: string;
  updatedAt?: string;
}

interface ServerTaskItem {
  id: string;
  title: string;
  category: 'work' | 'personal' | 'urgent' | 'errands' | 'focus';
  priority: 'low' | 'medium' | 'high';
  status: 'active' | 'archived';
  dueAt: string | null;
  reminderEnabled: boolean;
  reminderMinutesBefore: number;
  reminderDispatchedAt: string | null;
  recurrence: 'none' | 'daily' | 'weekly';
  notes: ServerTaskNote[];
  createdAt: string;
  completedAt: string | null;
}

interface ServerSettings {
  ntfyTopic: string;
  webhookUrl: string;
  autoNotifySamsung: boolean;
  desktopAlertsEnabled: boolean;
  soundEnabled: boolean;
  deviceName: string;
}

interface StoredSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  deviceLabel: string;
  createdAt: string;
}

interface WorkspaceRecord {
  roomId: string;
  tasks: ServerTaskItem[];
  settings: ServerSettings;
  subscriptions: StoredSubscription[];
  updatedAt: string;
}

interface VapidKeys {
  publicKey: string;
  privateKey: string;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
}

function loadOrCreateVapidKeys(): VapidKeys {
  ensureDataDir();
  if (fs.existsSync(VAPID_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(VAPID_FILE, 'utf8')) as VapidKeys;
      if (parsed.publicKey && parsed.privateKey) {
        return parsed;
      }
    } catch {
      // Regenerate if corrupted
    }
  }
  const keys = webpush.generateVAPIDKeys();
  fs.writeFileSync(VAPID_FILE, JSON.stringify(keys, null, 2), 'utf8');
  return keys;
}

function loadWorkspaces(): Record<string, WorkspaceRecord> {
  ensureDataDir();
  if (!fs.existsSync(WORKSPACES_FILE)) {
    return {};
  }
  try {
    return JSON.parse(fs.readFileSync(WORKSPACES_FILE, 'utf8')) as Record<string, WorkspaceRecord>;
  } catch {
    return {};
  }
}

function saveWorkspaces(store: Record<string, WorkspaceRecord>): void {
  ensureDataDir();
  fs.writeFileSync(WORKSPACES_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function sanitizeRoomId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned.slice(0, 48) || 'default';
}

function buildDefaultWorkspace(roomId: string): WorkspaceRecord {
  const now = new Date();
  const inTwoHours = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  const tomorrowMorning = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  tomorrowMorning.setHours(9, 30, 0, 0);
  const yesterday = new Date(now.getTime() - 22 * 60 * 60 * 1000);

  return {
    roomId,
    tasks: [
      {
        id: 'task-welcome-1',
        title: 'Finalize Q4 project milestone schedule',
        category: 'work',
        priority: 'high',
        status: 'active',
        dueAt: inTwoHours.toISOString(),
        reminderEnabled: true,
        reminderMinutesBefore: 10,
        reminderDispatchedAt: null,
        recurrence: 'none',
        notes: [
          {
            id: 'note-w1-1',
            content: 'Confirm client delivery dates with design & engineering leads.',
            createdAt: now.toISOString(),
          },
          {
            id: 'note-w1-2',
            content: 'Attach budget breakdown spreadsheet before sending recap.',
            createdAt: now.toISOString(),
          },
        ],
        createdAt: now.toISOString(),
        completedAt: null,
      },
      {
        id: 'task-welcome-2',
        title: 'Pair Samsung Galaxy phone for mobile reminders',
        category: 'focus',
        priority: 'medium',
        status: 'active',
        dueAt: tomorrowMorning.toISOString(),
        reminderEnabled: true,
        reminderMinutesBefore: 0,
        reminderDispatchedAt: null,
        recurrence: 'none',
        notes: [
          {
            id: 'note-w2-1',
            content: 'Open Samsung Sync tab, scan QR code or copy ntfy channel topic.',
            createdAt: now.toISOString(),
          },
        ],
        createdAt: now.toISOString(),
        completedAt: null,
      },
      {
        id: 'task-welcome-3',
        title: 'Install Daymark as a Windows 10 Desktop App & Widget',
        category: 'personal',
        priority: 'low',
        status: 'archived',
        dueAt: yesterday.toISOString(),
        reminderEnabled: false,
        reminderMinutesBefore: 0,
        reminderDispatchedAt: null,
        recurrence: 'none',
        notes: [
          {
            id: 'note-w3-1',
            content: 'Completed tasks automatically move here with their exact completion timestamp.',
            createdAt: yesterday.toISOString(),
          },
        ],
        createdAt: yesterday.toISOString(),
        completedAt: yesterday.toISOString(),
      },
    ],
    settings: {
      ntfyTopic: `daymark-${roomId.toLowerCase()}`,
      webhookUrl: '',
      autoNotifySamsung: true,
      desktopAlertsEnabled: true,
      soundEnabled: true,
      deviceName: 'Windows 10 Desktop',
    },
    subscriptions: [],
    updatedAt: now.toISOString(),
  };
}

const vapidKeys = loadOrCreateVapidKeys();
webpush.setVapidDetails(
  'mailto:reminders@daymark.app',
  vapidKeys.publicKey,
  vapidKeys.privateKey
);

let workspaceStore: Record<string, WorkspaceRecord> = loadWorkspaces();

function getOrCreateWorkspace(rawRoomId: string): WorkspaceRecord {
  const roomId = sanitizeRoomId(rawRoomId);
  if (!workspaceStore[roomId]) {
    workspaceStore[roomId] = buildDefaultWorkspace(roomId);
    saveWorkspaces(workspaceStore);
  }
  return workspaceStore[roomId];
}

async function dispatchSamsungAndPush(
  workspace: WorkspaceRecord,
  payload: {
    title: string;
    body: string;
    taskId?: string;
    priority?: 'low' | 'medium' | 'high';
    overrideNtfyTopic?: string;
    overrideWebhookUrl?: string;
  }
) {
  const results: {
    ntfy: {sent: boolean; detail: string};
    webPush: {sent: number; failed: number};
    webhook: {sent: boolean; detail: string};
  } = {
    ntfy: {sent: false, detail: 'Not configured'},
    webPush: {sent: 0, failed: 0},
    webhook: {sent: false, detail: 'Not configured'},
  };

  const ntfyTopic = (payload.overrideNtfyTopic ?? workspace.settings.ntfyTopic).trim();
  if (ntfyTopic) {
    try {
      const ntfyPriority =
        payload.priority === 'high' ? '5' : payload.priority === 'low' ? '2' : '4';
      const resp = await fetch(`https://ntfy.sh/${encodeURIComponent(ntfyTopic)}`, {
        method: 'POST',
        headers: {
          Title: payload.title,
          Priority: ntfyPriority,
          Tags: 'bell,alarm_clock',
        },
        body: payload.body,
      });
      if (resp.ok) {
        results.ntfy = {sent: true, detail: `Delivered to ntfy.sh/${ntfyTopic}`};
      } else {
        results.ntfy = {sent: false, detail: `ntfy returned HTTP ${resp.status}`};
      }
    } catch (err) {
      results.ntfy = {
        sent: false,
        detail: err instanceof Error ? err.message : 'ntfy request failed',
      };
    }
  }

  const webhookUrl = (payload.overrideWebhookUrl ?? workspace.settings.webhookUrl).trim();
  if (webhookUrl) {
    try {
      const resp = await fetch(webhookUrl, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          source: 'Daymark',
          title: payload.title,
          message: payload.body,
          taskId: payload.taskId || null,
          priority: payload.priority || 'medium',
          sentAt: new Date().toISOString(),
        }),
      });
      results.webhook = resp.ok
        ? {sent: true, detail: 'Delivered to webhook'}
        : {sent: false, detail: `Webhook returned HTTP ${resp.status}`};
    } catch (err) {
      results.webhook = {
        sent: false,
        detail: err instanceof Error ? err.message : 'Webhook request failed',
      };
    }
  }

  if (workspace.subscriptions.length > 0) {
    const pushPayload = JSON.stringify({
      title: payload.title,
      body: payload.body,
      taskId: payload.taskId || '',
      url: '/',
    });
    const survivingSubs: StoredSubscription[] = [];
    for (const sub of workspace.subscriptions) {
      try {
        await webpush.sendNotification(
          {endpoint: sub.endpoint, keys: sub.keys},
          pushPayload
        );
        results.webPush.sent += 1;
        survivingSubs.push(sub);
      } catch (err: unknown) {
        const statusCode =
          typeof err === 'object' && err !== null && 'statusCode' in err
            ? Number((err as {statusCode: number}).statusCode)
            : 0;
        results.webPush.failed += 1;
        if (statusCode !== 404 && statusCode !== 410) {
          survivingSubs.push(sub);
        }
      }
    }
    if (survivingSubs.length !== workspace.subscriptions.length) {
      workspace.subscriptions = survivingSubs;
      saveWorkspaces(workspaceStore);
    }
  }

  return results;
}

// Background reminder scheduler for Samsung push even when desktop tab is closed
setInterval(async () => {
  const nowMs = Date.now();
  let modified = false;

  for (const roomId of Object.keys(workspaceStore)) {
    const ws = workspaceStore[roomId];
    if (!ws.settings.autoNotifySamsung) continue;

    for (const task of ws.tasks) {
      if (
        task.status === 'active' &&
        task.reminderEnabled &&
        task.dueAt &&
        !task.reminderDispatchedAt
      ) {
        const triggerMs =
          new Date(task.dueAt).getTime() - (task.reminderMinutesBefore || 0) * 60 * 1000;
        if (!Number.isNaN(triggerMs) && nowMs >= triggerMs) {
          task.reminderDispatchedAt = new Date().toISOString();
          modified = true;

          const firstNote = task.notes[0]?.content;
          const bodyText = firstNote
            ? `${firstNote} (Due ${new Date(task.dueAt).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})})`
            : `Task reminder due at ${new Date(task.dueAt).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}`;

          await dispatchSamsungAndPush(ws, {
            title: `Reminder: ${task.title}`,
            body: bodyText,
            taskId: task.id,
            priority: task.priority,
          });
        }
      }
    }
  }

  if (modified) {
    saveWorkspaces(workspaceStore);
  }
}, 15000);

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({limit: '2mb'}));

  app.get('/api/health', (_req, res) => {
    res.json({ok: true, now: new Date().toISOString()});
  });

  app.get('/api/push/public-key', (_req, res) => {
    res.json({publicKey: vapidKeys.publicKey});
  });

  app.get('/api/workspace/:roomId', (req, res) => {
    const ws = getOrCreateWorkspace(req.params.roomId);
    res.json({
      roomId: ws.roomId,
      tasks: ws.tasks,
      settings: ws.settings,
      subscriptions: ws.subscriptions.map((s) => ({
        endpoint: s.endpoint,
        deviceLabel: s.deviceLabel,
        createdAt: s.createdAt,
      })),
      updatedAt: ws.updatedAt,
      vapidPublicKey: vapidKeys.publicKey,
    });
  });

  app.put('/api/workspace/:roomId', (req, res) => {
    const ws = getOrCreateWorkspace(req.params.roomId);
    const {tasks, settings} = req.body as {
      tasks?: ServerTaskItem[];
      settings?: ServerSettings;
    };

    if (Array.isArray(tasks)) {
      ws.tasks = tasks;
    }
    if (settings && typeof settings === 'object') {
      ws.settings = {
        ...ws.settings,
        ...settings,
      };
    }
    ws.updatedAt = new Date().toISOString();
    saveWorkspaces(workspaceStore);

    res.json({
      ok: true,
      roomId: ws.roomId,
      updatedAt: ws.updatedAt,
    });
  });

  app.post('/api/push/subscribe', (req, res) => {
    const {roomId, subscription, deviceLabel} = req.body as {
      roomId: string;
      subscription: {endpoint: string; keys: {p256dh: string; auth: string}};
      deviceLabel?: string;
    };
    if (!roomId || !subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
      res.status(400).json({error: 'Invalid push subscription payload'});
      return;
    }

    const ws = getOrCreateWorkspace(roomId);
    const existingIdx = ws.subscriptions.findIndex((s) => s.endpoint === subscription.endpoint);
    const record: StoredSubscription = {
      endpoint: subscription.endpoint,
      keys: subscription.keys,
      deviceLabel: deviceLabel || 'Mobile / Desktop Browser',
      createdAt: new Date().toISOString(),
    };
    if (existingIdx >= 0) {
      ws.subscriptions[existingIdx] = record;
    } else {
      ws.subscriptions.push(record);
    }
    saveWorkspaces(workspaceStore);
    res.json({ok: true, count: ws.subscriptions.length});
  });

  app.post('/api/push/unsubscribe', (req, res) => {
    const {roomId, endpoint} = req.body as {roomId: string; endpoint: string};
    if (!roomId || !endpoint) {
      res.status(400).json({error: 'Missing roomId or endpoint'});
      return;
    }
    const ws = getOrCreateWorkspace(roomId);
    ws.subscriptions = ws.subscriptions.filter((s) => s.endpoint !== endpoint);
    saveWorkspaces(workspaceStore);
    res.json({ok: true, count: ws.subscriptions.length});
  });

  app.post('/api/notify/samsung', async (req, res) => {
    const {
      roomId,
      taskId,
      title,
      body,
      priority,
      ntfyTopic,
      webhookUrl,
    } = req.body as {
      roomId: string;
      taskId?: string;
      title: string;
      body: string;
      priority?: 'low' | 'medium' | 'high';
      ntfyTopic?: string;
      webhookUrl?: string;
    };

    if (!roomId || !title) {
      res.status(400).json({error: 'roomId and title are required'});
      return;
    }

    const ws = getOrCreateWorkspace(roomId);
    const results = await dispatchSamsungAndPush(ws, {
      title,
      body: body || 'Task reminder from Daymark Desktop',
      taskId,
      priority,
      overrideNtfyTopic: ntfyTopic,
      overrideWebhookUrl: webhookUrl,
    });

    res.json({ok: true, results});
  });

  app.get('/api/download/windows-launcher', (req, res) => {
    const mode = req.query.mode === 'widget' ? 'widget' : 'desktop';
    const room = sanitizeRoomId(String(req.query.room || 'default'));
    const hostProto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
    const hostHeader = req.headers['x-forwarded-host'] || req.get('host');
    const baseUrl = process.env.APP_URL && !process.env.APP_URL.includes('MY_APP_URL')
      ? process.env.APP_URL.replace(/\/$/, '')
      : `${hostProto}://${hostHeader}`;

    const targetUrl =
      mode === 'widget'
        ? `${baseUrl}/?view=widget&room=${encodeURIComponent(room)}`
        : `${baseUrl}/?room=${encodeURIComponent(room)}`;

    const scriptLines =
      mode === 'widget'
        ? [
            '@echo off',
            'title Daymark Desktop Widget Launcher',
            `set "TARGET_URL=${targetUrl}"`,
            'where msedge >nul 2>&1',
            'if %errorlevel%==0 (',
            '  start "" msedge --app="%TARGET_URL%" --window-size=390,620 --window-position=1020,90',
            '  exit /b',
            ')',
            'if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" (',
            '  start "" "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%TARGET_URL%" --window-size=390,620 --window-position=1020,90',
            '  exit /b',
            ')',
            'if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" (',
            '  start "" "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" --app="%TARGET_URL%" --window-size=390,620 --window-position=1020,90',
            '  exit /b',
            ')',
            'start "" "%TARGET_URL%"',
          ]
        : [
            '@echo off',
            'title Daymark Windows 10 Desktop Launcher',
            `set "TARGET_URL=${targetUrl}"`,
            'if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" (',
            '  start "" "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%TARGET_URL%"',
            '  exit /b',
            ')',
            'if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" (',
            '  start "" "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" --app="%TARGET_URL%"',
            '  exit /b',
            ')',
            'start "" "%TARGET_URL%"',
          ];

    const filename =
      mode === 'widget' ? 'Daymark-Desktop-Widget.bat' : 'Daymark-Windows10-App.bat';
    res.setHeader('Content-Type', 'application/x-bat; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(scriptLines.join('\r\n'));
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : {server: httpServer},
        ws: {server: httpServer},
        watch: hmrDisabled ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Daymark server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Daymark server:', err);
  process.exit(1);
});
