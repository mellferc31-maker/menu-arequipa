// Reconocimiento de voz (dictado) con el que trae Chrome en Android.

const Reconocedor = window.SpeechRecognition || window.webkitSpeechRecognition;
const vozDisponible = Boolean(Reconocedor);

let reconocedorActual = null;

// Escucha una frase. Llama a alHablar(textoParcial) mientras habla
// y devuelve el texto final (o "" si no se entendió nada).
function escucharUnaFrase(alHablar) {
  return new Promise((resolver, rechazar) => {
    if (!vozDisponible) {
      rechazar(new Error("sin-voz"));
      return;
    }
    const rec = new Reconocedor();
    reconocedorActual = rec;
    rec.lang = "es-PE";
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    let textoFinal = "";
    let error = null;

    rec.onresult = (evento) => {
      let parcial = "";
      textoFinal = "";
      for (let i = 0; i < evento.results.length; i++) {
        const r = evento.results[i];
        if (r.isFinal) textoFinal += r[0].transcript;
        else parcial += r[0].transcript;
      }
      alHablar((textoFinal + " " + parcial).trim());
    };
    rec.onerror = (e) => { error = e.error; };
    rec.onend = () => {
      reconocedorActual = null;
      if (error && error !== "no-speech" && error !== "aborted") {
        rechazar(new Error(error));
      } else {
        resolver(textoFinal.trim());
      }
    };
    rec.start();
  });
}

function cancelarEscucha() {
  if (reconocedorActual) reconocedorActual.abort();
}

// Limpia lo dictado: quita palabras de relleno al inicio ("entrada", "de segundo
// tenemos", "hoy hay"...), separa platos si dice "otro" o "siguiente" y además
// usa el catálogo (platos.js) para separar y corregir lo dicho de corrido.
const RELLENO = new Set(["de", "la", "el", "los", "las", "y", "hoy", "tenemos", "hay",
  "es", "son", "va", "ser", "entrada", "entradas", "segundo", "segundos", "plato", "platos"]);

function limpiarDictado(texto, catalogo = []) {
  return texto
    .toLowerCase()
    .replace(/[.,;:!¡¿?]/g, " ")
    .split(/\s+(?:otro|otra|siguiente|después|luego)\s+/)
    .map((parte) => {
      const palabras = parte.trim().split(/\s+/).filter(Boolean);
      while (palabras.length > 1 && RELLENO.has(palabras[0])) palabras.shift();
      return palabras.join(" ");
    })
    .filter((parte) => parte && !RELLENO.has(parte))
    .flatMap((parte) => separarPlatos(parte, catalogo));
}
