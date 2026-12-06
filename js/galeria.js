// Galería: guarda en el celular cada letrero hecho (uno por día).
// Usa IndexedDB porque las imágenes no entran en localStorage.

const BASE_DATOS = "menu-mell";
const ALMACEN = "letreros";

function abrirBaseDatos() {
  return new Promise((resolver, rechazar) => {
    const pedido = indexedDB.open(BASE_DATOS, 1);
    pedido.onupgradeneeded = () => {
      pedido.result.createObjectStore(ALMACEN, { keyPath: "fecha" });
    };
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => rechazar(pedido.error);
  });
}

async function usarAlmacen(modo, accion) {
  const db = await abrirBaseDatos();
  return new Promise((resolver, rechazar) => {
    const tx = db.transaction(ALMACEN, modo);
    const pedido = accion(tx.objectStore(ALMACEN));
    tx.oncomplete = () => resolver(pedido && pedido.result);
    tx.onerror = () => rechazar(tx.error);
  });
}

// registro = { fecha: "2026-12-05", plantilla, entradas, segundos, imagen: Blob }
function guardarEnGaleria(registro) {
  return usarAlmacen("readwrite", (almacen) => almacen.put(registro));
}

function leerGaleria() {
  return usarAlmacen("readonly", (almacen) => almacen.getAll());
}

function borrarDeGaleria(fecha) {
  return usarAlmacen("readwrite", (almacen) => almacen.delete(fecha));
}
