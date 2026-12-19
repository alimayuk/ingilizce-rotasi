import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
await writeFile('dist/fr-forms.json',await readFile('src/data/fr-forms.json'))
const files = ['/', '/index.html', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png', '/icerik-kaynaklari.txt',
  ...(await readdir('dist/assets')).map(file => '/assets/' + file)]
const hash = createHash('sha256')
for (const file of files.slice(1)) hash.update(await readFile('dist' + file))
const cache = 'ingilizce-rotasi-' + hash.digest('hex').slice(0, 16)
await writeFile('dist/sw.js', `
const cacheName = ${JSON.stringify(cache)};
const files = ${JSON.stringify(files)};
self.addEventListener('install', event => event.waitUntil(
  caches.open(cacheName).then(cache => cache.addAll(files)).then(() => self.skipWaiting())
));
self.addEventListener('activate', event => event.waitUntil(Promise.all([
  caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('ingilizce-rotasi-') && key !== cacheName).map(key => caches.delete(key)))),
  self.clients.claim()
])));
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(async () => {
      const cached = await caches.match('/index.html', {cacheName});
      return cached || Response.error();
    }));
    return;
  }
  if (files.includes(url.pathname)) {
    event.respondWith(caches.open(cacheName).then(async cache => (await cache.match(url.pathname)) || fetch(event.request)));
  }
});
`);
