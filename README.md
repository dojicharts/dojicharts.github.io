# dojicharts.github.io

La web de [doji](https://github.com/dojicharts/doji), en español y en inglés.

Se publica sola en <https://dojicharts.github.io> con cada cambio en `main`: `.github/workflows/site.yml` copia la web, la comprueba y la publica en GitHub Pages con GitHub Actions, sin compilar nada. En un pull request solo la comprueba.

Se publica únicamente lo que lista `tools/build-site.mjs`: las páginas de la raíz, `assets/`, `en/`, `es/`, `guia/`, los iconos, `robots.txt` y `sitemap.xml`. Una carpeta o un archivo nuevo en la raíz que no sea una página hay que añadirlo ahí. El archivo `.nojekyll` no se publica: sirve para que publicar desde la rama (GitHub sirviendo el repo tal cual) también funcione.

## Dos direcciones que no pueden cambiar

Google Cloud las tiene apuntadas para el inicio de sesión de doji:

- <https://dojicharts.github.io/>
- <https://dojicharts.github.io/privacidad>

## Páginas

| Dirección | Español | Dirección | Inglés |
|---|---|---|---|
| `/` | `index.html` | `/en/` | `en/index.html` |
| `/primeros-pasos` | `primeros-pasos.html` | `/en/getting-started` | `en/getting-started.html` |
| `/privacidad` | `privacidad.html` | `/en/privacy` | `en/privacy.html` |
| `/guia` | `guia.html` | `/en/guide` | `en/guide.html` |

Las páginas de cada apartado de la guía están en `guia/` y `en/guide/` (la lista, [más abajo](#la-guía)).

Además: `es/index.html` (`/es/` lleva a `/`), `404.html`, `sitemap.xml`, `robots.txt`, y `assets/` (estilos, el único script, tipografía, capturas e imagen para compartir).

- La cabecera, el pie y las etiquetas de `<head>` están escritos a mano en cada página: un cambio en ellos se repite en todas, en los dos idiomas.
- Los enlaces internos empiezan por `/` y van sin `.html`.
- Al cambiar una página, actualiza su `lastmod` en `sitemap.xml`. Al cambiar el texto de la política de privacidad, cambia también la fecha en las dos versiones.
- La primera visita a `/` pasa a `/en/` si el navegador prefiere el inglés al español, o no incluye ninguno de los dos. A los robots de los buscadores no se les redirige. El idioma que elija la persona se guarda en su navegador (`doji-lang`) y manda desde entonces.
- Los enlaces de las páginas en inglés a la portada en español apuntan a `/es/`, que guarda la elección y lleva a `/` aunque el enlace se abra en otra pestaña.
- Nada se carga de otros sitios: ni analítica, ni scripts, ni tipografías externas. La tipografía es [Archivo](https://github.com/Omnibus-Type/Archivo), con su licencia en `assets/fonts/OFL.txt`.

## La guía

Sale de [`docs/guia.md` de doji en el commit `8a26931`](https://github.com/dojicharts/doji/blob/8a269319b2bfbfd447b020ffb067bdcbd343ff12/docs/guia.md) (`8a269319b2bfbfd447b020ffb067bdcbd343ff12`): los mismos datos, escritos en cada idioma, sin añadir ninguno.

El apartado «Conectar tu IA (MCP)» (`guia/ia.html` y `en/guide/ai.html`) sale ya del [commit `c862feb`](https://github.com/dojicharts/doji/blob/c862feb37f656f9595f8d29e706329d0f5528292/docs/guia.md) (`c862feb37f656f9595f8d29e706329d0f5528292`, doji 0.3.0), que añade la app de escritorio; los demás, salvo lo que se dice a continuación, todavía del `8a26931`. Ninguno trae ya la cinta de mercados, que doji quitó en el [commit `1c99580`](https://github.com/dojicharts/doji/commit/1c9958038102cadb867536f3d46b9945fde5d5f7) (`1c9958038102cadb867536f3d46b9945fde5d5f7`, doji 0.4.0): ni su apartado en «Gráfico» ni sus menciones en «Configuración» y «Guardar en Google Drive».

El apartado «Temas» de «Gráfico» y el color de los soportes y resistencias en los temas claros (en «Indicadores») salen ya del [commit `81b015b`](https://github.com/dojicharts/doji/blob/81b015ba288d2ec1ad3d3dd5b065ad720080e061/docs/guia.md) (`81b015ba288d2ec1ad3d3dd5b065ad720080e061`, doji 0.4.0), que trae los diez temas.

| Apartado de `docs/guia.md` | Español | Inglés |
|---|---|---|
| Gráfico | `guia/grafico.html` | `en/guide/chart.html` |
| Indicadores | `guia/indicadores.html` | `en/guide/indicators.html` |
| Dibujos | `guia/dibujos.html` | `en/guide/drawings.html` |
| Alertas | `guia/alertas.html` | `en/guide/alerts.html` |
| Listas | `guia/listas.html` | `en/guide/watchlists.html` |
| Paneles y calendario | `guia/paneles.html` | `en/guide/panels.html` |
| Configuración; Dónde se guarda todo | `guia/configuracion.html` | `en/guide/settings.html` |
| Guardar en Google Drive | `guia/google-drive.html` | `en/guide/google-drive.html` |
| Conectar tu IA (MCP) | `guia/ia.html` | `en/guide/ai.html` |
| Atajos, y las teclas que salen en otros apartados | `guia/atajos.html` | `en/guide/shortcuts.html` |
| Datos; Límites conocidos | `guia/datos.html` | `en/guide/data.html` |
| Crear el cliente de Google; de Datos, el código de los proveedores; Prueba completa en Chrome | `guia/desarrollo.html` | `en/guide/development.html` |

Para ponerla al día, en un clon de doji mira qué ha cambiado:

```bash
git diff 8a269319b2bfbfd447b020ffb067bdcbd343ff12..main -- docs/guia.md
```

Lleva cada cambio a su página en los dos idiomas, con los nombres de los botones tal como salen en pantalla (en doji, en inglés). Si añades, quitas o renombras un apartado (un `<h2>` con su `id`), cambia también la lista «En esta página» y el índice (`guia.html` y `en/guide.html`). Después pon aquí el commit nuevo y actualiza el `lastmod` de las páginas cambiadas.

## Comprobar

Con Node 26, lo mismo que hace GitHub antes de publicar:

```bash
node --test tools/*.test.mjs && node tools/build-site.mjs && node tools/check-site.mjs
```

La copia queda en `_site/`. La comprobación falla si un enlace interno o un ancla no lleva a ningún sitio, si a una página le falta el título, la descripción, la dirección canónica o los idiomas alternativos, si el mapa del sitio no coincide con las páginas, si la cabecera o el pie no son iguales en todas las de un idioma, o si algo se carga de otro sitio.

## Verla en local

```bash
npx --yes serve@14 -l 4000 .
```

Abre <http://localhost:4000>. Como GitHub Pages, sirve `privacidad.html` en `/privacidad`.

## Descargas

`INSTALLERS` en `assets/site.js` apunta los tres sistemas a <https://github.com/dojicharts/doji/releases/latest>, que lleva a la última versión sin contar las preliminares.

El nombre de los archivos de doji lleva la versión (`doji_0.1.0_universal.dmg`, `doji_0.1.0_x64-setup.exe`, `doji_0.1.0_amd64.AppImage`, `doji_0.1.0_amd64.deb`, `doji-0.1.0-1.x86_64.rpm`), así que `releases/latest/download/<nombre>` no sirve. Si doji los publicara algún día con un nombre fijo, la dirección del archivo podría ir ahí.

En el sistema detectado, el botón de la portada pasa a «Descargar para…» y se ocultan los textos de «por ahora se instala desde el código»; en teléfonos y sistemas no reconocidos también, porque los tres sistemas tienen instalador. Poner `null` en un sistema lo devuelve a «Primeros pasos», y sin JavaScript los enlaces del HTML van ahí también.

## Repetir las capturas

Las capturas de `assets/shots/` salen de doji con datos de prueba. **Nunca uses tus datos reales.** En un clon aparte, con Node 26 y Chrome:

```bash
git clone https://github.com/dojicharts/doji.git /tmp/doji-demo
cd /tmp/doji-demo
npm install
DOJI_DATA_DIR=/tmp/doji-demo-data PORT=4791 npm start
```

Abre <http://127.0.0.1:4791> y prepara la pantalla: AAPL en diario; en «Indicators», medias móviles de 50 y 200, «Support & resistance» y «Volume profile»; en la lista, una sección «Beyond stocks» con `BTC-USD`, `ETH-USD` y `EURUSD`; una línea de tendencia con alerta, una horizontal con texto y una nota. Nada de posiciones ni datos personales.

Con doji en marcha, en otra Terminal y desde `/tmp/doji-demo`:

```bash
# Tema Doji (botón de la paleta)
npm run shot -- http://127.0.0.1:4791 /tmp/doji-dark.png 1440 900
# Tema Light
npm run shot -- http://127.0.0.1:4791 /tmp/doji-light.png 1440 900
```

Para las de teléfono, pliega la lista (`Alt+W`) y repite con los dos temas:

```bash
npm run shot -- http://127.0.0.1:4791 /tmp/doji-dark-narrow.png 720 800
npm run shot -- http://127.0.0.1:4791 /tmp/doji-light-narrow.png 720 800
```

Pásalas a WebP desde la carpeta de la web (necesita Pillow):

```bash
python3 -c '
from PIL import Image
for name in ["doji-dark", "doji-light", "doji-dark-narrow", "doji-light-narrow"]:
    Image.open(f"/tmp/{name}.png").convert("RGB").save(f"assets/shots/{name}.webp", quality=86, method=6)
'
```

Si cambia el tamaño, cambia `width` y `height` en las dos portadas. Mira cada captura antes de subirla: gráfico dibujado, lista completa y ningún aviso de error.

### Los temas

Los diez archivos `assets/shots/theme-*.webp` (`doji`, `midnight`, `light`, `dracula`, `catppuccin`, `one-dark-pro`, `tokyo-night`, `gruvbox`, `nord` y `solarized`) salen de doji 0.4.0 con datos de prueba. Para no mezclarlos con los de la portada, usa carpetas propias: `git clone --branch v0.4.0 https://github.com/dojicharts/doji.git /tmp/doji-themes`, `npm install` y `DOJI_DATA_DIR=/tmp/doji-themes-data PORT=4791 npm start`, como arriba. Prepara solo esto: AAPL en diario, medias móviles de 50 y 200, «Support & resistance» y «Volume profile», con la lista por defecto y sin dibujos, notas, posiciones ni cuenta.

Para cada tema, elígelo con el botón de la paleta y, con doji en marcha, en otra Terminal y desde `/tmp/doji-themes`, haz la captura a 1280×800:

```bash
npm run shot -- http://127.0.0.1:4791 /tmp/theme-<nombre>.png 1280 800
```

Pásala a WebP (640×400) desde la carpeta de la web:

```bash
cwebp -q 86 -m 6 -resize 640 400 /tmp/theme-<nombre>.png -o assets/shots/theme-<nombre>.webp
```

Mira cada captura antes de subirla: gráfico dibujado, el tema que dice su nombre y ningún aviso de error. Si doji añade un tema, añade su captura a las dos páginas «Gráfico» (`guia/grafico.html` y `en/guide/chart.html`).

## Capturas del aviso de Mac

Las de «La app de Mac» en «Primeros pasos» son de un Mac real, nunca dibujadas. Para repetirlas:

- Descarga el `.dmg` de la última versión con el navegador (así macOS lo pone en cuarentena), ábrelo y haz doble clic en doji desde su ventana, sin copiarlo a Aplicaciones.
- Captura el aviso sin sombra, con <kbd>Cmd</kbd> + <kbd>Mayús</kbd> + <kbd>4</kbd>, <kbd>Espacio</kbd> y <kbd>Opción</kbd> + clic, y pulsa «Aceptar».
- En «Privacidad y seguridad» › «Seguridad», captura la ventana sin sombra (<kbd>Opción</kbd> + clic) y recorta la barra lateral, que tiene tu nombre.
- Pásalas a WebP (necesita `cwebp`: `brew install webp`) con `cwebp -q 86 -m 6 aviso.png -o assets/shots/mac-not-opened.webp` y `cwebp -q 86 -m 6 -crop X Y ANCHO ALTO ajustes.png -o assets/shots/mac-open-anyway.webp`. En las dos páginas, `width` y `height` son los píxeles ÷ 2 (pantalla Retina).
- No pulses «Abrir igualmente» si no quieres abrir doji, y borra el `.dmg` al terminar.
- Las actuales son de macOS 26, en inglés.

## Imagen para compartir e iconos

`assets/og.png` (1200×630) sale de `tools/og-image.html` y de la captura oscura. Con la web servida en local:

```bash
google-chrome --headless --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 \
  --virtual-time-budget=5000 --screenshot="$PWD/assets/og.png" http://localhost:4000/tools/og-image
```

`favicon.svg` es el mismo de doji. `apple-touch-icon.png` (180×180) es ese dibujo con las esquinas rectas.
