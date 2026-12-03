function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function subscribeBrowserPush(
  roomId: string,
  vapidPublicKey: string,
  deviceLabel: string
): Promise<{ok: boolean; message: string}> {
  if (!('Notification' in window)) {
    return {ok: false, message: 'Notifications are not supported in this browser.'};
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return {ok: false, message: 'Notification permission was denied.'};
  }

  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return {
      ok: true,
      message: 'Desktop alerts enabled (PushManager unavailable in this context).',
    };
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription && vapidPublicKey) {
      const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey);
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey as unknown as BufferSource,
      });
    }

    if (subscription) {
      const resp = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          roomId,
          subscription: subscription.toJSON(),
          deviceLabel,
        }),
      });
      if (!resp.ok) {
        return {ok: false, message: 'Failed to register push device with server.'};
      }
      return {ok: true, message: `Push alerts registered for ${deviceLabel}.`};
    }

    return {ok: true, message: 'Local desktop notification permission granted.'};
  } catch (err) {
    return {
      ok: true,
      message:
        err instanceof Error
          ? `Desktop notifications enabled (${err.message})`
          : 'Desktop notifications enabled.',
    };
  }
}

export async function showNativeNotification(title: string, body: string, taskId?: string): Promise<void> {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: taskId ? `daymark-${taskId}` : 'daymark-alert',
          requireInteraction: true,
        });
        return;
      }
    }
    new Notification(title, {body, icon: '/pwa-192x192.png'});
  } catch {
    // Fallback ignored if notification blocked
  }
}
