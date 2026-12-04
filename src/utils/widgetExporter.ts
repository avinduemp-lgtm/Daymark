import type {TaskItem} from '../types';

export function buildStandaloneWidgetHtml(
  initialTasks: TaskItem[],
  ntfyTopic: string
): string {
  const safeTasksJson = JSON.stringify(initialTasks).replace(/</g, '\\u003c');
  const safeTopic = JSON.stringify(ntfyTopic || '');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Daymark Desktop Widget</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f8fafc;
      color: #0f172a;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    header {
      background: #2563eb;
      color: #fff;
      padding: 14px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    header h1 { font-size: 16px; font-weight: 700; }
    header p { font-size: 11px; opacity: 0.85; margin-top: 2px; font-variant-numeric: tabular-nums; }
    .tabs { display: flex; gap: 6px; }
    .tab-btn {
      background: rgba(255,255,255,0.18);
      border: 0;
      color: #fff;
      padding: 5px 10px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .tab-btn.active { background: #fff; color: #1d4ed8; }
    .composer {
      padding: 12px;
      background: #fff;
      border-bottom: 1px solid #e2e8f0;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .row { display: flex; gap: 6px; }
    input, select {
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 7px 10px;
      font-size: 13px;
      outline: none;
      background: #f8fafc;
      color: #0f172a;
    }
    input:focus { border-color: #2563eb; background: #fff; }
    .grow { flex: 1; min-width: 0; }
    .btn-primary {
      background: #2563eb;
      color: #fff;
      border: 0;
      border-radius: 8px;
      padding: 7px 12px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn-primary:hover { background: #1d4ed8; }
    .list { flex: 1; overflow-y: auto; padding: 8px 12px; display: flex; flex-direction: column; gap: 8px; }
    .card {
      background: #fff;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 10px 12px;
      display: flex;
      align-items: flex-start;
      gap: 10px;
    }
    .check {
      width: 20px; height: 20px;
      border-radius: 999px;
      border: 2px solid #2563eb;
      background: #fff;
      cursor: pointer;
      flex-shrink: 0;
      margin-top: 2px;
    }
    .check:hover { background: #eff6ff; }
    .title { font-size: 13.5px; font-weight: 600; color: #0f172a; }
    .meta { font-size: 11px; color: #64748b; margin-top: 2px; }
    .note { font-size: 12px; color: #475569; margin-top: 4px; background: #f8fafc; padding: 4px 8px; border-radius: 6px; }
    .actions { display: flex; gap: 4px; margin-left: auto; }
    .icon-btn {
      border: 0; background: #f1f5f9; color: #334155;
      border-radius: 6px; padding: 4px 8px; font-size: 11px; font-weight: 600; cursor: pointer;
    }
    .icon-btn:hover { background: #dbeafe; color: #1d4ed8; }
    .footer {
      padding: 10px 12px;
      background: #fff;
      border-top: 1px solid #e2e8f0;
      font-size: 11px;
      color: #64748b;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .empty { text-align: center; padding: 36px 16px; color: #64748b; font-size: 13px; }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>Daymark Widget</h1>
      <p id="counts">0 active · 0 archived</p>
    </div>
    <div class="tabs">
      <button class="tab-btn active" id="tab-active" onclick="setView('active')">Tasks</button>
      <button class="tab-btn" id="tab-archive" onclick="setView('archive')">Archive</button>
    </div>
  </header>

  <form class="composer" onsubmit="addTask(event)">
    <div class="row">
      <input class="grow" id="t-title" placeholder="New task..." required />
      <button class="btn-primary" type="submit">Add</button>
    </div>
    <div class="row">
      <input class="grow" id="t-note" placeholder="Note under task (optional)..." />
      <input type="datetime-local" id="t-due" style="width: 165px; font-size: 11px;" />
    </div>
  </form>

  <div class="list" id="task-list"></div>

  <div class="footer">
    <span style="white-space:nowrap;">Samsung ntfy:</span>
    <input class="grow" id="ntfy-input" placeholder="daymark-topic" style="padding:4px 8px; font-size:11px;" onchange="saveTopic()" />
    <button class="icon-btn" type="button" onclick="enableAlerts()">Alerts</button>
  </div>

  <script>
    const STORAGE_KEY = 'daymark_standalone_widget_tasks';
    const TOPIC_KEY = 'daymark_standalone_widget_topic';
    let view = 'active';
    let tasks = [];
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      tasks = saved ? JSON.parse(saved) : ${safeTasksJson};
    } catch { tasks = ${safeTasksJson}; }

    let ntfyTopic = localStorage.getItem(TOPIC_KEY) || ${safeTopic};
    document.getElementById('ntfy-input').value = ntfyTopic;

    function save() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      render();
    }
    function saveTopic() {
      ntfyTopic = document.getElementById('ntfy-input').value.trim();
      localStorage.setItem(TOPIC_KEY, ntfyTopic);
    }
    function setView(v) {
      view = v;
      document.getElementById('tab-active').className = 'tab-btn' + (v === 'active' ? ' active' : '');
      document.getElementById('tab-archive').className = 'tab-btn' + (v === 'archive' ? ' active' : '');
      render();
    }
    function addTask(e) {
      e.preventDefault();
      const titleEl = document.getElementById('t-title');
      const noteEl = document.getElementById('t-note');
      const dueEl = document.getElementById('t-due');
      const title = titleEl.value.trim();
      if (!title) return;
      const now = new Date().toISOString();
      tasks.unshift({
        id: 'w-' + Date.now(),
        title,
        category: 'work',
        priority: 'medium',
        status: 'active',
        dueAt: dueEl.value ? new Date(dueEl.value).toISOString() : null,
        reminderEnabled: Boolean(dueEl.value),
        reminderDispatchedAt: null,
        notes: noteEl.value.trim() ? [{ id: 'n-' + Date.now(), content: noteEl.value.trim(), createdAt: now }] : [],
        createdAt: now,
        completedAt: null
      });
      titleEl.value = '';
      noteEl.value = '';
      save();
    }
    function completeTask(id) {
      tasks = tasks.map(t => t.id === id ? { ...t, status: 'archived', completedAt: new Date().toISOString() } : t);
      save();
    }
    function restoreTask(id) {
      tasks = tasks.map(t => t.id === id ? { ...t, status: 'active', completedAt: null } : t);
      save();
    }
    async function sendSamsung(id) {
      const task = tasks.find(t => t.id === id);
      if (!task) return;
      saveTopic();
      const inputEl = document.getElementById('ntfy-input');
      if (!ntfyTopic) {
        inputEl.placeholder = 'Enter ntfy topic first!';
        inputEl.focus();
        return;
      }
      const body = (task.notes && task.notes[0] ? task.notes[0].content : 'Reminder from Daymark Windows Widget');
      await fetch('https://ntfy.sh/' + encodeURIComponent(ntfyTopic), {
        method: 'POST',
        headers: { 'Title': 'Reminder: ' + task.title, 'Priority': '4', 'Tags': 'bell' },
        body
      });
    }
    function enableAlerts() {
      if ('Notification' in window) Notification.requestPermission();
    }
    function render() {
      const active = tasks.filter(t => t.status === 'active');
      const archived = tasks.filter(t => t.status === 'archived');
      document.getElementById('counts').textContent = active.length + ' active · ' + archived.length + ' archived';
      const listEl = document.getElementById('task-list');
      const items = view === 'active' ? active : archived;
      if (items.length === 0) {
        listEl.innerHTML = '<div class="empty">' + (view === 'active' ? 'No active tasks.' : 'Archive folder is empty.') + '</div>';
        return;
      }
      listEl.innerHTML = items.map(t => {
        const noteHtml = (t.notes || []).map(n => '<div class="note">' + escapeHtml(n.content) + '</div>').join('');
        const dateText = view === 'archive' && t.completedAt
          ? 'Completed: ' + new Date(t.completedAt).toLocaleString()
          : (t.dueAt ? 'Due: ' + new Date(t.dueAt).toLocaleString() : 'No due date');
        const btn = view === 'active'
          ? '<button class="check" title="Complete & Archive" onclick="completeTask(\\'' + t.id + '\\')"></button>'
          : '';
        const actionBtn = view === 'active'
          ? '<button class="icon-btn" onclick="sendSamsung(\\'' + t.id + '\\')">Samsung</button>'
          : '<button class="icon-btn" onclick="restoreTask(\\'' + t.id + '\\')">Restore</button>';
        return '<div class="card">' + btn +
          '<div class="grow"><div class="title">' + escapeHtml(t.title) + '</div>' +
          '<div class="meta">' + dateText + '</div>' + noteHtml + '</div>' +
          '<div class="actions">' + actionBtn + '</div></div>';
      }).join('');
    }
    function escapeHtml(s) {
      return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    }
    setInterval(() => {
      const now = Date.now();
      let changed = false;
      tasks = tasks.map(t => {
        if (t.status === 'active' && t.reminderEnabled && t.dueAt && !t.reminderDispatchedAt) {
          if (now >= new Date(t.dueAt).getTime()) {
            changed = true;
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('Reminder: ' + t.title, { body: (t.notes && t.notes[0] ? t.notes[0].content : 'Task is due now') });
            }
            if (ntfyTopic) {
              fetch('https://ntfy.sh/' + encodeURIComponent(ntfyTopic), {
                method: 'POST',
                headers: { 'Title': 'Reminder: ' + t.title, 'Priority': '4' },
                body: (t.notes && t.notes[0] ? t.notes[0].content : 'Task is due now')
              }).catch(() => {});
            }
            return { ...t, reminderDispatchedAt: new Date().toISOString() };
          }
        }
        return t;
      });
      if (changed) save();
    }, 10000);
    render();
  </script>
</body>
</html>`;
}

export function buildWindowsBatForLocalOrWeb(mode: 'local-widget' | 'web-widget' | 'web-desktop', targetUrl: string): string {
  if (mode === 'local-widget') {
    return [
      '@echo off',
      'title Daymark Local Desktop Widget',
      'set "WIDGET_HTML=%~dp0Daymark-Widget.html"',
      'if not exist "%WIDGET_HTML%" (',
      '  echo Please keep Daymark-Widget.html in the same folder as this launcher.',
      '  pause',
      '  exit /b',
      ')',
      'if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" (',
      '  start "" "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" --app="file:///%WIDGET_HTML:\\=/%" --window-size=400,640 --window-position=1000,80',
      '  exit /b',
      ')',
      'if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" (',
      '  start "" "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" --app="file:///%WIDGET_HTML:\\=/%" --window-size=400,640 --window-position=1000,80',
      '  exit /b',
      ')',
      'start "" "%WIDGET_HTML%"',
    ].join('\r\n') + '\r\n';
  }

  const sizeArgs = mode === 'web-widget' ? ' --window-size=400,640 --window-position=1000,80' : '';
  return [
    '@echo off',
    'title Daymark Windows 10 Launcher',
    `set "TARGET_URL=${targetUrl}"`,
    'if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" (',
    `  start "" "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%TARGET_URL%"${sizeArgs}`,
    '  exit /b',
    ')',
    'if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" (',
    `  start "" "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" --app="%TARGET_URL%"${sizeArgs}`,
    '  exit /b',
    ')',
    'start "" "%TARGET_URL%"',
  ].join('\r\n') + '\r\n';
}
