import React, {useEffect, useState} from 'react';
import QRCode from 'qrcode';
import {
  Bell,
  CheckCircle2,
  Copy,
  RefreshCw,
  Send,
  Smartphone,
  Volume2,
  Webhook,
} from 'lucide-react';
import type {MobileSyncSettings, PushSubscriptionRecord} from '../types';
import {showNativeNotification, subscribeBrowserPush} from '../utils/pushClient';
import {dispatchSamsungNotification} from '../utils/samsungNotify';
import {playReminderChime} from '../utils/sound';

interface SamsungSyncViewProps {
  roomId: string;
  settings: MobileSyncSettings;
  subscriptions: PushSubscriptionRecord[];
  vapidPublicKey: string;
  onChangeRoom: (nextRoom: string) => void;
  onUpdateSettings: (patch: Partial<MobileSyncSettings>) => void;
}

export const SamsungSyncView: React.FC<SamsungSyncViewProps> = ({
  roomId,
  settings,
  subscriptions,
  vapidPublicKey,
  onChangeRoom,
  onUpdateSettings,
}) => {
  const [ntfyTopicInput, setNtfyTopicInput] = useState(settings.ntfyTopic);
  const [webhookInput, setWebhookInput] = useState(settings.webhookUrl);
  const [roomInput, setRoomInput] = useState(roomId);
  const [phoneQrDataUrl, setPhoneQrDataUrl] = useState('');
  const [ntfyQrDataUrl, setNtfyQrDataUrl] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [pushStatus, setPushStatus] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ok: boolean; text: string} | null>(null);
  const [desktopTestMsg, setDesktopTestMsg] = useState<string | null>(null);
  const [testingSamsung, setTestingSamsung] = useState(false);

  useEffect(() => {
    setNtfyTopicInput(settings.ntfyTopic);
    setWebhookInput(settings.webhookUrl);
  }, [settings.ntfyTopic, settings.webhookUrl]);

  useEffect(() => {
    setRoomInput(roomId);
  }, [roomId]);

  const mobileSyncUrl = `${window.location.origin}/?room=${encodeURIComponent(roomId)}`;
  const ntfySubscribeUrl = ntfyTopicInput.trim()
    ? `https://ntfy.sh/${encodeURIComponent(ntfyTopicInput.trim())}`
    : '';

  useEffect(() => {
    QRCode.toDataURL(mobileSyncUrl, {width: 180, margin: 1})
      .then(setPhoneQrDataUrl)
      .catch(() => {});
  }, [mobileSyncUrl]);

  useEffect(() => {
    if (!ntfySubscribeUrl) {
      setNtfyQrDataUrl('');
      return;
    }
    QRCode.toDataURL(ntfySubscribeUrl, {width: 180, margin: 1})
      .then(setNtfyQrDataUrl)
      .catch(() => {});
  }, [ntfySubscribeUrl]);

  const copyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    });
  };

  const handleEnableDevicePush = async () => {
    const isAndroid = /android/i.test(navigator.userAgent);
    const label = isAndroid ? 'Samsung Android Device' : 'Windows 10 Desktop Browser';
    const result = await subscribeBrowserPush(roomId, vapidPublicKey, label);
    setPushStatus(result.message);
  };

  const handleTestDesktopNotification = async () => {
    if (!('Notification' in window)) {
      setDesktopTestMsg('This browser does not support desktop notifications.');
      return;
    }
    const perm =
      Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission();
    if (perm !== 'granted') {
      setDesktopTestMsg('Please allow notifications in your browser address bar first.');
      return;
    }
    await showNativeNotification(
      'Daymark Desktop Alert',
      'Windows 10 notification alerts are active and working.',
      'test-desktop'
    );
    playReminderChime();
    setDesktopTestMsg('Desktop popup notification and chime triggered.');
  };

  const handleSaveMobileSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      ntfyTopic: ntfyTopicInput.trim(),
      webhookUrl: webhookInput.trim(),
    });
    setTestResult({ok: true, text: 'Samsung notification settings saved.'});
  };

  const handleSendTestAlert = async () => {
    setTestingSamsung(true);
    setTestResult(null);
    onUpdateSettings({
      ntfyTopic: ntfyTopicInput.trim(),
      webhookUrl: webhookInput.trim(),
    });
    try {
      const res = await dispatchSamsungNotification({
        roomId,
        title: 'Daymark Test Reminder',
        body: 'Your Windows 10 desktop and Samsung Android phone are connected.',
        priority: 'high',
        ntfyTopic: ntfyTopicInput.trim(),
        webhookUrl: webhookInput.trim(),
      });
      setTestResult({ok: res.ok, text: res.summary});
    } finally {
      setTestingSamsung(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Samsung Android &amp; Desktop Notification Alerts
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Connect your Samsung Galaxy phone so task reminders ring and pop up directly on your phone.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Method 1: Instant Samsung Android Push via ntfy */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Method 1: Instant Samsung Push via ntfy (Recommended)
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Install the free <span className="font-semibold text-slate-800 dark:text-slate-200">ntfy</span> app on your Samsung phone from Google Play Store, tap <span className="font-semibold">+</span>, and subscribe to your private topic below.
              </p>
            </div>
            {ntfyQrDataUrl && (
              <img
                src={ntfyQrDataUrl}
                alt="QR code for ntfy channel"
                referrerPolicy="no-referrer"
                className="h-24 w-24 shrink-0 rounded-lg border border-slate-200 bg-white p-1"
              />
            )}
          </div>

          <form onSubmit={handleSaveMobileSettings} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="ntfy-topic-input"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Your Private ntfy Channel Topic
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  id="ntfy-topic-input"
                  type="text"
                  value={ntfyTopicInput}
                  onChange={(e) => setNtfyTopicInput(e.target.value)}
                  placeholder="e.g. daymark-samsung-8841"
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => copyText('ntfy', ntfyTopicInput)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>{copiedKey === 'ntfy' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="webhook-input"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                <Webhook className="h-3.5 w-3.5 text-slate-400" />
                <span>Optional Webhook URL (Samsung Routines / MacroDroid / Tasker)</span>
              </label>
              <input
                id="webhook-input"
                type="url"
                value={webhookInput}
                onChange={(e) => setWebhookInput(e.target.value)}
                placeholder="https://..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 outline-none focus:border-blue-600 focus:bg-white dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={settings.autoNotifySamsung}
                onChange={(e) =>
                  onUpdateSettings({autoNotifySamsung: e.target.checked})
                }
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span>Automatically send scheduled task reminders to Samsung phone</span>
            </label>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 whitespace-nowrap"
              >
                Save Channel Settings
              </button>
              <button
                type="button"
                onClick={() => void handleSendTestAlert()}
                disabled={testingSamsung}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{testingSamsung ? 'Sending...' : 'Send Test Alert to Samsung'}</span>
              </button>
            </div>

            {testResult && (
              <p
                className={`rounded-lg border px-3 py-2 text-xs ${
                  testResult.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                    : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
                }`}
              >
                {testResult.text}
              </p>
            )}
          </form>
        </div>

        {/* Method 2: Samsung Browser / PWA Sync + Desktop Alerts */}
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Method 2: Sync Workspace on Samsung Phone
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Scan this QR code with your Samsung Galaxy camera to open the exact same synced task list, install it to your Home Screen, and enable native browser Web Push.
                </p>
              </div>
              {phoneQrDataUrl && (
                <img
                  src={phoneQrDataUrl}
                  alt="QR code to open Daymark on Samsung Android"
                  referrerPolicy="no-referrer"
                  className="h-24 w-24 shrink-0 rounded-lg border border-slate-200 bg-white p-1"
                />
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <div className="flex flex-1 items-center gap-2 min-w-[200px]">
                <input
                  type="text"
                  value={roomInput}
                  onChange={(e) => setRoomInput(e.target.value)}
                  aria-label="Sync workspace code"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => onChangeRoom(roomInput)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Switch Room</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => copyText('url', mobileSyncUrl)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{copiedKey === 'url' ? 'Link Copied' : 'Copy Phone Link'}</span>
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div className="text-xs text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                  {subscriptions.length}
                </span>{' '}
                registered push {subscriptions.length === 1 ? 'device' : 'devices'}
              </div>
              <button
                type="button"
                onClick={() => void handleEnableDevicePush()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Enable Push Alerts on This Device</span>
              </button>
            </div>
            {pushStatus && (
              <p className="mt-2.5 flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{pushStatus}</span>
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Windows 10 Desktop Alert Preferences
            </h3>
            <div className="mt-3 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                  <Bell className="h-4 w-4 text-blue-600" />
                  <span>Show Windows Notification Center popups</span>
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void handleTestDesktopNotification()}
                    className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400 whitespace-nowrap"
                  >
                    Test popup
                  </button>
                  <input
                    type="checkbox"
                    checked={settings.desktopAlertsEnabled}
                    onChange={(e) =>
                      onUpdateSettings({desktopAlertsEnabled: e.target.checked})
                    }
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                  <Volume2 className="h-4 w-4 text-amber-500" />
                  <span>Play chime sound on due reminder</span>
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => playReminderChime()}
                    className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400 whitespace-nowrap"
                  >
                    Test chime
                  </button>
                  <input
                    type="checkbox"
                    checked={settings.soundEnabled}
                    onChange={(e) =>
                      onUpdateSettings({soundEnabled: e.target.checked})
                    }
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                  />
                </div>
              </div>

              {desktopTestMsg && (
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {desktopTestMsg}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
