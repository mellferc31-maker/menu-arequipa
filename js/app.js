// Lógica de la app: armar el menú, ver el letrero y enviarlo.

const $ = (id) => document.getElementById(id);

const hoy = new Date();
const claveHoy = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;

// ---------- Guardado en el teléfono ----------
function leer(clave, porDefecto) {
  try {
    const valor = localStorage.getItem(clave);
    return valor ? JSON.parse(valor) : porDefecto;
  } catch (e) {
    return porDefecto;
  }
}
function guardar(clave, valor) {
  try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) { /* sin espacio */ }
}

// El menú se guarda por día: al día siguiente empieza vacío
let menu = leer("menu", null);
if (!menu || menu.fecha !== claveHoy) {
  menu = { fecha: claveHoy, plantilla: plantillaDelMes(hoy), entradas: [], segundos: [] };
}
let historial = leer("historial", { entrada: {}, segundo: {} });
// Limpia del historial frases muy largas (varios platos juntos dictados de corrido)
["entrada", "segundo"].forEach((tipo) => {
  Object.keys(historial[tipo] || {}).forEach((plato) => {
    if (plato.split(/\s+/).length > 9) delete historial[tipo][plato];
  });
});

function guardarMenu() { guardar("menu", menu); }

// ---------- Avisos ----------
let temporizadorAviso;
function avisar(texto) {
  const aviso = $("aviso");
  aviso.textContent = texto;
  aviso.classList.remove("oculto");
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => aviso.classList.add("oculto"), 3500);
}

// ---------- Pantalla del menú ----------
function pintarFecha() {
  const texto = hoy.toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long" });
  $("fecha-hoy").textContent = texto.charAt(0).toUpperCase() + texto.slice(1);
}

function pintarPlantillas() {
  const cont = $("plantillas");
  cont.innerHTML = "";
  Object.entries(PLANTILLAS).forEach(([clave, p]) => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "plantilla" + (menu.plantilla === clave ? " plantilla--activa" : "");
    boton.innerHTML = `<img src="${p.fondo}" alt=""><span>${p.nombre}</span>`;
    boton.addEventListener("click", () => {
      menu.plantilla = clave;
      guardarMenu();
      pintarPlantillas();
    });
    cont.appendChild(boton);
  });
}

function pintarLista(idLista, platos, tipo) {
  const cont = $(idLista);
  cont.innerHTML = "";
  platos.forEach((plato, i) => {
    const fila = document.createElement("div");
    fila.className = "plato";

    const nombre = document.createElement("button");
    nombre.type = "button";
    nombre.className = "plato__nombre";
    nombre.textContent = plato;
    nombre.addEventListener("click", () => {
      abrirEditor("Corregir plato", plato, (nuevo) => {
        platos[i] = nuevo;
        guardarMenu();
        pintarTodo();
      });
    });

    const quitar = document.createElement("button");
    quitar.type = "button";
    quitar.className = "plato__quitar";
    quitar.setAttribute("aria-label", "Quitar " + plato);
    quitar.innerHTML = '<svg class="icono"><use href="#i-cerrar"/></svg>';
    quitar.addEventListener("click", () => {
      platos.splice(i, 1);
      guardarMenu();
      pintarTodo();
    });

    fila.append(nombre, quitar);
    cont.appendChild(fila);
  });
}

function agregarEntradas(platos) {
  menu.entradas.push(...platos);
  guardarMenu();
  pintarTodo();
}
function agregarSegundos(platos) {
  menu.segundos.push(...platos);
  guardarMenu();
  pintarTodo();
}

function pintarTodo() {
  pintarLista("lista-entrada", menu.entradas, "entrada");
  pintarLista("lista-segundos", menu.segundos, "segundo");
  $("voz-entrada-texto").textContent = menu.entradas.length ? "Otra entrada" : "Decir la entrada";
  $("ver-letrero").disabled = !menu.entradas.length && !menu.segundos.length;
}

// ---------- Dictado por voz ----------
// Platos conocidos: los del catálogo + los que ya usó alguna vez
function catalogo(tipo) {
  const base = tipo === "entrada"
    ? [...PLATOS_BASE.entradas, ...PLATOS_BASE.segundos]
    : [...PLATOS_BASE.segundos, ...PLATOS_BASE.entradas];
  return [...Object.keys(historial.entrada), ...Object.keys(historial.segundo), ...base];
}

async function dictar(titulo, tipo, agregar) {
  if (!vozDisponible) {
    avisar("Este teléfono no permite dictar aquí. Usa el botón del teclado (el teclado también tiene micrófono).");
    return;
  }
  $("escuchando-titulo").textContent = titulo;
  $("escuchando-texto").textContent = "Habla ahora";
  $("escuchando").classList.remove("oculto");
  try {
    const texto = await escucharUnaFrase((parcial) => {
      $("escuchando-texto").textContent = parcial || "Habla ahora";
    });
    const platos = limpiarDictado(texto, catalogo(tipo));
    if (platos.length) {
      agregar(platos);
    } else {
      avisar("No te escuché bien. Toca el micrófono e intenta otra vez.");
    }
  } catch (e) {
    if (e.message === "not-allowed" || e.message === "service-not-allowed") {
      avisar("Falta dar permiso al micrófono. Toca Permitir cuando lo pida.");
    } else if (e.message === "network") {
      avisar("Para dictar se necesita internet.");
    } else {
      avisar("No se pudo usar el micrófono. Prueba con el botón del teclado.");
    }
  } finally {
    $("escuchando").classList.add("oculto");
  }
}

// ---------- Editor (escribir o corregir) ----------
let alGuardarEditor = null;
function abrirEditor(titulo, valor, alGuardar) {
  $("editor-titulo").textContent = titulo;
  $("editor-campo").value = valor;
  alGuardarEditor = alGuardar;
  $("editor").classList.remove("oculto");
  setTimeout(() => $("editor-campo").focus(), 50);
}
function cerrarEditor() {
  $("editor").classList.add("oculto");
  alGuardarEditor = null;
}

// ---------- Letrero ----------
let archivoLetrero = null;
let urlLetrero = null;

function sumarAlHistorial() {
  menu.entradas.forEach((p) => { historial.entrada[p] = (historial.entrada[p] || 0) + 1; });
  menu.segundos.forEach((p) => { historial.segundo[p] = (historial.segundo[p] || 0) + 1; });
  guardar("historial", historial);
}

// ---------- Pantallas y pestañas ----------
let pantallaAnterior = "menu";

function mostrarPantalla(cual) {
  ["menu", "galeria", "letrero"].forEach((p) =>
    $("pantalla-" + p).classList.toggle("oculto", p !== cual));
  $("cabecera-principal").classList.toggle("oculto", cual === "letrero");
  $("pestana-menu").classList.toggle("pestana--activa", cual === "menu");
  $("pestana-galeria").classList.toggle("pestana--activa", cual === "galeria");
  $("titulo-principal").textContent = cual === "galeria" ? "Galería" : "Menú de hoy";
  if (cual !== "letrero") pantallaAnterior = cual;
  window.scrollTo(0, 0);
}

// Muestra un letrero (recién hecho o de la galería) listo para enviar
function abrirLetrero(registro, desdeGaleria) {
  registroAbierto = registro;
  archivoLetrero = new File([registro.imagen], `menu-${registro.fecha}.jpg`, { type: "image/jpeg" });
  if (urlLetrero) URL.revokeObjectURL(urlLetrero);
  urlLetrero = URL.createObjectURL(registro.imagen);
  $("imagen-letrero").src = urlLetrero;
  $("descargar").href = urlLetrero;
  $("descargar").download = archivoLetrero.name;
  $("titulo-letrero").textContent = desdeGaleria ? fechaBonita(registro.fecha) : "Así queda";
  $("acciones-galeria").classList.toggle("oculto", !desdeGaleria);
  mostrarPantalla("letrero");
}

function fechaBonita(clave) {
  const [a, m, d] = clave.split("-").map(Number);
  const texto = new Date(a, m - 1, d).toLocaleDateString("es-PE", {
    weekday: "short", day: "numeric", month: "short"
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// ---------- Hacer el letrero de hoy ----------
let registroAbierto = null;

async function verLetrero() {
  const boton = $("ver-letrero");
  boton.disabled = true;
  $("ver-letrero-texto").textContent = "Preparando…";
  try {
    const canvas = document.createElement("canvas");
    await dibujarLetrero(canvas, menu.plantilla, menu.entradas, menu.segundos);
    const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.9));
    const registro = {
      fecha: claveHoy,
      plantilla: menu.plantilla,
      entradas: [...menu.entradas],
      segundos: [...menu.segundos],
      imagen: blob
    };
    await guardarSinRepetir(registro);
    abrirLetrero(registro, false);
  } catch (e) {
    avisar("No se pudo armar el letrero. Intenta otra vez.");
  } finally {
    $("ver-letrero-texto").textContent = "Ver letrero";
    pintarTodo();
  }
}

// Huella del menú: misma plantilla y mismos platos (sin importar el orden)
function huella(r) {
  const lista = (platos) => platos.map((p) => normalizar(p)).sort().join("|");
  return `${r.plantilla}#${lista(r.entradas)}#${lista(r.segundos)}`;
}

// Guarda en la galería solo si ese menú no está guardado ya.
// Si hoy ya había un letrero distinto, se reemplaza por el nuevo.
async function guardarSinRepetir(registro) {
  try {
    const guardados = await leerGaleria();
    const repetido = guardados.find((g) => g.fecha !== registro.fecha && huella(g) === huella(registro));
    if (repetido) {
      await borrarDeGaleria(registro.fecha); // por si hoy había otro letrero
      return;
    }
    await guardarEnGaleria(registro);
  } catch (e) {
    // Si la galería falla, igual se puede enviar el letrero
  }
}

// Botón "Compartir": abre la ventana de compartir (estado, un contacto, un grupo)
async function compartir() {
  if (!archivoLetrero) return;
  const datos = { files: [archivoLetrero] };
  if (navigator.canShare && navigator.canShare(datos)) {
    try {
      await navigator.share(datos);
      sumarAlHistorial();
    } catch (e) {
      // Si cerró la ventana de compartir no pasa nada
    }
  } else {
    $("descargar").click();
    avisar("Imagen guardada en el celular.");
  }
}

// Botón "Enviar a Clientes": guarda el letrero y abre WhatsApp.
// (WhatsApp no deja que otras apps envíen directo a una lista de difusión.)
function abrirWhatsApp() {
  const esAndroid = /android/i.test(navigator.userAgent);
  if (esAndroid) {
    window.location.href = "intent:#Intent;action=android.intent.action.MAIN;" +
      "category=android.intent.category.LAUNCHER;package=com.whatsapp;" +
      "S.browser_fallback_url=" + encodeURIComponent("https://wa.me/") + ";end";
  } else {
    window.location.href = "https://wa.me/";
  }
}

function enviarAClientes() {
  if (!archivoLetrero) return;
  $("descargar").click();
  sumarAlHistorial();
  if (leer("ayudaClientesVista", false)) {
    avisar("Letrero guardado. Abriendo WhatsApp…");
    setTimeout(abrirWhatsApp, 700);
  } else {
    $("ayuda-no-mostrar").checked = false;
    $("ayuda-clientes").classList.remove("oculto");
  }
}

// ---------- Galería ----------
const SECCIONES = [
  { clave: "normal", titulo: "Días normales" },
  { clave: "navidad", titulo: "Navidad" },
  { clave: "patrias", titulo: "Fiestas Patrias" }
];
let urlsGaleria = [];

let seccionAbierta = null; // null = se ven las 3 secciones; "normal" / "navidad" / "patrias" = una abierta

function icono(nombre) {
  return `<svg class="icono"><use href="#i-${nombre}"/></svg>`;
}

async function pintarGaleria() {
  const cont = $("galeria");
  urlsGaleria.forEach((u) => URL.revokeObjectURL(u));
  urlsGaleria = [];
  let registros = [];
  try {
    registros = await leerGaleria();
  } catch (e) {
    cont.innerHTML = '<p class="galeria__vacia">No se pudo abrir la galería.</p>';
    return;
  }
  registros.sort((a, b) => b.fecha.localeCompare(a.fecha));
  cont.innerHTML = "";

  const urlDe = (registro) => {
    const url = URL.createObjectURL(registro.imagen);
    urlsGaleria.push(url);
    return url;
  };

  // Vista 1: solo las tres secciones, con cuántos letreros tiene cada una
  if (!seccionAbierta) {
    SECCIONES.forEach((seccion) => {
      const delGrupo = registros.filter((r) => r.plantilla === seccion.clave);
      const fila = document.createElement("button");
      fila.type = "button";
      fila.className = "seccion";
      const portada = delGrupo.length
        ? `<img class="seccion__portada" src="${urlDe(delGrupo[0])}" alt="">`
        : `<span class="seccion__portada seccion__portada--vacia">${icono("galeria")}</span>`;
      const cantidad = delGrupo.length === 1 ? "1 letrero" : `${delGrupo.length} letreros`;
      fila.innerHTML = `${portada}
        <span class="seccion__texto">
          <span class="seccion__titulo">${seccion.titulo}</span>
          <span class="seccion__cantidad">${cantidad}</span>
        </span>
        <span class="seccion__flecha">${icono("flecha")}</span>`;
      fila.disabled = !delGrupo.length;
      fila.addEventListener("click", () => {
        seccionAbierta = seccion.clave;
        diaElegido = null;
        pintarGaleria();
        window.scrollTo(0, 0);
      });
      cont.appendChild(fila);
    });
    if (!registros.length) {
      cont.insertAdjacentHTML("beforeend",
        '<p class="galeria__vacia">Aquí se guardan los letreros que hagas.</p>');
    }
    return;
  }

  // Vista 2: letreros de la sección, agrupados por día de la semana
  const seccion = SECCIONES.find((x) => x.clave === seccionAbierta);
  const delGrupo = registros.filter((r) => r.plantilla === seccionAbierta);
  const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
  const diaDe = (r) => { const [a, m, d] = r.fecha.split("-").map(Number); return (new Date(a, m - 1, d).getDay() + 6) % 7; };

  const barra = document.createElement("div");
  barra.className = "galeria__barra";
  barra.innerHTML = `<button class="boton-secundario boton-secundario--chico" type="button">${icono("atras")}Secciones</button>
    <h2 class="galeria__titulo">${seccion.titulo}</h2>`;
  barra.querySelector("button").addEventListener("click", () => { seccionAbierta = null; pintarGaleria(); });
  cont.appendChild(barra);

  // Si se borraron todos los letreros de esta sección, vuelve a las secciones
  if (!delGrupo.length) {
    seccionAbierta = null;
    pintarGaleria();
    return;
  }
  // Al abrir, se marca el día de hoy
  const hoyDia = (new Date().getDay() + 6) % 7;
  if (diaElegido === null) diaElegido = hoyDia;
  const chips = document.createElement("div");
  chips.className = "dias";
  DIAS.forEach((nombre, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "dia" + (i === diaElegido ? " dia--activo" : "") + (i === hoyDia ? " dia--hoy" : "");
    b.innerHTML = `<span class="dia__nombre">${nombre.slice(0, 3)}</span>${i === hoyDia ? '<span class="dia__hoy">Hoy</span>' : ""}`;
    b.addEventListener("click", () => { diaElegido = i; pintarGaleria(); });
    chips.appendChild(b);
  });
  cont.appendChild(chips);
  const delDia = delGrupo.filter((r) => diaDe(r) === diaElegido);
  cont.insertAdjacentHTML("beforeend", `<div class="dia__cabeza"><p class="dia__titulo">${DIAS[diaElegido]}</p><p class="dia__ayuda">Toca un menú para enviarlo</p></div>`);
  const grilla = document.createElement("div");
  grilla.className = "galeria__grilla galeria__grilla--dos";
  delDia.forEach((registro) => {
    const item = document.createElement("button");
    item.type = "button"; item.className = "galeria__item";
    item.innerHTML = `<img src="${urlDe(registro)}" alt=""><span>${fechaBonita(registro.fecha)}</span>`;
    item.addEventListener("click", () => abrirLetrero(registro, true));
    grilla.appendChild(item);
  });
  cont.appendChild(grilla);
  if (!delDia.length) {
    cont.insertAdjacentHTML("beforeend",
      `<p class="galeria__vacia">Todavía no hay menús guardados para los ${DIAS[diaElegido].toLowerCase().replace(/o$/, "os")}.</p>`);
  }
}

let diaElegido = null;

function usarDeNuevo() {
  if (!registroAbierto) return;
  menu.entradas = [...registroAbierto.entradas];
  menu.segundos = [...registroAbierto.segundos];
  guardarMenu();
  pintarTodo();
  mostrarPantalla("menu");
  avisar("Listo. Cambia lo que quieras y toca Ver letrero.");
}

async function borrarLetrero() {
  if (!registroAbierto) return;
  const boton = $("borrar-letrero");
  // Pide un segundo toque para confirmar (sin ventanas del navegador)
  if (!boton.dataset.confirmar) {
    boton.dataset.confirmar = "1";
    $("borrar-texto").textContent = "¿Borrar?";
    setTimeout(() => {
      delete boton.dataset.confirmar;
      $("borrar-texto").textContent = "Borrar";
    }, 3000);
    return;
  }
  delete boton.dataset.confirmar;
  $("borrar-texto").textContent = "Borrar";
  await borrarDeGaleria(registroAbierto.fecha).catch(() => {});
  await pintarGaleria();
  mostrarPantalla("galeria");
}

// ---------- Eventos ----------
$("voz-entrada").addEventListener("click", () => dictar("Di la entrada", "entrada", agregarEntradas));
$("voz-segundo").addEventListener("click", () => dictar("Di los segundos", "segundo", agregarSegundos));
$("teclado-entrada").addEventListener("click", () =>
  abrirEditor("Escribe la entrada", "", (t) => agregarEntradas([t])));
$("teclado-segundo").addEventListener("click", () =>
  abrirEditor("Escribe un segundo", "", (t) => agregarSegundos([t])));
$("cancelar-voz").addEventListener("click", cancelarEscucha);
$("editor-cancelar").addEventListener("click", cerrarEditor);
$("editor-form").addEventListener("submit", (e) => {
  e.preventDefault();
  // Autocorrector: tildes y platos del catálogo mal escritos
  const texto = corregirPlato($("editor-campo").value, catalogo("segundo"));
  if (texto && alGuardarEditor) alGuardarEditor(texto);
  cerrarEditor();
});
$("ver-letrero").addEventListener("click", verLetrero);
$("volver").addEventListener("click", () => {
  if (pantallaAnterior === "galeria") pintarGaleria();
  mostrarPantalla(pantallaAnterior);
});
$("compartir").addEventListener("click", compartir);
$("enviar-clientes").addEventListener("click", enviarAClientes);
$("abrir-whatsapp").addEventListener("click", () => {
  if ($("ayuda-no-mostrar").checked) guardar("ayudaClientesVista", true);
  $("ayuda-clientes").classList.add("oculto");
  abrirWhatsApp();
});
$("ayuda-cerrar").addEventListener("click", () => {
  if ($("ayuda-no-mostrar").checked) guardar("ayudaClientesVista", true);
  $("ayuda-clientes").classList.add("oculto");
});
$("pestana-menu").addEventListener("click", () => mostrarPantalla("menu"));
$("pestana-galeria").addEventListener("click", () => {
  seccionAbierta = null;
  pintarGaleria();
  mostrarPantalla("galeria");
});
$("usar-de-nuevo").addEventListener("click", usarDeNuevo);
$("borrar-letrero").addEventListener("click", borrarLetrero);

// ---------- Inicio ----------
pintarFecha();
pintarPlantillas();
pintarTodo();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
