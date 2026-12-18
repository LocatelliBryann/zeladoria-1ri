// Service worker mínimo: torna o app instalável e mostra um aviso quando o tablet está sem internet.
// Nada é guardado em cache, para que pedidos e pesagens sempre usem dados atuais.
const OFFLINE = `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sem conexão</title><body style="font-family:system-ui,sans-serif;background:#EEF2F7;color:#15284A;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:24px">
<div><h1 style="font-size:28px">Sem conexão com a internet</h1><p style="font-size:18px">Confira o Wi-Fi do tablet e toque em tentar de novo.</p>
<button onclick="location.reload()" style="font-size:18px;padding:14px 24px;border:0;border-radius:12px;background:#15284A;color:#fff">Tentar de novo</button></div></body></html>`;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(
    fetch(event.request).catch(() => new Response(OFFLINE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })),
  );
});
