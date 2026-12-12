/* AntarKang - service worker notifikasi. Push datang tanpa isi; isinya diambil dari API lalu ditampilkan. */
const API = new URL(self.location.href).searchParams.get('api');
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  e.waitUntil((async () => {
    let pesan = [];
    try {
      const s = await self.registration.pushManager.getSubscription();
      if (s && API) {
        const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ aksi: 'notifAmbil', endpoint: s.endpoint }) });
        const j = await r.json();
        if (j.ok && Array.isArray(j.data)) pesan = j.data;
      }
    } catch (x) { /* tampilkan pesan umum */ }
    if (!pesan.length) pesan = ['Ada pembaruan di AntarKang. Buka aplikasi untuk melihat.'];
    for (const t of pesan.slice(-4)) {
      await self.registration.showNotification('AntarKang', { body: t, tag: 'ak-' + t.slice(0, 40), renotify: true, vibrate: [200, 100, 200] });
    }
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => (l.length ? l[0].focus() : self.clients.openWindow('./'))));
});
