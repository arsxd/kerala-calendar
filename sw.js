// Always prefer live schedules. Only use cached public files when offline.
const cacheName = "kerala-calendar-v1";
const base = new URL(self.registration.scope);
const local = (path) => new URL(path, base).href;
const pathForCache = (url) => {
  const path = url.pathname.slice(base.pathname.length);
  if (!path || path === "index.html") return base.href;
  if (
    /^(assets\/[\w.-]+|\d{4}\/(?:[\w.-]+)?|icon.svg|style.css|manifest.webmanifest|data\/years.json)$/.test(
      path,
    )
  )
    return url.href;
};
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      const page = await fetch(base.href);
      if (!page.ok) throw Error("Calendar offline setup failed");
      const html = await page.clone().text();
      const assets = Array.from(
        html.matchAll(
          /(?:href|src)="((?:assets\/|style\.css|icon\.svg)[^"]*)"/g,
        ),
        (m) => m[1],
      );
      const meta = await fetch(local("data/years.json"));
      const years = Object.keys(await meta.clone().json());
      await cache.addAll(
        [
          ...new Set([
            ...assets,
            "manifest.webmanifest",
            "assets/app-192.png",
            "assets/app-512.png",
            "assets/touch-180.png",
            "assets/maskable-512.png",
            ...["apple", "google", "office", "outlook"].map(
              (app) => "assets/" + app + ".svg",
            ),
            "2027/bank.json",
            "2027/bank.ics",
            ...years.flatMap((y) =>
              ["calendar.json", "complete.ics", "holidays.ics"].map(
                (file) => y + "/" + file,
              ),
            ),
          ]),
        ].map(local),
      );
      await cache.put(base.href, page);
      await cache.put(local("data/years.json"), meta);
    })(),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    url.origin !== base.origin ||
    !url.pathname.startsWith(base.pathname)
  )
    return;
  const key = pathForCache(url);
  if (!key) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      try {
        const live = await fetch(event.request);
        if (live.ok && live.status === 200)
          await cache.put(key, live.clone()).catch(() => {});
        return live;
      } catch (error) {
        const saved = await cache.match(key);
        if (saved) return saved;
        throw error;
      }
    })(),
  );
});
