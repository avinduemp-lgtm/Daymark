// Custom Push Notification & Notification Click handler imported by Workbox SW
self.addEventListener('push', (event) => {
  let payload = {
    title: 'Daymark Task Reminder',
    body: 'You have an upcoming task reminder.',
    taskId: '',
    url: '/',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  const options = {
    body: payload.body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    vibrate: [180, 80, 180],
    tag: payload.taskId ? `daymark-task-${payload.taskId}` : 'daymark-reminder',
    renotify: true,
    requireInteraction: true,
    data: {
      url: payload.url || '/',
      taskId: payload.taskId || '',
    },
  };

  event.waitUntil(self.registration.showNotification(payload.title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
