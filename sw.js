// Guarda la app en el teléfono para que abra rápido y sin internet.
// Cuando cambies algún archivo, sube el número de versión.
const VERSION = "menu-mell-v8";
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
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((claves) =>
      Promise.all(claves.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

// Primero intenta internet (para recibir cambios); si no hay, usa lo guardado
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request)
      .then((resp) => {
        const copia = resp.clone();
        caches.open(VERSION).then((c) => c.put(e.request, copia));
        return resp;
      })
      .catch(() => caches.match(e.request))
  );
});
