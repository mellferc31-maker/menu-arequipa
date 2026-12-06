# Menú Mell

App para el celular (PWA) que arma el letrero del menú del día del Restaurante Mell y lo envía por WhatsApp.

## Cómo se usa (para mamá)

1. Abrir **Menú Mell** desde la pantalla de inicio.
2. Tocar **Decir la entrada** (micrófono) y decir el plato: "caldo de pollo".
3. Tocar **Decir segundos** y decir los platos seguidos: "lomo saltado, ají de gallina, chanfainita".
   - La app separa los platos y corrige lo que se entendió mal usando el catálogo (`js/platos.js`).
   - Si un plato nuevo no se separa bien, decir "otro" entre plato y plato.
   - Para corregir un plato, tocar su nombre. Para quitarlo, tocar la X.
4. Tocar **Ver letrero**.
5. Tocar **Enviar por WhatsApp**, elegir WhatsApp y tocar la lista de difusión **Clientes**.

La plantilla se elige sola: **Navidad** en diciembre, **Fiestas Patrias** en julio y **Normal** el resto del año.

## Galería

- Cada letrero que se hace se guarda solo, separado en **Días normales**, **Navidad** y **Fiestas Patrias**.
- Dentro de cada sección hay botones por día (**Lun, Mar, Mié, Jue, Vie, Sáb, Dom**). Al abrir, ya está marcado el día de hoy.
- Si un menú ya está guardado (misma plantilla y mismos platos), no se guarda otra vez.
- Al tocar un letrero: **Enviar por WhatsApp**, **Guardar en el celular**, **Editar** (copia los platos al menú de hoy para cambiarlos) o **Borrar** (pide tocar dos veces).

## Lista de difusión en WhatsApp (una sola vez)

WhatsApp → ⋮ → **Nueva difusión** → marcar a los clientes → ✓ → ponerle de nombre **Clientes**.
- A cada cliente le llega en su chat personal. Nadie ve a los demás ni sabe que está en una lista.
- Solo les llega a quienes tienen guardado el número del restaurante.
- WhatsApp permite 35 difusiones al mes: mandar **solo la imagen**, una vez al día.

## Publicarla gratis con GitHub Pages

1. Crear un repositorio público (por ejemplo `menu-mell`) y subir todo el contenido de esta carpeta.
2. En el repositorio: **Settings → Pages → Branch: main / (root) → Save**.
3. En un minuto queda en `https://<usuario>.github.io/menu-mell/`.

## Instalarla en el celular (Android)

1. Abrir el link en **Chrome**.
2. Menú ⋮ → **Agregar a la pantalla principal** (o **Instalar app**).
3. La primera vez que dicte, tocar **Permitir** para el micrófono.

## Probarla en la computadora

Abrir la carpeta en VS Code y usar la extensión **Live Server** (clic derecho en `index.html` → Open with Live Server). Con doble clic en el archivo no funciona.

## Dónde cambiar cosas

| Qué | Dónde |
|---|---|
| Platos del catálogo y sinónimos | `js/platos.js` |
| Plantillas (fondos sin los platos) | `img/plantillas/` y `img/titulos/` |
| Posición y tamaño del texto en el letrero | `js/letrero.js` |
| Logo de la cabecera | `img/logo.png` |
| Ícono de la app | `icons/icon-192.png` y `icons/icon-512.png` |
| Colores | `css/styles.css` (variables al inicio) |

Si cambias cualquier archivo, sube la versión en `sw.js` (`menu-mell-v9`, …) para que el celular reciba el cambio.

Nota: el dictado usa el reconocimiento de voz de Chrome y necesita internet. Si no funciona, el botón del teclado abre el teclado, que también tiene micrófono.
