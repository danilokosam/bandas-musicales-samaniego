# Samaniego suena

Recorrido 3D interactivo por el **Concurso Departamental de Bandas Musicales de Samaniego** (Nariño, Colombia).
Hecho con [Astro](https://astro.build) y [Three.js](https://threejs.org).

**Sitio:** https://bandas-samaniego.danielduartemora27.workers.dev

![Portada](docs/portada.jpg)

| Desfile | Nariño | Palmarés |
| --- | --- | --- |
| ![Desfile](docs/desfile.jpg) | ![Mapa](docs/mapa.jpg) | ![Palmarés](docs/palmares.jpg) |

## Qué tiene

- Ocho capítulos que se recorren con scroll: la cámara entra por la campana de un sousafón y sale en 1983.
- La banda toca «La Guaneña», tradicional de Nariño, en un arreglo propio que se sintetiza en el navegador. Sus ocho secciones se encienden y apagan.
- Mapa 3D de los 64 municipios de Nariño, según sus primeros puestos documentados.
- Un bombo por cada año, de 1983 a 2026, con resultados y fuente.
- El parque Sol Andino y la parroquia San Nicolás de Bari, modelados con la planta de OpenStreetMap y fotos públicas como referencia.
- Guía para visitantes: clima, distancia, categorías y premios.
- Pensado primero para el celular: navegación con el pulgar, carteles plegables y menos detalle donde no se nota.
- Funciona en celular, con teclado, con movimiento reducido y, sin WebGL, como página de texto.

## Desarrollo

Requiere [Bun](https://bun.sh) 1.3 o superior.

```bash
bun install
bun run dev      # http://localhost:4321
bun run build    # revisa tipos y compila en dist/
bun run deploy   # compila y publica en Cloudflare Workers (requiere `bunx wrangler login`)
```

| Carpeta | Contenido |
| --- | --- |
| `src/data/palmares.json` | Resultados por edición, con fuente y notas |
| `src/data/narino.json` | Geometría simplificada de los municipios |
| `src/data/contenido.ts` | Capítulos, instrumentos y fuentes |
| `src/escena/` | Pueblo, músicos, 1983, mapa, bombos, cielo, confeti y cámara |
| `src/audio/banda.ts` | Partitura y síntesis de la banda |

## Ayuda a completar la memoria

Faltan ganadores de varias ediciones, sobre todo de 2014 a 2019 y de 2024. Si tienes un afiche, programa o acta,
abre un *issue* o edita `src/data/palmares.json` indicando la fuente.

## Fuentes y créditos

La lista completa está al pie del sitio. La principal para 1983–2011 es
[Historia del Concurso de Bandas Musicales en Samaniego](https://sired.udenar.edu.co/5042/1/85501.pdf) (Universidad de Nariño, 2012).

- Límites municipales: [geoBoundaries](https://www.geoboundaries.org/), con datos del DANE (CC BY 4.0), simplificados.
- Cabeceras: © [colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL).
- Los modelos 3D son interpretaciones propias. El sitio no usa fotografías ni grabaciones de terceros.

Creado por [danilokosam](https://github.com/danilokosam). Proyecto ciudadano e independiente. No es un sitio oficial de la Alcaldía de Samaniego ni de la organización del concurso.
