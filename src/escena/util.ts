import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Datos que cada vértice lleva al material común (ver `crearMaterial`). */
export interface Acabado {
  /** Pieza sin grosor que se ve por delante y por detrás. */
  doble?: boolean;
  /** 0 = mate, 1 = metal pulido. */
  brillo?: number;
  /** 0 = color propio, 1 = color del uniforme, 2 = color de la piel. */
  tinte?: 0 | 1 | 2;
  /** Cuánto se enciende de noche (ventanas, bombillos). */
  luz?: number;
  /**
   * Cómo se mueve: 0 fijo, 1 y 2 piernas, 3 falda, 4 y 5 brazos en alto,
   * 6 y 7 baquetas, 8 platillos, 9 ojos (parpadean), 10 bandera.
   */
  parte?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
}

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const _c = new THREE.Color();

/** Lo decide `principal.ts` antes de construir la escena. */
export const ajustes = { ligero: false };

/** Agrega el reverso de una lámina, con sus propias normales. */
function conReverso(g: THREE.BufferGeometry) {
  const n = g.attributes.position.count;
  const idx = Array.from(g.index!.array);
  for (const nombre of ['position', 'normal']) {
    const a = g.attributes[nombre].array;
    const signo = nombre === 'normal' ? -1 : 1;
    const b = new Float32Array(a.length * 2);
    b.set(a);
    for (let i = 0; i < a.length; i++) b[a.length + i] = a[i] * signo;
    g.setAttribute(nombre, new THREE.BufferAttribute(b, 3));
  }
  const vuelta: number[] = [];
  for (let i = 0; i < idx.length; i += 3) vuelta.push(idx[i] + n, idx[i + 2] + n, idx[i + 1] + n);
  g.setIndex(idx.concat(vuelta));
}

/** Pinta una geometría recién creada (la modifica) y la deja lista para fusionarse con `unir`. */
export function pieza(
  geo: THREE.BufferGeometry,
  color: THREE.ColorRepresentation,
  pos: [number, number, number] = [0, 0, 0],
  rot: [number, number, number] = [0, 0, 0],
  acabado: Acabado = {},
): THREE.BufferGeometry {
  // Con índice, cada vértice compartido se procesa una sola vez: menos carga y menos GPU.
  const g = geo;
  if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      V(...pos),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
      V(1, 1, 1),
    ),
  );
  for (const nombre of Object.keys(g.attributes)) {
    if (nombre !== 'position' && nombre !== 'normal') g.deleteAttribute(nombre);
  }
  if (acabado.doble) conReverso(g);
  const n = g.attributes.position.count;
  const colores = new Float32Array(n * 3);
  const datos = new Float32Array(n * 4);
  _c.set(color);
  const { brillo = 0, tinte = 0, luz = 0, parte = 0 } = acabado;
  for (let i = 0; i < n; i++) {
    colores.set([_c.r, _c.g, _c.b], i * 3);
    datos.set([brillo, tinte, luz, parte], i * 4);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colores, 3));
  g.setAttribute('aDatos', new THREE.BufferAttribute(datos, 4));
  return g;
}

export function unir(piezas: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = mergeGeometries(piezas, false);
  if (!g) throw new Error('No se pudieron fusionar las piezas');
  return g;
}

export function mover(
  g: THREE.BufferGeometry,
  x: number,
  y: number,
  z: number,
  ry = 0,
  s = 1,
): THREE.BufferGeometry {
  // copy() sobre una geometría vacía: clone() volvería a construir la figura completa.
  return new THREE.BufferGeometry().copy(g).applyMatrix4(
      new THREE.Matrix4().compose(
        V(x, y, z),
        new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry),
        V(s, s, s),
      ),
  );
}

/** Tubo de radio variable: la base de todos los metales y maderas. */
export function tubo(
  puntos: [number, number, number][],
  radios: number[],
  pasos = 24,
  lados = 8,
): THREE.BufferGeometry {
  const curva = new THREE.CatmullRomCurve3(puntos.map((p) => V(...p)));
  const g = new THREE.TubeGeometry(curva, pasos, 1, lados, false);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const centro = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= pasos; i++) {
    const t = i / pasos;
    curva.getPointAt(t, centro);
    const f = t * (radios.length - 1);
    const a = Math.min(Math.floor(f), radios.length - 2);
    const r = THREE.MathUtils.lerp(radios[a], radios[a + 1], f - a);
    for (let j = 0; j <= lados; j++) {
      const k = i * (lados + 1) + j;
      v.fromBufferAttribute(pos, k).sub(centro).multiplyScalar(r).add(centro);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}

/** Campana de un metal: perfil acampanado que abre hacia +z. */
export function campana(rBoca: number, rCuello: number, largo: number, lados = 20, pasos = 10) {
  const perfil: THREE.Vector2[] = [];
  for (let i = 0; i <= pasos; i++) {
    const t = i / pasos;
    perfil.push(new THREE.Vector2(rCuello + (rBoca - rCuello) * Math.pow(t, 3.2), t * largo));
  }
  // Labio y cara interior, para que se vea sólida por ambos lados.
  perfil.push(new THREE.Vector2(rBoca * 1.015, largo * 1.01));
  for (let i = pasos; i >= 0; i--) {
    const t = i / pasos;
    perfil.push(
      new THREE.Vector2(
        Math.max(0.001, (rCuello + (rBoca - rCuello) * Math.pow(t, 3.2)) * 0.97),
        t * largo + largo * 0.012,
      ),
    );
  }
  return new THREE.LatheGeometry(perfil, lados).rotateX(Math.PI / 2);
}

/** Azar reproducible: el pueblo es igual en cada visita. */
export function azar(semilla: number) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export function ruido(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x: number, y: number, octavas = 4) {
  let r = 0;
  let amp = 0.5;
  for (let i = 0; i < octavas; i++) {
    r += amp * ruido(x, y);
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.2;
    amp *= 0.5;
  }
  return r;
}

/** Altura de los ojos: ahí se cierra el párpado. */
export const OJO_Y = 1.652;

/** Uniformes compartidos por toda la escena. */
export const uniformes = {
  uNoche: { value: 0 },
  /** Posición musical, en negras con puntillo. Mueve la marcha. */
  uPulso: { value: 0 },
};

/**
 * Un solo material para pueblo, músicos e instrumentos. Lee `aDatos` por vértice
 * y, en las mallas instanciadas, uniforme (`aTela`), piel (`aPiel`) y marcha (`aMarcha`).
 *
 * Solo dibuja las caras de afuera: las láminas llevan `doble`. En el celular, lo que no
 * es gente usa una luz más barata; ocupa casi toda la pantalla y no se le nota.
 */
export function crearMaterial(instanciado: boolean, plano = false): THREE.Material {
  const base = { vertexColors: true, flatShading: plano };
  const m =
    ajustes.ligero && !instanciado
      ? new THREE.MeshLambertMaterial(base)
      : new THREE.MeshStandardMaterial({ ...base, roughness: 0.82, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNoche = uniformes.uNoche;
    s.uniforms.uPulso = uniformes.uPulso;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec4 aDatos;
        varying float vBrillo; varying float vLuz;
        ${
          instanciado
            ? 'attribute vec3 aTela; attribute vec3 aPiel; attribute vec2 aMarcha; uniform float uPulso;'
            : ''
        }`,
      )
      .replace(
        '#include <color_vertex>',
        `#include <color_vertex>
        vBrillo = aDatos.x; vLuz = aDatos.z;
        ${
          instanciado
            ? `if (aDatos.y > 1.5) vColor.rgb = aPiel; else if (aDatos.y > 0.5) vColor.rgb = aTela * vColor.rgb;`
            : ''
        }`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        ${
          instanciado
            ? `const float OJO_Y = ${OJO_Y.toFixed(4)};
        float fase = uPulso * 3.14159265 + aMarcha.x;
        if (aDatos.w > 0.5 && aDatos.w < 2.5) {
          float lado = aDatos.w < 1.5 ? 1.0 : -1.0;
          float ang = sin(fase) * 0.55 * lado * aMarcha.y;
          // La rodilla se dobla cuando la pierna pasa adelante.
          if (transformed.y < 0.47) {
            float rod = max(0.0, cos(fase) * lado) * 0.95 * aMarcha.y;
            vec2 q = vec2(transformed.y - 0.47, transformed.z);
            transformed.y = 0.47 + q.x * cos(rod) + q.y * sin(rod);
            transformed.z = q.y * cos(rod) + q.x * sin(rod);
          }
          float y = transformed.y - 0.86;
          float z = transformed.z;
          transformed.y = 0.86 + y * cos(ang) + z * sin(ang);
          transformed.z = z * cos(ang) - y * sin(ang);
        } else {
          float w = aDatos.w;
          if (w > 3.5 && w < 5.5) {
            float lado = w < 4.5 ? 1.0 : -1.0;
            float alto = max(0.0, transformed.y - 1.3);
            transformed.x += sin(fase + lado * 0.5) * alto * 0.3;
            transformed.y += abs(sin(fase)) * alto * 0.12;
          } else if (w > 5.5 && w < 7.5) {
            float turno = w < 6.5 ? 0.0 : 3.14159265;
            transformed.y += max(0.0, sin(fase * 2.0 + turno)) * 0.13 * smoothstep(0.08, 0.42, transformed.z);
          } else if (w > 7.5 && w < 8.5) {
            transformed.x += sign(transformed.x) * (0.5 + 0.5 * cos(fase * 2.0)) * 0.11 * smoothstep(0.08, 0.42, transformed.z);
          } else if (w > 8.5 && w < 9.5) {
            float ojo = fract(uPulso * 0.17 + float(gl_InstanceID) * 0.618);
            transformed.y = mix(transformed.y, OJO_Y, 0.88 * step(0.965, ojo) * step(0.001, uPulso));
          } else if (w > 9.5) {
            float l = transformed.x - 0.3;
            transformed.z += sin(l * 7.0 - uPulso * 5.0 + aMarcha.x) * 0.13 * l;
            transformed.y += sin(l * 5.0 - uPulso * 4.0) * 0.05 * l;
          }
          float vaiven = sin(fase) * 0.045;
          transformed.x += vaiven * (transformed.y - 0.2);
          transformed.y += abs(cos(fase)) * 0.045 * (0.4 + aMarcha.y);
          if (w > 2.5 && w < 3.5) {
            float onda = (0.95 - transformed.y) * 0.22;
            float a = atan(transformed.z, transformed.x);
            transformed.y += sin(a * 5.0 + fase * 2.0) * onda * 0.55;
          }
        }`
            : ''
        }`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vBrillo; varying float vLuz; uniform float uNoche;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.24, vBrillo);`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        metalnessFactor = vBrillo * 0.92;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vLuz * uNoche * 1.5;
        ${
          instanciado
            ? `// Contraluz suave: despega a la gente del fondo.
        float borde = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 3.0);
        totalEmissiveRadiance += (diffuseColor.rgb * 0.5 + vec3(0.12, 0.1, 0.08)) * borde * (0.55 + uNoche * 0.35);`
            : ''
        }`,
      );
  };
  m.customProgramCacheKey = () => `samaniego-${instanciado}-${plano}`;
  return m;
}

/** Textura de texto para letreros y parches de bombo. */
export function lienzo(
  ancho: number,
  alto: number,
  dibujar: (c: CanvasRenderingContext2D, w: number, h: number) => void,
) {
  const el = document.createElement('canvas');
  el.width = ancho;
  el.height = alto;
  dibujar(el.getContext('2d')!, ancho, alto);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Sol de los Pastos: estrella de ocho puntas de la iconografía andina de Nariño. */
export function dibujarSol(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r * 0.56 : r;
    c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
}
