// Keeps the app shell (page, icons) available so it opens like an installed app.
// Chart data always comes live from the network.
const CACHE = "charts-v74";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-180.png", "icons/favicon-16.png", "icons/favicon-32.png", "icons/favicon-48.png", "extras.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return; // TradingView: always live
  // "no-cache" = always ask the server whether the file changed (cheap 304 if not),
  // so a new version shows on the next open instead of after the browser cache expires.
  e.respondWith(
    fetch(e.request, { cache: "no-cache" }).then(r => {
      if (r.ok && e.request.method === "GET"){ const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } // never keep an error page
      return r;
    }).catch(async () => await caches.match(e.request, { ignoreSearch: true }) || (e.request.mode === "navigate" ? caches.match("index.html") : Response.error()))
  );
});

// Notifications from the user's Cloudflare Worker (alerts, macro data) – work with the app closed
self.addEventListener("push", e => {
  let m; try { m = e.data.json(); } catch { m = { title: "Charts", body: e.data ? e.data.text() : "" }; }
  e.waitUntil((async () => {
    if (m.en && m.body) { // headlines the server could not translate; at most 3 s, then show them in English
      const cs = t => fetch("https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=cs&dt=t&q=" + encodeURIComponent(t)).then(r => r.json()).then(j => j[0].map(x => x[0]).join(""));
      await Promise.race([Promise.all(m.en.map(async t => { try { m.body = m.body.replace(t, await cs(t)); } catch {} })), new Promise(r => setTimeout(r, 3000))]);
    }
    await self.registration.showNotification(m.title, { body: m.body, icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: m.tag, renotify: !!m.tag, data: { sym: m.sym || "", go: m.go || "" } });
    (await self.clients.matchAll({ type: "window" })).filter(c => c.visibilityState === "visible").forEach(c => c.postMessage({ push: m }));
  })());
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const { sym, go } = e.notification.data || {};
  e.waitUntil((async () => {
    const c = (await self.clients.matchAll({ type: "window" }))[0];
    if (c) { await c.focus(); if (sym || go) c.postMessage({ go: sym || go }); }
    else await self.clients.openWindow("./" + (sym || go ? "?sym=" + encodeURIComponent(sym || go) : ""));
  })());
});
