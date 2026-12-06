// Guarda la app en el teléfono para que abra rápido y sin internet.
// Cuando cambies algún archivo, sube el número de versión.
const VERSION = "menu-mell-v12";
const ARCHIVOS = [
  "./",
  "index.html",
  "css/styles.css",
  "js/platos.js",
  "js/letrero.js",
  "js/voz.js",
  "js/galeria.js",
  "js/app.js",
  "manifest.webmanifest",
  "fonts/poppins-latin-400-normal.woff2",
  "fonts/poppins-latin-500-normal.woff2",
  "fonts/poppins-latin-600-normal.woff2",
  "fonts/poppins-latin-700-normal.woff2",
  "img/logo.png",
  "img/plantillas/normal.jpg",
  "img/plantillas/navidad.jpg",
  "img/plantillas/patrias.jpg",
  "img/titulos/normal-entrada.png",
  "img/titulos/normal-segundo.png",
  "img/titulos/navidad-entrada.png",
  "img/titulos/navidad-segundo.png",
  "img/titulos/patrias-entrada.png",
  "img/titulos/patrias-segundo.png",
  "icons/icon-192.png",
  "icons/icon-512.png"
];

self.addEventListener("install", (e) => {
  // "reload": siempre descarga la versión nueva, no una copia vieja del navegador
  e.waitUntil(caches.open(VERSION).then((c) =>
    c.addAll(ARCHIVOS.map((u) => new Request(u, { cache: "reload" })))));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((claves) =>
      Promise.all(claves.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// La app se abre desde lo guardado en el celular (funciona aunque la página
// no responda). Solo se reemplaza cuando sube la VERSION de arriba.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((guardado) => {
      if (guardado) return guardado;
      return fetch(e.request).then((resp) => {
        // Solo se guardan respuestas correctas (no páginas de error)
        if (resp.ok && new URL(e.request.url).origin === location.origin) {
          const copia = resp.clone();
          caches.open(VERSION).then((c) => c.put(e.request, copia));
        }
        return resp;
      });
    })
  );
});
