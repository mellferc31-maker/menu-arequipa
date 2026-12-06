// Dibuja el letrero del menú sobre la plantilla elegida.
// Las medidas están en píxeles de la imagen original (1131 x 1600).

const PLANTILLAS = {
  normal: {
    nombre: "Normal",
    fondo: "img/plantillas/normal.jpg",
    tituloEntrada: "img/titulos/normal-entrada.png",
    tituloSegundo: "img/titulos/normal-segundo.png",
    inicio: 888,        // donde empieza el título ENTRADA
    limiteAbajo: 1455,  // hasta dónde puede llegar el texto
    derechaAncha: 1100  // borde derecho cuando ya pasó el círculo de la derecha
  },
  navidad: {
    nombre: "Navidad",
    fondo: "img/plantillas/navidad.jpg",
    tituloEntrada: "img/titulos/navidad-entrada.png",
    tituloSegundo: "img/titulos/navidad-segundo.png",
    inicio: 864,
    limiteAbajo: 1355,
    derechaAncha: 990
  },
  patrias: {
    nombre: "Fiestas Patrias",
    fondo: "img/plantillas/patrias.jpg",
    tituloEntrada: "img/titulos/patrias-entrada.png",
    tituloSegundo: "img/titulos/patrias-segundo.png",
    inicio: 888,
    limiteAbajo: 1455,
    derechaAncha: 1100
  }
};

const ANCHO = 1131;
const ALTO = 1600;
const DERECHA_ANGOSTA = 725; // al lado del círculo de la derecha
const FIN_CIRCULO = 1085;    // debajo de esta altura el texto puede ser más ancho
const ALTURA_MAYUSCULA = 0.70; // proporción de la letra mayúscula en Poppins

// Elige la plantilla según el mes: julio = Fiestas Patrias, diciembre = Navidad
function plantillaDelMes(fecha) {
  const mes = fecha.getMonth() + 1;
  if (mes === 12) return "navidad";
  if (mes === 7) return "patrias";
  return "normal";
}

const cacheImagenes = {};
function cargarImagen(ruta) {
  if (!cacheImagenes[ruta]) {
    cacheImagenes[ruta] = new Promise((resolver, rechazar) => {
      const img = new Image();
      img.onload = () => resolver(img);
      img.onerror = rechazar;
      img.src = ruta;
    });
  }
  return cacheImagenes[ruta];
}

// Parte un texto en líneas que entren en el ancho disponible
function partirEnLineas(ctx, texto, anchoDe) {
  const palabras = texto.split(/\s+/).filter(Boolean);
  const lineas = [];
  let actual = "";
  for (const palabra of palabras) {
    const prueba = actual ? actual + " " + palabra : palabra;
    if (actual && ctx.measureText(prueba).width > anchoDe(lineas.length)) {
      lineas.push(actual);
      actual = palabra;
    } else {
      actual = prueba;
    }
  }
  if (actual) lineas.push(actual);
  return lineas;
}

// Calcula dónde va cada cosa con un tamaño de letra dado
function calcularDiseno(ctx, p, entradas, segundos, escala) {
  const letraEntrada = 56 * Math.min(escala, 1.2);
  const letraSegundo = 46 * escala;
  const pasoEntrada = letraEntrada * 1.3;
  const pasoSegundo = letraSegundo * 1.36;
  const xEntrada = 31;
  const xTexto = 92;
  const xPunto = 56;
  const dibujos = [];
  let seParte = false; // true si algún plato no entra en una sola línea

  const derechaPara = (arriba) => (arriba < FIN_CIRCULO ? DERECHA_ANGOSTA : p.derechaAncha);

  let y = p.inicio;
  dibujos.push({ tipo: "imagen", cual: "entrada", x: 18, y });
  y += 60 + 38;

  ctx.font = `500 ${letraEntrada}px Poppins`;
  for (const entrada of entradas) {
    const yInicio = y;
    const lineas = partirEnLineas(ctx, entrada, (i) =>
      derechaPara(yInicio + i * pasoEntrada) - xEntrada);
    lineas.forEach((linea) => {
      dibujos.push({ tipo: "texto", texto: linea, x: xEntrada, y: y + letraEntrada * ALTURA_MAYUSCULA, letra: letraEntrada });
      y += pasoEntrada;
    });
  }
  if (!entradas.length) y += pasoEntrada;

  y = y - pasoEntrada + letraEntrada * ALTURA_MAYUSCULA + 40;
  dibujos.push({ tipo: "imagen", cual: "segundo", x: 18, y });
  y += 66 + 30;

  ctx.font = `500 ${letraSegundo}px Poppins`;
  for (const segundo of segundos) {
    const yInicio = y;
    const lineas = partirEnLineas(ctx, segundo, (i) =>
      derechaPara(yInicio + i * pasoSegundo) - xTexto);
    if (lineas.length > 1) seParte = true;
    dibujos.push({ tipo: "punto", x: xPunto, y: y + letraSegundo * ALTURA_MAYUSCULA / 2, radio: 7 * escala });
    lineas.forEach((linea) => {
      dibujos.push({ tipo: "texto", texto: linea, x: xTexto, y: y + letraSegundo * ALTURA_MAYUSCULA, letra: letraSegundo });
      y += pasoSegundo;
    });
  }
  const fondoTexto = y - pasoSegundo + letraSegundo * ALTURA_MAYUSCULA;
  return { dibujos, fondoTexto, seParte, escala };
}

async function dibujarLetrero(canvas, claveplantilla, entradas, segundos) {
  const p = PLANTILLAS[claveplantilla];
  await document.fonts.load("500 50px Poppins");
  const [fondo, tEntrada, tSegundo] = await Promise.all([
    cargarImagen(p.fondo), cargarImagen(p.tituloEntrada), cargarImagen(p.tituloSegundo)
  ]);

  canvas.width = ANCHO;
  canvas.height = ALTO;
  const ctx = canvas.getContext("2d");

  const ent = entradas.map((t) => t.toUpperCase());
  const seg = segundos.map((t) => t.toUpperCase());

  // La letra de los segundos se adapta a cuántos platos hay:
  // pocos platos = letra más grande; muchos = más chica.
  // Primero busca el tamaño más grande que entre sin partir platos en dos líneas;
  // si no se puede, el más grande que entre aunque se partan.
  const tamanos = [];
  for (let e = 1.7; e >= 0.6; e -= 0.04) tamanos.push(e);
  const disenos = tamanos.map((e) => calcularDiseno(ctx, p, ent, seg, e));
  const diseno =
    disenos.find((d) => d.fondoTexto <= p.limiteAbajo && !d.seParte && d.escala >= 0.9) ||
    disenos.find((d) => d.fondoTexto <= p.limiteAbajo) ||
    disenos[disenos.length - 1];

  // Centra el bloque de texto en el espacio libre (cuando hay pocos platos)
  const sobra = Math.max(0, p.limiteAbajo - diseno.fondoTexto);
  diseno.dibujos.forEach((d) => { d.y += sobra / 2; });

  ctx.drawImage(fondo, 0, 0, ANCHO, ALTO);
  ctx.fillStyle = "#1E1E1E";
  ctx.textBaseline = "alphabetic";
  for (const d of diseno.dibujos) {
    if (d.tipo === "imagen") {
      ctx.drawImage(d.cual === "entrada" ? tEntrada : tSegundo, d.x, d.y);
    } else if (d.tipo === "punto") {
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.radio, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.font = `500 ${d.letra}px Poppins`;
      ctx.fillText(d.texto, d.x, d.y);
    }
  }
}
