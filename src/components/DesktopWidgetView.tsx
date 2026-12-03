import React from 'react';
import {Download, ExternalLink, Laptop, LayoutGrid} from 'lucide-react';
import type {TaskCategory, TaskItem} from '../types';
import {PWAInstallButton} from './PWAInstallButton';
import {WidgetPanel} from './WidgetPanel';

interface DesktopWidgetViewProps {
  tasks: TaskItem[];
  archivedCount: number;
  roomId: string;
  onComplete: (taskId: string) => void;
  onQuickAdd: (title: string, note: string, category: TaskCategory) => void;
  onSendSamsung: (task: TaskItem) => Promise<void>;
}

export const DesktopWidgetView: React.FC<DesktopWidgetViewProps> = ({
  tasks,
  archivedCount,
  roomId,
  onComplete,
  onQuickAdd,
  onSendSamsung,
}) => {
  const widgetUrl = `/?view=widget&room=${encodeURIComponent(roomId)}`;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Windows 10 Desktop App &amp; Widget
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Install Daymark natively on Windows 10 and launch a compact floating desktop widget beside your workspace.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="space-y-5 lg:col-span-7">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                <Laptop className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  01. Install as Windows 10 Desktop Software
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Installs cleanly via Microsoft Edge or Chrome as a standalone Windows 10 application with Start Menu shortcut, Taskbar pinning, offline caching, and Windows Action Center alerts.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <PWAInstallButton />
                  <a
                    href={`/api/download/windows-launcher?mode=desktop&room=${encodeURIComponent(roomId)}`}
                    download="Daymark-Windows10-App.bat"
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download Windows 10 Launcher (.bat)</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <LayoutGrid className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  02. Floating Windows 10 Desktop Widget
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Download the Windows 10 Widget Launcher to pin a compact 390×620 frameless widget window on the corner of your Windows 10 desktop—ideal for quick task entry, notes, and one-click archiving.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <a
                    href={`/api/download/windows-launcher?mode=widget&room=${encodeURIComponent(roomId)}`}
                    download="Daymark-Desktop-Widget.bat"
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download Desktop Widget (.bat)</span>
                  </a>
                  <a
                    href={widgetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>Open Standalone Widget Tab</span>
                  </a>
                </div>
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  Tip: Place <span className="font-mono">Daymark-Desktop-Widget.bat</span> in your Windows Startup folder (<span className="font-mono">shell:startup</span>) so the widget appears automatically when Windows 10 boots.
                </p>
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
              onSendSamsung={onSendSamsung}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
