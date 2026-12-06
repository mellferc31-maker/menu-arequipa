// Catálogo de platos que prepara el restaurante.
// La app lo usa para:
//  - separar varios platos dichos de corrido ("lomo saltado seco de pollo ...")
//  - corregir palabras mal entendidas ("champagínita" -> "CHANFAINITA")
// Escríbelos tal como deben salir en el letrero. Para agregar uno, solo añade una línea.

const PLATOS_BASE = {
  entradas: [
    "CALDO DE POLLO",
    "CALDO DE GALLINA",
    "AGUADITO",
    "SOPA A LA MINUTA",
    "SOPA DE VERDURAS",
    "SOPA DE POLLO",
    "SOPA DE MORON",
    "CREMA DE VERDURAS",
    "CREMA DE ZAPALLO",
    "CHAIRO",
    "CHUPE DE CAMARONES",
    "PAPA A LA HUANCAÍNA",
    "OCOPA",
    "SOLTERITO",
    "ENSALADA",
    "CEVICHE"
  ],
  segundos: [
    // Platos del restaurante (lista de mamá)
    "ARROZ CON POLLO CON PAPA A LA HUANCAÍNA",
    "TALLARINES CON POLLO CON PAPA A LA HUANCAÍNA",
    "PATITA CON MANÍ",
    "ASADO DE POLLO CON PALLARES",
    "ASADO DE RES CON PALLARES",
    "CAU CAU DE POLLO CON HUEVO FRITO",
    "POLLO AL VINO CON ALVERJAS",
    "TERNERA AL VINO CON ALVERJAS",
    "POLLO AL HORNO CON PURÉ",
    "SECO DE POLLO CON FREJOL",
    "SECO DE RES CON FREJOL",
    "POLLO DORADO CON PAPAS FRITAS",
    "LOCRO DE ZAPALLO CON CHULETA",
    "LOCRO DE ZAPALLO CON HUEVO FRITO",
    "LOCRO DE ZAPALLO CON CHULETA O HUEVO FRITO",
    "AJÍ DE GALLINA",
    "ESTOFADO DE POLLO CON GARBANZO",
    "ESTOFADO DE RES CON GARBANZO",
    "ESTOFADO DE POLLO CON LENTEJAS",
    "ESTOFADO DE RES CON LENTEJAS",
    "ARROZ A LA JARDINERA CON POLLO DORADO",
    "PICANTE DE CARNE CON HUEVO FRITO",
    "OLLUQUITO CON CARNE",
    "LOMO SALTADO",
    "CHANFAINITA",

    // Versiones cortas: sirven para reconocer el plato aunque cambie el acompañamiento
    "ARROZ CON POLLO",
    "TALLARINES CON POLLO",
    "ASADO DE POLLO",
    "ASADO DE RES",
    "CAU CAU DE POLLO",
    "CAU CAU",
    "POLLO AL VINO",
    "TERNERA AL VINO",
    "POLLO AL HORNO",
    "SECO DE POLLO",
    "SECO DE RES",
    "POLLO DORADO",
    "LOCRO DE ZAPALLO",
    "ESTOFADO DE POLLO",
    "ESTOFADO DE RES",
    "ARROZ A LA JARDINERA",
    "PICANTE DE CARNE",
    "OLLUQUITO",

    // Otros platos comunes
    "POLLO DORADO CON ENSALADA RUSA",
    "ESTOFADO DE POLLO CON FREJOL PANAMITO",
    "ESTOFADO DE RES CON FREJOL PANAMITO",
    "POLLO SALTADO",
    "ARROZ CHAUFA",
    "TALLARINES ROJOS",
    "TALLARINES VERDES",
    "TALLARÍN SALTADO",
    "CARAPULCRA",
    "ADOBO",
    "ROCOTO RELLENO",
    "MILANESA DE POLLO",
    "PESCADO FRITO",
    "MENESTRÓN"
  ]
};

// ---------- Comparación de textos ----------

// Pasa a minúsculas, quita tildes y signos, y acerca sonidos parecidos
function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9ñ\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
// Palabras que se dicen de varias formas pero significan lo mismo
const SINONIMOS = {
  frijol: "frejol", frijoles: "frejol", frejoles: "frejol",
  arvejas: "alverjas", alberjas: "alverjas", alverja: "alverjas", alberja: "alverjas", arveja: "alverjas",
  payares: "pallares", pallar: "pallares", payar: "pallares",
  caucao: "cau cau", caucau: "cau cau",
  oyuquito: "olluquito", ollucito: "olluquito",
  lenteja: "lentejas", garbanzos: "garbanzo"
};
function cambiarSinonimos(texto) {
  return texto.split(" ").map((p) => SINONIMOS[p] || p).join(" ");
}

function sonido(texto) {
  return cambiarSinonimos(normalizar(texto))
    .replace(/h/g, "")
    .replace(/v/g, "b")
    .replace(/z/g, "s")
    .replace(/c([ei])/g, "s$1")
    .replace(/qu/g, "k")
    .replace(/c/g, "k")
    .replace(/ll/g, "y");
}

function distancia(a, b) {
  const fila = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let anterior = fila[0];
    fila[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const guardado = fila[j];
      fila[j] = Math.min(
        fila[j] + 1,
        fila[j - 1] + 1,
        anterior + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
      anterior = guardado;
    }
  }
  return fila[b.length];
}

function parecido(a, b) {
  const mayor = Math.max(a.length, b.length);
  return mayor ? 1 - distancia(a, b) / mayor : 1;
}

// ---------- Tildes ----------
// Palabras que llevan tilde. Si se escriben o dictan sin tilde, se corrigen.
const PALABRAS_CON_TILDE = [
  "ají", "puré", "maní", "huancaína", "chicharrón", "menestrón", "tallarín", "salmón",
  "limón", "jamón", "camarón", "champiñón", "atún", "maíz", "plátano", "corazón", "riñón",
  "pimentón", "carbón", "frío", "fría", "café", "té", "jardín", "brócoli", "orégano",
  "cebiche", "sábado", "lúcuma", "pápa"
].filter((p) => p !== "pápa" && p !== "cebiche");

let mapaTildes = null;
function ponerTildes(texto, catalogo) {
  if (!mapaTildes) {
    mapaTildes = {};
    const agregar = (palabra) => {
      const sin = normalizar(palabra);
      if (sin !== palabra.toLowerCase()) mapaTildes[sin] = palabra.toLowerCase();
    };
    PALABRAS_CON_TILDE.forEach(agregar);
    [...PLATOS_BASE.entradas, ...PLATOS_BASE.segundos].forEach((plato) =>
      plato.split(/\s+/).forEach(agregar));
  }
  return texto
    .split(/\s+/)
    .map((palabra) => {
      const correcta = mapaTildes[normalizar(palabra)];
      return correcta ? correcta.toUpperCase() : palabra.toUpperCase();
    })
    .join(" ");
}

// Corrige un plato escrito con el teclado: si se parece a uno del catálogo,
// usa el del catálogo (con tildes y bien escrito); si no, solo pone tildes.
function corregirPlato(texto, platosConocidos) {
  const limpio = texto.trim().replace(/\s+/g, " ");
  if (!limpio) return "";
  const encontrado = mejorCoincidencia(limpio, prepararCatalogo(platosConocidos));
  if (encontrado && encontrado.puntaje >= 0.8) return encontrado.plato.texto;
  return ponerTildes(limpio, platosConocidos);
}

// ---------- Separar y corregir lo dictado ----------

const UNIONES = new Set(["con", "de", "al", "a", "en", "sin"]);

function prepararCatalogo(platos) {
  const vistos = new Set();
  return platos
    .filter((p) => {
      const n = normalizar(p);
      if (!n || vistos.has(n)) return false;
      vistos.add(n);
      return true;
    })
    .map((p) => {
      const palabras = sonido(p).split(" ");
      return { texto: p.toUpperCase(), palabras, junto: palabras.join("") };
    });
}

// Compara palabra por palabra (misma cantidad de palabras).
// Las palabras cortas ("de", "con", "al") tienen que ser iguales.
function parecidoPorPalabras(dichas, plato) {
  if (dichas.length !== plato.length) return 0;
  let suma = 0;
  for (let k = 0; k < dichas.length; k++) {
    const a = dichas[k];
    const b = plato[k];
    if (a.length <= 3 || b.length <= 3) {
      if (a !== b) return 0;
      suma += 1;
    } else {
      const p = parecido(a, b);
      if (p < 0.6) return 0;
      suma += p;
    }
  }
  return suma / dichas.length;
}

function mejorCoincidencia(frase, catalogo) {
  const dichas = sonido(frase).split(" ");
  const junto = dichas.join("");
  let mejor = null;
  let puntaje = 0;
  for (const plato of catalogo) {
    let p = parecidoPorPalabras(dichas, plato.palabras);
    // Por si el dictado juntó o separó palabras ("caucau" / "cau cau")
    if (!p && Math.abs(dichas.length - plato.palabras.length) === 1) {
      const pj = parecido(junto, plato.junto);
      if (pj >= 0.85) p = pj;
    }
    if (p > puntaje) { puntaje = p; mejor = plato; }
  }
  return puntaje >= 0.7 ? { plato: mejor, puntaje } : null;
}

// Recibe el texto dictado y devuelve la lista de platos encontrados.
// Busca la mejor forma de partir las palabras en platos del catálogo.
function separarPlatos(texto, platosConocidos) {
  const catalogo = prepararCatalogo(platosConocidos);
  // "originales" conserva las tildes para mostrar lo que no está en el catálogo
  const originales = texto.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
  const palabras = originales.map(normalizar);
  const n = palabras.length;
  if (!n) return [];

  // mejor[i] = mejor resultado para las primeras i palabras
  const mejor = Array(n + 1).fill(null);
  mejor[0] = { puntaje: 0, partes: [] };

  for (let i = 0; i < n; i++) {
    if (!mejor[i]) continue;
    const base = mejor[i];
    const proponer = (j, puntaje, parte) => {
      if (!mejor[j] || puntaje > mejor[j].puntaje) {
        mejor[j] = { puntaje, partes: parte ? [...base.partes, parte] : base.partes };
      }
    };

    // "y" entre platos se salta
    if (palabras[i] === "y") proponer(i + 1, base.puntaje + 0.01, null);

    // Una palabra que no está en el catálogo
    proponer(i + 1, base.puntaje, { conocido: false, texto: originales[i], clave: palabras[i] });

    // Después de "con", "de", "al"... sigue el mismo plato, no empieza otro
    if (i > 0 && UNIONES.has(palabras[i - 1])) continue;

    // Grupos de palabras que se parecen a un plato del catálogo
    for (let j = i + 1; j <= Math.min(n, i + 9); j++) {
      const frase = palabras.slice(i, j).join(" ");
      const encontrado = mejorCoincidencia(frase, catalogo);
      if (encontrado) {
        proponer(j, base.puntaje + (j - i) * encontrado.puntaje - 0.05,
          { conocido: true, texto: encontrado.plato.texto });
      }
    }
  }

  // Junta las palabras sueltas: si empiezan con "con", "de"... van con el plato anterior
  const platos = [];
  let suelto = [];
  const cerrarSuelto = () => {
    if (!suelto.length) return;
    const frase = ponerTildes(suelto.join(" "));
    if (platos.length && UNIONES.has(normalizar(suelto[0]))) {
      platos[platos.length - 1] += " " + frase;
    } else {
      platos.push(frase);
    }
    suelto = [];
  };
  for (const parte of mejor[n].partes) {
    if (parte.conocido) {
      cerrarSuelto();
      platos.push(parte.texto);
    } else {
      suelto.push(parte.texto);
    }
  }
  cerrarSuelto();
  return platos;
}
