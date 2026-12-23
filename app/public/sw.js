// Service worker mínimo da Fase 1.
// Não implementa cache nem funcionamento offline: apenas habilita a
// instalação do PWA. Suporte offline completo fica para fase futura.

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', (event) => {
  event.respondWith(fetch(event.request))
})
