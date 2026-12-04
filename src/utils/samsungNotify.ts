export interface SamsungNotifyInput {
  roomId: string;
  taskId?: string;
  title: string;
  body: string;
  priority?: 'low' | 'medium' | 'high';
  ntfyTopic: string;
  webhookUrl?: string;
}

export interface SamsungNotifyResult {
  ok: boolean;
  summary: string;
  ntfySent: boolean;
  webPushCount: number;
  webhookSent: boolean;
}

export async function dispatchSamsungNotification(
  input: SamsungNotifyInput
): Promise<SamsungNotifyResult> {
  const topic = input.ntfyTopic.trim();
  const webhook = (input.webhookUrl || '').trim();
  const ntfyPriority =
    input.priority === 'high' ? '5' : input.priority === 'low' ? '2' : '4';

  let ntfySent = false;
  let ntfyDetail = '';
  let webPushCount = 0;
  let webhookSent = false;

  // 1. Send directly from browser to ntfy.sh (works offline-standalone & avoids shared server 429 limits)
  if (topic) {
    try {
      const resp = await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
        method: 'POST',
        headers: {
          Title: input.title,
          Priority: ntfyPriority,
          Tags: 'bell,alarm_clock',
        },
        body: input.body || 'Task reminder from Daymark',
      });
      if (resp.ok) {
        ntfySent = true;
        ntfyDetail = `ntfy.sh/${topic}`;
      } else {
        ntfyDetail = `ntfy HTTP ${resp.status}`;
      }
    } catch {
      ntfyDetail = 'ntfy direct fetch failed';
    }
  }

  // 2. Also ask backend server to dispatch Web Push & Webhook (skip ntfy on server if already sent by client)
  try {
    const serverResp = await fetch('/api/notify/samsung', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        roomId: input.roomId,
        taskId: input.taskId,
        title: input.title,
        body: input.body,
        priority: input.priority || 'medium',
        ntfyTopic: ntfySent ? '' : topic,
        webhookUrl: webhook,
      }),
    });
    if (serverResp.ok) {
      const data = await serverResp.json();
      if (data?.results?.ntfy?.sent) {
        ntfySent = true;
        ntfyDetail = data.results.ntfy.detail;
      }
      if (data?.results?.webPush?.sent > 0) {
        webPushCount = data.results.webPush.sent;
      }
      if (data?.results?.webhook?.sent) {
        webhookSent = true;
      }
    }
  } catch {
    // Backend unreachable; if webhook configured, try direct browser POST as fallback
    if (webhook && !webhookSent) {
      try {
        const wResp = await fetch(webhook, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            source: 'Daymark',
            title: input.title,
            message: input.body,
            taskId: input.taskId || null,
            priority: input.priority || 'medium',
            sentAt: new Date().toISOString(),
          }),
        });
        if (wResp.ok) webhookSent = true;
      } catch {
        // Ignore CORS-blocked webhook fallback
      }
    }
  }

  const parts: string[] = [];
  if (ntfySent) parts.push(`Delivered to Samsung via ${ntfyDetail}`);
  if (webPushCount > 0) parts.push(`Web Push sent to ${webPushCount} device(s)`);
  if (webhookSent) parts.push('Webhook delivered');

  if (parts.length > 0) {
    return {
      ok: true,
      summary: parts.join(' · '),
      ntfySent,
      webPushCount,
      webhookSent,
    };
  }

  if (!topic && !webhook) {
    return {
      ok: false,
      summary: 'Enter your ntfy channel topic or enable Push Alerts on your Samsung phone first.',
      ntfySent: false,
      webPushCount: 0,
      webhookSent: false,
    };
  }

  return {
    ok: false,
    summary: ntfyDetail
      ? `Could not deliver (${ntfyDetail}). Check your internet connection and ntfy topic.`
      : 'Could not deliver notification. Check your ntfy topic or device push registration.',
    ntfySent: false,
    webPushCount: 0,
    webhookSent: false,
  };
}
