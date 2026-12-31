/* AntarKang - service worker notifikasi. Push datang tanpa isi; isinya diambil dari API lalu ditampilkan. */
/* v180: tawaran dan panggilan Admin tetap tampil sampai diketuk, getar lebih panjang. */
/* v210: panggilan telepon AntarKang membangunkan halaman yang terbuka. */
/* v218: mengetuk notifikasi tawaran antar langsung membuka Kurir > Tugas. */
/* v225: notifikasi tawaran yang diketuk dicatat sebagai "dibuka" untuk Admin. (Notifikasi yang sampai sudah tercatat saat isinya diambil.) */
const API = new URL(self.location.href).searchParams.get('api');
const PENTING = /tawaran|memanggil|\u{1F4E3}/iu;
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
    /* v210: panggilan telepon AntarKang: beri tahu halaman yang sedang terbuka supaya langsung berdering */
    if (pesan.some((t) => /memanggil Anda lewat AntarKang/.test(t))) {
      try { for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) c.postMessage({ ak: 'telp' }); } catch (x) { /* abaikan */ }
    }
    for (const t of pesan.slice(-4)) {
      const p = PENTING.test(t);
      await self.registration.showNotification(p ? 'AntarKang · Segera jawab' : 'AntarKang', {
        body: t,
        tag: 'ak-' + t.slice(0, 40),
        renotify: true,
        requireInteraction: p,
        data: { tab: /Tawaran antar|Tawaran Antar\.Jek/i.test(t) ? 'Kurir' : '', oid: (/Tawaran antar (\S+) dari/.exec(t) || [])[1] || '' },
        vibrate: p ? [500, 200, 500, 200, 500, 200, 900] : [200, 100, 200],
      });
    }
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const tab = (e.notification.data && e.notification.data.tab) || '';
  const oid = (e.notification.data && e.notification.data.oid) || '';
  const lapor = oid && API
    ? self.registration.pushManager.getSubscription().then((s) => s && fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ aksi: 'tawaranBuka', endpoint: s.endpoint, oid }) })).catch(() => {})
    : null;
  if (lapor) e.waitUntil(lapor);
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => {
    if (!l.length) return self.clients.openWindow(tab ? './#kurir' : './');
    if (tab) try { l[0].postMessage({ ak: 'tab', tab }); } catch (x) { /* abaikan */ }
    return l[0].focus();
  }));
});
