import * as THREE from 'three';
import { Gente, type Persona, type Tipo } from './musicos';
import { azar, crearMaterial, dibujarSol, fbm, lienzo, mover, pieza, ruido, tubo, unir } from './util';

const caja = (a: number, h: number, f: number) => new THREE.BoxGeometry(a, h, f);
const cil = (r1: number, r2: number, h: number, l = 10) => new THREE.CylinderGeometry(r1, r2, h, l);

/** Valle con cordillera alrededor. `claro` es el radio plano del centro. */
export function crearValle(semilla: number, claro: number, lado = 760, seg = 190, alto = 74) {
  const g = new THREE.PlaneGeometry(lado, lado, seg, seg).rotateX(-Math.PI / 2).toNonIndexed();
  const pos = g.attributes.position as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  const alturas = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z * 0.8);
    const t = THREE.MathUtils.smoothstep(r, claro, claro + 235);
    const crestas = 1 - Math.abs(fbm(x * 0.0085 + semilla, z * 0.0085, 5) * 2.1 - 1);
    const y = t * (14 + crestas * alto) + t * fbm(x * 0.045 + semilla, z * 0.045, 4) * 17 - 0.06;
    pos.setY(i, y);
    alturas[i] = y;
  }
  const c = new THREE.Color();
  const cultivos = ['#7fae3a', '#94b944', '#5f9a3b', '#b3bf4e', '#4f8c3e', '#8a9a45'];
  const bosque = new THREE.Color('#1f5a38');
  const cumbre = new THREE.Color('#2f6b52');
  for (let i = 0; i < pos.count; i += 3) {
    const x = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
    const z = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
    const y = (alturas[i] + alturas[i + 1] + alturas[i + 2]) / 3;
    // Retazos de cultivo en las laderas bajas, monte arriba.
    const lote = Math.floor(ruido(Math.floor(x / 13) + semilla, Math.floor(z / 11)) * cultivos.length);
    c.set(cultivos[Math.min(lote, cultivos.length - 1)]);
    const monte = THREE.MathUtils.smoothstep(y + ruido(x * 0.06, z * 0.06) * 26, 26, 40);
    c.lerp(bosque, monte).lerp(cumbre, THREE.MathUtils.smoothstep(y, 60, 105));
    c.offsetHSL(0, 0, (ruido(x * 0.4, z * 0.4) - 0.5) * 0.07);
    for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  m.receiveShadow = true;
  return m;
}

/** Torre y nave de la parroquia: piedra gris abajo, ladrillo arriba y aguja con cruz. */
function iglesia(): THREE.BufferGeometry {
  const PIEDRA = '#a59c8d';
  const PIEDRA2 = '#857c70';
  const LADRILLO = '#b87a5c';
  const LADRILLO2 = '#8a5140';
  const p: THREE.BufferGeometry[] = [];
  // Hiladas alternas para que piedra y ladrillo no se vean lisos.
  const hiladas = (ancho: number, y0: number, alto: number, n: number, a: string, b: string) => {
    for (let i = 0; i < n; i++) {
      const w = ancho + (i % 2 ? 0 : 0.05);
      p.push(pieza(caja(w, alto / n, w), i % 2 ? a : b, [0, y0 + (i + 0.5) * (alto / n), 0]));
    }
  };
  hiladas(6, 0, 11, 18, PIEDRA, '#b1a899');
  p.push(pieza(caja(6.7, 0.35, 6.7), LADRILLO2, [0, 11.1, 0]), pieza(caja(7.1, 0.3, 7.1), PIEDRA2, [0, 11.4, 0]));
  hiladas(5.8, 11.5, 3.2, 8, LADRILLO, '#a96c50');
  p.push(pieza(caja(6.5, 0.35, 6.5), LADRILLO2, [0, 14.8, 0]), pieza(caja(6.9, 0.28, 6.9), PIEDRA2, [0, 15.1, 0]));
  hiladas(5.2, 15.2, 5.4, 12, '#c58a6b', LADRILLO);
  // Arquillos bajo la cornisa y vano del campanario, en las cuatro caras.
  for (let k = 0; k < 4; k++) {
    const cara: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 6; i++) {
      cara.push(pieza(new THREE.TorusGeometry(0.4, 0.09, 5, 10, Math.PI), PIEDRA2, [-2.4 + i * 0.96, 9.9, 3.04]));
      if (i < 5) cara.push(pieza(new THREE.TorusGeometry(0.36, 0.08, 5, 8, Math.PI), LADRILLO2, [-1.8 + i * 0.9, 20, 2.63]));
    }
    cara.push(
      pieza(caja(1.5, 2.2, 0.12), '#2a1d1c', [0, 17.2, 2.6]),
      pieza(new THREE.CircleGeometry(0.75, 18), '#2a1d1c', [0, 18.3, 2.67]),
      pieza(new THREE.TorusGeometry(0.85, 0.12, 6, 18, Math.PI), LADRILLO2, [0, 18.3, 2.66]),
      pieza(caja(0.9, 1.2, 0.1), '#ffcf70', [0, 17, 2.62], [0, 0, 0], { luz: 0.8 }),
      // Frontón
      pieza(new THREE.CylinderGeometry(0.01, 3.1, 1.7, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.16), LADRILLO, [0, 21.4, 2.3]),
    );
    p.push(...cara.map((g) => g.rotateY((k * Math.PI) / 2)));
  }
  p.push(
    pieza(caja(5.7, 0.25, 5.7), PIEDRA2, [0, 20.65, 0]),
    pieza(new THREE.ConeGeometry(3.6, 2.2, 4).rotateY(Math.PI / 4), '#8d5b45', [0, 21.8, 0]),
    pieza(new THREE.ConeGeometry(1.35, 4.6, 12), '#8d989a', [0, 24, 0]),
    pieza(caja(0.12, 1.5, 0.12), '#d9dcd8', [0, 26.9, 0]),
    pieza(caja(0.8, 0.12, 0.12), '#d9dcd8', [0, 27.1, 0]),
    // Rosetón
    pieza(new THREE.CircleGeometry(1.05, 28), '#3a5c74', [0, 6.6, 3.05], [0, 0, 0], { luz: 0.9 }),
    pieza(new THREE.TorusGeometry(1.15, 0.17, 8, 28), PIEDRA2, [0, 6.6, 3.06]),
    pieza(caja(2.1, 0.07, 0.08), '#e9e4d6', [0, 6.6, 3.1]),
    pieza(caja(0.07, 2.1, 0.08), '#e9e4d6', [0, 6.6, 3.1]),
    // Portada en arco
    pieza(caja(2.4, 2.5, 0.2), '#4a2c1f', [0, 1.25, 3.02]),
    pieza(new THREE.CircleGeometry(1.2, 20, 0, Math.PI), '#4a2c1f', [0, 2.5, 3.13]),
    pieza(new THREE.TorusGeometry(1.35, 0.17, 6, 20, Math.PI), '#d8d0bf', [0, 2.5, 3.1]),
    pieza(new THREE.TorusGeometry(1.7, 0.14, 6, 20, Math.PI), PIEDRA2, [0, 2.5, 3.08]),
  );
  // Nave detrás de la torre.
  p.push(
    pieza(caja(11, 9.5, 26), LADRILLO, [1.5, 4.75, -15]),
    pieza(caja(11.3, 0.4, 26.3), PIEDRA2, [1.5, 9.5, -15]),
    pieza(new THREE.CylinderGeometry(6.9, 6.9, 26.6, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI).scale(1, 0.55, 1), '#8d4a36', [1.5, 11.3, -15]),
  );
  for (let i = 0; i < 6; i++) {
    for (const x of [-4.05, 7.05]) {
      p.push(
        pieza(caja(0.12, 3, 1.1), '#ffd27a', [x, 6, -5 - i * 4], [0, 0, 0], { luz: 0.55 }),
        pieza(caja(0.5, 9, 0.7), PIEDRA, [x, 4.5, -3 - i * 4]),
      );
    }
  }
  return unir(p);
}

const FACHADAS = ['#f4ede0', '#e8b23a', '#3f8f8a', '#d9653f', '#7fb4c9', '#efe3c4', '#b7cf7d', '#c94f5d', '#f7f3ea', '#5a7fb8', '#e7a9a0'];
const MADERAS = ['#5b3222', '#1e5a4e', '#7a2230', '#27426b', '#3b2a22'];

/** Casa de frente hacia +z, con la fachada en z = 0. */
function casa(r: () => number, ancho: number, pisos: number): THREE.BufferGeometry[] {
  const p: THREE.BufferGeometry[] = [];
  const h = pisos * 2.9;
  const fondo = 8;
  const color = FACHADAS[Math.floor(r() * FACHADAS.length)];
  const madera = MADERAS[Math.floor(r() * MADERAS.length)];
  p.push(
    pieza(caja(ancho, h, fondo), color, [0, h / 2, -fondo / 2]),
    pieza(caja(ancho, 0.7, 0.08), madera, [0, 0.35, 0.03]),
  );
  if (r() < 0.6) {
    // Teja de barro a dos aguas, con alero sobre el andén.
    const t = 0.42;
    p.push(
      pieza(caja(ancho + 0.3, 0.16, fondo / 2 + 1), '#a8502f', [0, h + 0.75, -fondo / 4 + 0.35], [t, 0, 0]),
      pieza(caja(ancho + 0.3, 0.16, fondo / 2 + 0.6), '#944428', [0, h + 0.8, -fondo * 0.75 - 0.1], [-t, 0, 0]),
    );
    for (let i = 0; i < ancho / 0.55; i++) {
      p.push(pieza(caja(0.14, 0.1, fondo / 2 + 1), '#bb6238', [-ancho / 2 + 0.2 + i * 0.55, h + 0.85, -fondo / 4 + 0.35], [t, 0, 0]));
    }
  } else {
    p.push(pieza(caja(ancho + 0.1, 0.5, 0.25), '#f1ece0', [0, h + 0.2, 0]), pieza(caja(ancho + 0.3, 0.12, 0.5), madera, [0, h + 0.46, 0.05]));
  }
  const n = Math.max(2, Math.round(ancho / 2.1));
  const puerta = Math.floor(r() * n);
  for (let piso = 0; piso < pisos; piso++) {
    for (let i = 0; i < n; i++) {
      const x = -ancho / 2 + (i + 0.5) * (ancho / n);
      const y = piso * 2.9;
      if (piso === 0 && i === puerta) {
        p.push(pieza(caja(1.25, 2.3, 0.1), '#f7f2e6', [x, 1.15, 0.04]), pieza(caja(1, 2.15, 0.14), madera, [x, 1.08, 0.05]));
        continue;
      }
      if (piso === 0 && r() < 0.35) {
        // Local con toldo.
        const toldo = ['#d8303f', '#2456c9', '#f0b429', '#1f8a5b'][Math.floor(r() * 4)];
        p.push(
          pieza(caja(1.6, 2.1, 0.1), '#ffdf9a', [x, 1.05, 0.03], [0, 0, 0], { luz: 1 }),
          pieza(caja(1.9, 0.07, 1.1), toldo, [x, 2.35, 0.5], [0.32, 0, 0]),
        );
        continue;
      }
      const prende = r() < 0.6 ? 0.9 : 0.05;
      p.push(
        pieza(caja(1.05, 1.35, 0.08), '#f7f2e6', [x, y + 1.65, 0.03]),
        pieza(caja(0.82, 1.12, 0.1), prende > 0.5 ? '#8a7d68' : '#33475a', [x, y + 1.65, 0.05], [0, 0, 0], { luz: prende * 2 }),
        pieza(caja(0.05, 1.12, 0.12), '#f7f2e6', [x, y + 1.65, 0.06]),
      );
    }
    if (piso > 0 && r() < 0.65) {
      const y = piso * 2.9;
      p.push(pieza(caja(ancho * 0.86, 0.12, 0.9), madera, [0, y + 0.3, 0.45]), pieza(caja(ancho * 0.86, 0.07, 0.07), madera, [0, y + 1.15, 0.86]));
      for (let i = 0; i <= ancho * 2.2; i++) {
        p.push(pieza(caja(0.05, 0.85, 0.05), madera, [-ancho * 0.43 + (i * ancho * 0.86) / Math.floor(ancho * 2.2 + 1), y + 0.72, 0.86]));
      }
    }
  }
  return p;
}

/** Fila de casas a lo largo de un segmento, mirando hacia `giro`. */
function cuadra(r: () => number, x0: number, z0: number, largo: number, dir: 'x' | 'z', giro: number) {
  const p: THREE.BufferGeometry[] = [];
  let a = 0;
  while (a < largo) {
    const ancho = 4.6 + r() * 3.4;
    const pisos = 1 + Math.floor(r() * 2.7);
    const g = unir(casa(r, ancho, pisos));
    const c = a + ancho / 2;
    p.push(mover(g, dir === 'x' ? x0 + c : x0, 0, dir === 'z' ? z0 + c : z0, giro));
    a += ancho;
  }
  return p;
}

function arbol(r: () => number, alto: number) {
  const p = [pieza(cil(0.13, 0.24, alto * 0.5, 6), '#5d4330', [0, alto * 0.25, 0])];
  const verdes = ['#2f7a3c', '#3d8f42', '#236434', '#57a048'];
  for (let i = 0; i < 6; i++) {
    const a = r() * Math.PI * 2;
    const d = r() * alto * 0.24;
    p.push(
      pieza(new THREE.IcosahedronGeometry(alto * (0.17 + r() * 0.11), 1), verdes[i % 4], [Math.cos(a) * d, alto * (0.55 + r() * 0.32), Math.sin(a) * d]),
    );
  }
  return p;
}

/** Hilo de banderines (y bombillos) entre dos puntos. */
export function guirnalda(a: THREE.Vector3, b: THREE.Vector3, caida: number, luces = false) {
  const p: THREE.BufferGeometry[] = [];
  const colores = ['#ffc62e', '#f0327c', '#2b46d6', '#fbf8ec', '#19a06b', '#e5352f'];
  const n = Math.max(6, Math.round(a.distanceTo(b) / (luces ? 1 : 0.55)));
  const ang = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2;
  const v = new THREE.Vector3();
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    v.lerpVectors(a, b, t);
    v.y -= Math.sin(t * Math.PI) * caida;
    pts.push([v.x, v.y, v.z]);
    if (i === n) break;
    if (luces) p.push(pieza(new THREE.SphereGeometry(0.1, 7, 5), '#ffd98a', [v.x, v.y - 0.12, v.z], [0, 0, 0], { luz: 2.2 }));
    else p.push(pieza(new THREE.CircleGeometry(0.27, 3, -Math.PI / 2).scale(0.8, 1.1, 1), colores[i % 6], [v.x, v.y - 0.16, v.z], [0, ang, 0]));
  }
  p.push(pieza(tubo(pts, [0.014, 0.014], n, 3), '#3a3a40'));
  return p;
}

/** Tarima con techo de carpa, torres de luces y pendón. */
function tarima() {
  const p: THREE.BufferGeometry[] = [
    pieza(caja(15, 1.1, 9), '#20242f', [0, 0.55, 0]),
    pieza(caja(15.2, 0.1, 9.2), '#8a5a35', [0, 1.13, 0]),
    pieza(caja(15, 6.6, 0.15), '#17264f', [0, 4.4, -4.4]),
  ];
  for (let i = 0; i < 3; i++) p.push(pieza(caja(4, 0.36 * (3 - i), 0.45), '#8a5a35', [0, 0.18 * (3 - i), 4.75 + i * 0.45]));
  for (const x of [-7.6, 7.6]) {
    for (const z of [-4.2, 4.2]) {
      p.push(pieza(caja(0.34, 8.2, 0.34), '#b9c0c9', [x, 4.1, z], [0, 0, 0], { brillo: 0.6 }));
    }
    p.push(pieza(caja(0.3, 0.3, 8.6), '#b9c0c9', [x, 8.1, 0], [0, 0, 0], { brillo: 0.6 }));
    for (let i = 0; i < 4; i++) p.push(pieza(caja(1.1, 0.8, 0.8), '#15161c', [x * 1.17, 1.7 + i * 0.84, 3.7], [0.05 * i, 0, 0]));
  }
  for (const z of [-4.2, 4.2]) p.push(pieza(caja(15.4, 0.3, 0.3), '#b9c0c9', [0, 8.1, z], [0, 0, 0], { brillo: 0.6 }));
  p.push(pieza(new THREE.ConeGeometry(11.6, 3, 4).rotateY(Math.PI / 4).scale(1, 1, 0.62), '#f7f5ee', [0, 9.8, 0]));
  const col = ['#ffc62e', '#f0327c', '#58c7ff', '#ffc62e', '#8be36a', '#f0327c', '#58c7ff'];
  col.forEach((c, i) => p.push(pieza(cil(0.13, 0.24, 0.42, 10), c, [-6 + i * 2, 7.75, 4.1], [-0.5, 0, 0], { luz: 2.6 })));
  return p;
}

/** Escalones para la banda, sobre la tarima. */
function gradas() {
  return [0, 1, 2].map((i) => pieza(caja(12.5, 0.45 * (i + 1), 1.75), i % 2 ? '#27314f' : '#1d2540', [0, 1.18 + 0.225 * (i + 1), 0.1 - i * 1.75]));
}

/** La paloma de bronce del parque, con el Sol de los Pastos en el pecho. */
function paloma() {
  const BR = '#9a6a34';
  const m = { brillo: 0.85 };
  const p = [
    pieza(cil(1.5, 1.9, 1.3, 8), '#b9b0a0', [0, 0.65, 0]),
    pieza(new THREE.SphereGeometry(0.75, 16, 12).scale(0.85, 1.35, 0.9), BR, [0, 2.6, 0], [0.35, 0, 0], m),
    pieza(new THREE.SphereGeometry(0.38, 14, 10), BR, [0, 3.75, 0.35], [0, 0, 0], m),
    pieza(new THREE.ConeGeometry(0.1, 0.35, 6), '#d8a24a', [0, 3.72, 0.82], [Math.PI / 2, 0, 0], m),
    pieza(cil(0.36, 0.36, 0.07, 8), '#ffcf52', [0, 2.95, 0.72], [Math.PI / 2 - 0.3, 0, 0], { brillo: 1 }),
  ];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const a = 0.25 + i * 0.13;
      const l = 2.6 - i * 0.13;
      p.push(pieza(new THREE.SphereGeometry(0.5, 8, 6).scale(0.16, l, 0.07), i % 2 ? BR : '#b07d40', [s * (0.55 + Math.sin(a) * l * 0.42), 2.9 + Math.cos(a) * l * 0.42, -0.2 - i * 0.03], [0, 0, -s * a], m));
    }
  }
  return p;
}

function puesto(color: string) {
  return [
    pieza(new THREE.ConeGeometry(1.7, 0.75, 8), color, [0, 2.6, 0]),
    pieza(cil(0.04, 0.04, 2.5, 5), '#e9e6dc', [0, 1.25, 0]),
    pieza(caja(1.7, 0.85, 0.8), '#f3ead2', [0, 0.45, 0]),
    ...[0, 1, 2, 3].map((i) => pieza(cil(0.15, 0.12, 0.2, 9), ['#c23b3b', '#e9a23b', '#7a3b1e', '#f0d9a8'][i], [-0.6 + i * 0.4, 0.98, 0])),
  ];
}

export const UNIFORMES = ['#8e1d33', '#1f3f8f', '#f3f1ea', '#1f7a55', '#d98a1f', '#4a2a6e', '#c22f3d', '#2a2d3a'];
export const RUTA = { x: 31, desde: 96, hasta: -30 };

export interface Pueblo {
  grupo: THREE.Group;
  desfile: Gente;
  banda: Gente;
  danza: Gente;
  /** Dibuja solo a quienes se alcanzan a ver desde el capítulo `p`. */
  mostrar(p: number): void;
  /** Avanza desfile y danza; `t` en segundos, `pulso` en tiempos. */
  animar(t: number, dt: number, pulso: number, reducido: boolean): void;
}

/** Puestos de la banda en tarima, por sección. */
export const TARIMA = { x: 6, z: -15 };

export function crearPueblo(ligero: boolean): Pueblo {
  const r = azar(1983);
  const grupo = new THREE.Group();
  const material = crearMaterial(false);
  const estatico: THREE.BufferGeometry[] = [];

  estatico.push(mover(iglesia(), -13, 0, -31));
  const palo = unir(paloma());
  estatico.push(mover(palo, -15, 0, 4, 0.7));
  const escenario = unir([...tarima(), ...gradas()]);
  estatico.push(mover(escenario, TARIMA.x, 0, TARIMA.z));

  // Casas: costado occidental, sur de la plaza y las dos aceras de la calle del desfile.
  estatico.push(
    ...cuadra(r, -29, -14, 46, 'z', Math.PI / 2),
    ...cuadra(r, -29, 33, 52, 'x', Math.PI),
    ...cuadra(r, 38, -52, 164, 'z', -Math.PI / 2),
    ...cuadra(r, 24, 42, 66, 'z', Math.PI / 2),
    ...cuadra(r, 3, -46, 21, 'x', 0),
  );
  if (!ligero) estatico.push(...cuadra(r, -62, 58, 80, 'x', 0), ...cuadra(r, 56, -40, 110, 'z', Math.PI / 2));

  // Calle, andenes y plaza.
  estatico.push(
    pieza(caja(9, 0.08, 190), '#5b5c63', [RUTA.x, 0, 20]),
    pieza(caja(2, 0.24, 190), '#b7b0a3', [25.5, 0.02, 20]),
    pieza(caja(2.6, 0.24, 190), '#b7b0a3', [36.8, 0.02, 20]),
    pieza(caja(58, 0.1, 8), '#66676d', [-4, -0.01, 29]),
  );
  for (let i = 0; i < 28; i++) estatico.push(pieza(caja(0.16, 0.02, 2.4), '#e9c94d', [RUTA.x, 0.05, -60 + i * 6]));

  // Gradería amarilla alrededor de la plaza (como en el parque real) y árboles.
  for (let i = 0; i < 3; i++) {
    estatico.push(pieza(caja(1, 0.45 * (3 - i), 26), i % 2 ? '#f4f0e4' : '#eab72c', [-23.5 + i, 0.22 * (3 - i), 8]));
  }
  const sitios: [number, number, number][] = [
    [-20, -18, 8], [-24, -14, 6.5], [21, 18, 7], [20.5, 4, 6], [-19, 22, 7.5], [-6, 23, 5.5], [9, 23.5, 6.5], [21, -9, 6.2], [-25, -29, 8.5], [-3, -40, 7],
  ];
  for (const [x, z, h] of sitios) estatico.push(...arbol(r, h).map((g) => mover(g, x, 0, z)));
  for (let i = 0; i < (ligero ? 26 : 70); i++) {
    const a = r() * Math.PI * 2;
    const d = 108 + r() * 34;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (Math.abs(x - RUTA.x) < 16) continue;
    estatico.push(...arbol(r, 5 + r() * 5).map((g) => mover(g, x, 0, z)));
  }

  const toldos = ['#d8303f', '#2456c9', '#ef7f9b', '#1f8a5b', '#f0b429'];
  for (let i = 0; i < 5; i++) estatico.push(...puesto(toldos[i]).map((g) => mover(g, -17 + i * 6.2, 0, 26.2)));

  // Guirnaldas: banderines en la calle y bombillos sobre la plaza.
  const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  for (let z = -22; z < 94; z += ligero ? 14 : 9) {
    estatico.push(...guirnalda(P(24.6, 5.8 + r(), z), P(37.6, 5.8 + r(), z + 2), 0.9));
  }
  for (const [a, b] of [[-20, -8], [-20, 6], [-20, 18]]) {
    estatico.push(...guirnalda(P(a, 7.5, b), P(22, 7.5, b - 3), 1.7, true));
  }
  for (const x of [-20, 22]) for (const z of x < 0 ? [-8, 6, 18] : [-11, 3, 15]) {
    estatico.push(pieza(cil(0.08, 0.1, 7.6, 6), '#2b2c33', [x, 3.8, z]), pieza(new THREE.SphereGeometry(0.28, 10, 8), '#ffe1a0', [x, 7.7, z], [0, 0, 0], { luz: 2.4 }));
  }

  const malla = new THREE.Mesh(unir(estatico), material);
  malla.castShadow = true;
  malla.receiveShadow = true;
  grupo.add(malla);

  // Piso de la plaza con el Sol de los Pastos.
  const piso = new THREE.Mesh(
    new THREE.PlaneGeometry(52, 50).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      roughness: 0.95,
      map: lienzo(ligero ? 1024 : 2048, ligero ? 1024 : 2048, (c, real) => {
        const w = 1024;
        c.scale(real / w, real / w);
        c.fillStyle = '#cbb999';
        c.fillRect(0, 0, w, w);
        for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) {
          c.fillStyle = `rgba(${(i + j) % 2 ? '120,84,54' : '255,250,235'},${0.05 + r() * 0.12})`;
          c.fillRect(i * 16, j * 16, 15, 15);
        }
        const anillos: [number, string][] = [[330, '#a34a30'], [305, '#e6d6b5'], [285, '#c98a2b'], [205, '#a34a30'], [150, '#f0dfb8']];
        for (const [rad, col] of anillos) {
          c.fillStyle = col;
          dibujarSol(c, w * 0.52, w * 0.58, rad);
          c.fill();
        }
        c.fillStyle = '#a34a30';
        c.fillRect(w * 0.52 - 42, w * 0.58 - 42, 84, 84);
        c.fillStyle = '#e8b23a';
        c.fillRect(w * 0.52 - 22, w * 0.58 - 22, 44, 44);
      }),
    }),
  );
  piso.position.set(-3, 0.03, 0);
  piso.receiveShadow = true;
  grupo.add(piso);

  // Pendón de la tarima.
  const pendon = new THREE.Mesh(
    new THREE.PlaneGeometry(13.6, 4.6),
    new THREE.MeshBasicMaterial({
      map: lienzo(1360, 460, (c, w, h) => {
        c.fillStyle = '#17264f';
        c.fillRect(0, 0, w, h);
        c.fillStyle = '#213871';
        dibujarSol(c, w / 2, h * 0.3, 420);
        c.fill();
        c.fillStyle = '#2b4891';
        dibujarSol(c, w / 2, h * 0.3, 260);
        c.fill();
        c.fillStyle = '#fbf8ec';
        c.textAlign = 'center';
        c.font = '800 92px "Anybody Variable", sans-serif';
        c.fillText('CONCURSO DE BANDAS', w / 2, h * 0.24);
        c.fillStyle = '#ffc62e';
        c.font = '900 104px "Anybody Variable", sans-serif';
        c.fillText('SAMANIEGO', w / 2, h * 0.24 + 100);
      }),
    }),
  );
  pendon.position.set(TARIMA.x, 5.35, TARIMA.z - 4.3);
  grupo.add(pendon);

  const valle = crearValle(4.7, 104, 760, ligero ? 84 : 190);
  grupo.add(valle);

  // --- Gente -----------------------------------------------------------------
  const enCalle: Persona[] = [];
  const enPlaza: Persona[] = [];
  let publico = enCalle;
  const colores = ['#e04a3f', '#f4efe2', '#3566c4', '#f0b429', '#2f8f6b', '#e58aa8', '#6f7f95', '#a3c25c'];
  const cualquiera = (): Tipo => {
    const k = r();
    return k < 0.4 ? 'publica' : k < 0.74 ? 'publico' : k < 0.93 ? 'ruana' : 'bandera';
  };
  const lanas = ['#8a3b2c', '#5a4a3f', '#7d7f86', '#2f5a4a', '#a8763f'];
  const suma = (x: number, z: number, giro: number) => {
    const tipo = cualquiera();
    publico.push({ tipo, x, z, giro: giro + (r() - 0.5) * 0.7, color: tipo === 'ruana' ? lanas[Math.floor(r() * 5)] : colores[Math.floor(r() * 8)], escala: 0.78 + r() * 0.26, fase: r() * 6, y: 0.05 });
  };
  const paso = ligero ? 2.6 : 1.35;
  for (let z = -24; z < 92; z += paso) {
    if (r() < 0.8) suma(25.4 + r() * 0.9, z, Math.PI / 2);
    if (r() < 0.8) suma(36.2 + r() * 0.8, z + 0.5, -Math.PI / 2);
  }
  publico = enPlaza;
  for (let i = 0; i < (ligero ? 40 : 120); i++) {
    suma(TARIMA.x + (r() - 0.5) * 24, TARIMA.z + 9.5 + Math.pow(r(), 1.4) * 7, Math.PI);
  }
  for (let i = 0; i < 9; i++) suma(-19 + i * 3.4, 24.6 + r(), 0);
  const calle = new Gente(enCalle, !ligero, 'bajo');
  const plaza = new Gente(enPlaza, !ligero, 'bajo');
  grupo.add(calle.grupo, plaza.grupo);

  // Desfile: bloques de banda por filas, cada uno con su uniforme.
  const filas: Tipo[][] = [
    ['director'],
    ['flauta', 'clarinete', 'clarinete', 'flauta'],
    ['clarinete', 'saxofon', 'saxofon', 'clarinete'],
    ['trompeta', 'trompeta', 'trombon', 'trombon'],
    ['redoblante', 'platillos', 'bombo', 'redoblante'],
    ['sousafon', 'sousafon'],
  ];
  const marchantes: Persona[] = [];
  const bloques = ligero ? 3 : 5;
  const largoBloque = 21;
  for (let b = 0; b < bloques; b++) {
    filas.forEach((fila, f) =>
      fila.forEach((tipo, k) => {
        marchantes.push({
          tipo,
          x: RUTA.x + (k - (fila.length - 1) / 2) * 1.75,
          z: RUTA.desde - b * largoBloque - f * -2.3 - (ligero ? 35 : 14),
          y: 0.05,
          giro: Math.PI,
          color: UNIFORMES[b % UNIFORMES.length],
          anda: 1,
          fase: 0,
          escala: b === 1 ? 0.82 : 1,
        });
      }),
    );
  }
  const desfile = new Gente(marchantes, !ligero, ligero ? 'medio' : 'alto');
  grupo.add(desfile.grupo);

  // Banda en tarima.
  const enTarima: Persona[] = [];
  const fila = (tipos: Tipo[], z: number, y: number, ancho: number) =>
    tipos.forEach((tipo, i) => {
      const x = (i - (tipos.length - 1) / 2) * (ancho / Math.max(1, tipos.length - 1));
      enTarima.push({ tipo, x: TARIMA.x + x, y, z: TARIMA.z + z, giro: -x * 0.035, color: '#8e1d33', fase: (i % 2) * 0.4 });
    });
  fila(['flauta', 'flauta', 'clarinete', 'clarinete', 'clarinete', 'clarinete'], 2.4, 1.18, 10);
  fila(['saxofon', 'saxofon', 'saxofon', 'trombon', 'trombon', 'trombon'], 0.15, 1.63, 10.6);
  fila(['trompeta', 'trompeta', 'trompeta', 'trompeta', 'platillos', 'redoblante'], -1.6, 2.08, 10.8);
  fila(['sousafon', 'sousafon', 'sousafon', 'bombo'], -3.35, 2.53, 9.4);
  const banda = new Gente(enTarima, !ligero, ligero ? 'medio' : 'alto');
  grupo.add(banda.grupo);

  // Danza en el centro de la plaza: dos ruedas que giran en sentidos opuestos.
  const danzantes: Persona[] = [];
  const parejas = ligero ? 7 : 10;
  const TRAJES = ['#1f3fae', '#d21f5b', '#0f8a56', '#e2571e', '#6a2fa0'];
  for (let i = 0; i < parejas * 2; i++) danzantes.push({ tipo: i % 2 ? 'bailarin' : 'bailarina', x: 0, z: 0, y: 0.05, color: TRAJES[Math.floor(i / 2) % 5], anda: 0.55, fase: i });
  for (let i = 0; i < 6; i++) danzantes.push({ tipo: 'bailarina', x: 0, z: 0, y: 0.05, color: TRAJES[(i + 2) % 5], anda: 0.5, fase: i });
  const danza = new Gente(danzantes, !ligero, ligero ? 'medio' : 'alto');
  grupo.add(danza.grupo);

  return {
    grupo,
    desfile,
    banda,
    danza,
    mostrar(p) {
      const enLaCalle = Math.abs(p - 2) < 0.8;
      calle.grupo.visible = desfile.grupo.visible = enLaCalle;
      plaza.grupo.visible = banda.grupo.visible = Math.abs(p - 2) > 0.2;
      danza.grupo.visible = Math.abs(p - 4) < 0.85;
    },
    animar(_t, dt, pulso, reducido) {
      if (!reducido && desfile.grupo.visible) {
        const total = bloques * largoBloque + 21;
        for (const p of marchantes) {
          p.z -= dt * 1.15;
          if (p.z < RUTA.hasta) p.z += Math.max(total, RUTA.desde - RUTA.hasta);
        }
        desfile.actualizar();
      }
      if (!danza.grupo.visible) return;
      const n = parejas * 2;
      const g = pulso * 0.13;
      danzantes.forEach((p, i) => {
        const dentro = i >= n;
        const a = dentro ? -g * 1.6 + ((i - n) / 6) * Math.PI * 2 : g + (i / n) * Math.PI * 2;
        const radio = dentro ? 2.6 : 6.4 + Math.sin(pulso * 0.8 + (i % 2) * Math.PI) * 0.55;
        p.x = -3 + Math.cos(a) * radio;
        p.z = 5.5 + Math.sin(a) * radio;
        p.giro = p.tipo === 'bailarina' ? pulso * 0.8 + i : -a - Math.PI / 2;
      });
      danza.actualizar();
    },
  };
}
