/* =====================================================================
   S.D — SERVICE WORKER DOS AVISOS NO CELULAR (firebase-messaging-sw.js) · v0.9.7
   Fica na RAIZ do site (precisa valer para todas as páginas). Só faz 2 coisas:
     1. Recebe o aviso (push) enviado pelo servidor de avisos e mostra na tela.
     2. Ao tocar no aviso, abre a página certa da S.D (nunca um endereço de fora).
   Não carrega nada de fora e não guarda nada. Dados do aviso: { titulo, texto, link, tag }.
   ===================================================================== */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (evento) => evento.waitUntil(self.clients.claim()));

// Só abre páginas DESTE site (proteção contra link trocado)
function linkSeguro(link) {
  try {
    const url = new URL(link || "", self.registration.scope);
    return url.origin === self.location.origin && url.href.startsWith(self.registration.scope) ? url.href : self.registration.scope;
  } catch (_) { return self.registration.scope; }
}

self.addEventListener("push", (evento) => {
  let carga = {};
  try { carga = evento.data ? evento.data.json() : {}; } catch (_) { carga = {}; }
  const d = carga.data || carga.notification || carga || {};
  const titulo = String(d.titulo || d.title || "S.D Serviços Digitais").slice(0, 80);
  const texto = String(d.texto || d.body || "Você tem um aviso novo na S.D.").slice(0, 200);
  evento.waitUntil(self.registration.showNotification(titulo, {
    body: texto,
    icon: new URL("fotos/marca/icone-app-192.png", self.registration.scope).href,
    badge: new URL("fotos/marca/favicon.png", self.registration.scope).href,
    tag: String(d.tag || "sd-aviso").slice(0, 60),
    renotify: true,
    lang: "pt-BR",
    data: { link: linkSeguro(d.link) }
  }));
});

self.addEventListener("notificationclick", (evento) => {
  evento.notification.close();
  const link = (evento.notification.data && evento.notification.data.link) || self.registration.scope;
  evento.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((janelas) => {
    for (const j of janelas) if (j.url === link && "focus" in j) return j.focus();
    return self.clients.openWindow(link);
  }));
});
