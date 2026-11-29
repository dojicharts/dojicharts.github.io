# dojicharts.github.io

La web de [doji](https://github.com/dojicharts/doji), en español y en inglés.

Se publica sola en <https://dojicharts.github.io> con cada cambio en `main` (GitHub Pages desde la rama, sin compilar nada). El archivo `.nojekyll` hace que GitHub sirva el repo tal cual.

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

Además: `es/index.html` (`/es/` lleva a `/`), `404.html`, `sitemap.xml`, `robots.txt`, y `assets/` (estilos, el único script, tipografía, capturas e imagen para compartir).

- La cabecera, el pie y las etiquetas de `<head>` están escritos a mano en cada página: un cambio en ellos se repite en todas, en los dos idiomas.
- Los enlaces internos empiezan por `/` y van sin `.html`.
- Al cambiar una página, actualiza su `lastmod` en `sitemap.xml`. Al cambiar la privacidad, cambia también la fecha en las dos versiones.
- La primera visita a `/` pasa a `/en/` si el navegador prefiere el inglés al español, o no incluye ninguno de los dos. A los robots de los buscadores no se les redirige. El idioma que elija la persona se guarda en su navegador (`doji-lang`) y manda desde entonces.
- Los enlaces de las páginas en inglés a la portada en español apuntan a `/es/`, que guarda la elección y lleva a `/` aunque el enlace se abra en otra pestaña.
- Nada se carga de otros sitios: ni analítica, ni scripts, ni tipografías externas. La tipografía es [Archivo](https://github.com/Omnibus-Type/Archivo), con su licencia en `assets/fonts/OFL.txt`.

## Verla en local

```bash
npx --yes serve@14 -l 4000 .
```

Abre <http://localhost:4000>. Como GitHub Pages, sirve `privacidad.html` en `/privacidad`.

## Cuando haya instaladores

Pon en `assets/site.js` la dirección del archivo de cada sistema:

```js
const INSTALLERS = { mac: null, windows: null, linux: null }
```

Por ejemplo, `https://github.com/dojicharts/doji/releases/latest/download/<nombre del archivo>` (el nombre tiene que ser el mismo en cada versión). Con eso, en ese sistema el botón de la portada pasa a «Descargar para…», lleva al archivo y se ocultan los textos de «por ahora se instala desde el código» (en teléfonos y sistemas no reconocidos, cuando estén los tres). No hace falta tocar el HTML. «Primeros pasos» sí habrá que reescribirlo.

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

Para las de teléfono, pliega la lista (`Alt+W`), oculta la cinta de mercados («Hide ticker») y repite con los dos temas:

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

## Imagen para compartir e iconos

`assets/og.png` (1200×630) sale de `tools/og-image.html` y de la captura oscura. Con la web servida en local:

```bash
google-chrome --headless --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 \
  --virtual-time-budget=5000 --screenshot="$PWD/assets/og.png" http://localhost:4000/tools/og-image
```

`favicon.svg` es el mismo de doji. `apple-touch-icon.png` (180×180) es ese dibujo con las esquinas rectas.
