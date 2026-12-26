// O sw.js da casita vale para o site todo e guarda a última página aberta como cópia do app para uso sem internet.
// Este arquivo vale só para /ciclovias/ e não guarda nada: assim o mapa nunca toma o lugar dessa cópia.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
