import { self } from '$app/service-worker';
import { version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { resolve } from '$app/paths';
import { canCacheRequest } from '../lib/cache-policy.js';

const cacheName = `jesse-kit-${version}`;
const precached = [...assets, ...immutable].map(
  ({ path }) => resolve('/') + path.replace(/^\/+/, '')
);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) => cache.addAll(precached))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                key !== cacheName &&
                (key.startsWith('jesse-kit-') ||
                  /^(?:cache|offline)\d/.test(key))
            )
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (
    !canCacheRequest(
      url,
      self.location.origin,
      request.method,
      request.headers.has('range')
    ) ||
    request.cache === 'only-if-cached'
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      if (precached.includes(url.pathname)) {
        const hit = await cache.match(request);
        if (hit) return hit;
      }
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch (cause) {
        const hit = await cache.match(request);
        if (hit) return hit;
        throw cause;
      }
    })()
  );
});
