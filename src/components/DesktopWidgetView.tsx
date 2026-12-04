import React, {useState} from 'react';
import {Check, Copy, Download, ExternalLink, Laptop, LayoutGrid} from 'lucide-react';
import type {TaskCategory, TaskItem} from '../types';
import {
  buildStandaloneWidgetHtml,
  buildWindowsBatForLocalOrWeb,
} from '../utils/widgetExporter';
import {PWAInstallButton} from './PWAInstallButton';
import {WidgetPanel} from './WidgetPanel';

interface DesktopWidgetViewProps {
  tasks: TaskItem[];
  archivedCount: number;
  roomId: string;
  ntfyTopic: string;
  floatingWidgetOpen: boolean;
  onToggleFloatingWidget: () => void;
  onComplete: (taskId: string) => void;
  onQuickAdd: (title: string, note: string, category: TaskCategory) => void;
  onSendSamsung: (task: TaskItem) => Promise<void>;
}

function triggerClientFileDownload(filename: string, content: string, mime = 'application/octet-stream'): void {
  const blob = new Blob([content], {type: mime});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export const DesktopWidgetView: React.FC<DesktopWidgetViewProps> = ({
  tasks,
  archivedCount,
  roomId,
  ntfyTopic,
  floatingWidgetOpen,
  onToggleFloatingWidget,
  onComplete,
  onQuickAdd,
  onSendSamsung,
}) => {
  const [copiedMode, setCopiedMode] = useState<'desktop' | 'widget' | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const desktopUrl = `${origin}/?room=${encodeURIComponent(roomId)}`;
  const widgetPath = `/?view=widget&room=${encodeURIComponent(roomId)}`;

  const handleDownloadStandaloneWidgetHtml = () => {
    const html = buildStandaloneWidgetHtml(tasks, ntfyTopic);
    triggerClientFileDownload('Daymark-Widget.html', html, 'text/html;charset=utf-8');
  };

  const handleDownloadLocalWidgetBat = () => {
    const bat = buildWindowsBatForLocalOrWeb('local-widget', '');
    triggerClientFileDownload('Daymark-Desktop-Widget.bat', bat);
  };

  const handleDownloadDesktopBat = () => {
    const bat = buildWindowsBatForLocalOrWeb('web-desktop', desktopUrl);
    triggerClientFileDownload('Daymark-Windows10-App.bat', bat);
  };

  const handleCopyScript = async (mode: 'desktop' | 'widget') => {
    const script =
      mode === 'widget'
        ? buildWindowsBatForLocalOrWeb('local-widget', '')
        : buildWindowsBatForLocalOrWeb('web-desktop', desktopUrl);
    try {
      await navigator.clipboard.writeText(script);
      setCopiedMode(mode);
      setTimeout(() => setCopiedMode(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Windows 10 Desktop App &amp; Widget
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Use the floating widget right here, install Daymark on Windows 10, or download the offline-ready Windows 10 Desktop Widget file.
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleFloatingWidget}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
            floatingWidgetOpen
              ? 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-700'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          <LayoutGrid className="h-4 w-4" />
          <span>{floatingWidgetOpen ? 'Hide Floating Widget' : 'Pop Out Floating Widget'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="space-y-5 lg:col-span-7">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <LayoutGrid className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  01. Standalone Windows 10 Desktop Widget (Works Locally &amp; Offline)
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Download both files below into the same folder on your Windows 10 PC, then double-click <span className="font-mono text-xs">Daymark-Desktop-Widget.bat</span> (or open <span className="font-mono text-xs">Daymark-Widget.html</span> directly in Edge/Chrome). It tracks tasks, notes, archive dates, desktop popups, and sends Samsung ntfy reminders locally without needing login.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadStandaloneWidgetHtml}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
                  >
                    <Download className="h-4 w-4" />
                    <span>1. Download Widget App (.html)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadLocalWidgetBat}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                  >
                    <Download className="h-4 w-4" />
                    <span>2. Download Window Launcher (.bat)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyScript('widget')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    {copiedMode === 'widget' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy .bat</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  Tip: Put a shortcut to <span className="font-mono">Daymark-Desktop-Widget.bat</span> inside <span className="font-mono">shell:startup</span> to launch your widget automatically when Windows 10 starts.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                <Laptop className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  02. Install Full Daymark Desktop App (PWA)
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Install Daymark via Microsoft Edge or Chrome to pin it to your Windows 10 Taskbar and Start Menu, or open the widget view directly in a dedicated browser tab.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <PWAInstallButton />
                  <a
                    href={widgetPath}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>Open Widget in New Tab</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleDownloadDesktopBat}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Web App .bat</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyScript('desktop')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    {copiedMode === 'desktop' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy .bat</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center lg:col-span-5">
          <div className="w-full max-w-[390px]">
            <p className="mb-2.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Live Interactive Widget Preview
            </p>
            <WidgetPanel
              tasks={tasks}
              archivedCount={archivedCount}
              roomId={roomId}
              onComplete={onComplete}
              onQuickAdd={onQuickAdd}
              onSendSamsung={async (t) => {
                await onSendSamsung(t);
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
