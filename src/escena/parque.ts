import * as THREE from 'three';
import { guirnalda } from './pueblo';
import { crearMaterial, lienzo, mover, pieza, ruido, tubo, unir } from './util';

/**
 * Parque Sol Andino. La planta sale de OpenStreetMap: el parque mide unos 64 × 58 m,
 * +z es el noroccidente y +x el suroccidente. La iglesia queda al fondo (-z), corrida
 * a la izquierda, y el escenario redondo le da la cara.
 */
export const TARIMA = { x: 4, z: 9 };
/** De coordenadas de la tarima (público hacia +z) a las del pueblo. */
export const enTarima = (x: number, z: number): [number, number] => [TARIMA.x - x, TARIMA.z - z];
export const RONDA = { x: -17, z: -12 };

const OCRE = '#e3a53c';
const OCRE2 = '#f0bb58';
const CEMENTO = '#c2bcae';
const PIEDRA = '#a39d92';
const PIEDRA2 = '#7f796f';
const LADRILLO = '#bd7f60';
const LADRILLO2 = '#8a5140';

const caja = (a: number, h: number, f: number) => new THREE.BoxGeometry(a, h, f);
const cil = (r1: number, r2: number, h: number, l = 10) => new THREE.CylinderGeometry(r1, r2, h, l);
type G = THREE.BufferGeometry;

/** Parroquia San Nicolás de Bari: torre y fachada de piedra gris, campanario y nave de ladrillo. */
function iglesia(ligero: boolean): G {
  const t: G[] = [];
  const hiladas = (ancho: number, y0: number, alto: number, n: number, a: string, b: string) => {
    for (let i = 0; i < n; i++) {
      const w = ancho + (i % 2 ? 0 : 0.05);
      t.push(pieza(caja(w, alto / n, w), i % 2 ? a : b, [0, y0 + (i + 0.5) * (alto / n), 0]));
    }
  };
  hiladas(6, 0, 11, 20, PIEDRA, '#b1aba0');
  t.push(pieza(caja(6.7, 0.35, 6.7), LADRILLO2, [0, 11.1, 0]), pieza(caja(7.1, 0.3, 7.1), PIEDRA2, [0, 11.4, 0]));
  hiladas(5.8, 11.5, 3.2, 8, LADRILLO, '#ad7154');
  t.push(pieza(caja(6.5, 0.35, 6.5), LADRILLO2, [0, 14.8, 0]), pieza(caja(6.9, 0.28, 6.9), PIEDRA2, [0, 15.1, 0]));
  hiladas(5.2, 15.2, 5.4, 12, '#cb9172', LADRILLO);
  for (let k = 0; k < 4; k++) {
    const cara: G[] = [];
    for (let i = 0; i < 6; i++) {
      cara.push(pieza(new THREE.TorusGeometry(0.4, 0.09, 5, 10, Math.PI), PIEDRA2, [-2.4 + i * 0.96, 9.9, 3.04]));
      if (i < 5) cara.push(pieza(new THREE.TorusGeometry(0.36, 0.08, 5, 8, Math.PI), LADRILLO2, [-1.8 + i * 0.9, 20, 2.63]));
    }
    cara.push(
      // Recuadro de ladrillo entre las dos cornisas.
      pieza(caja(3.9, 1.5, 0.06), LADRILLO2, [0, 13.1, 2.92]),
      pieza(caja(3.6, 1.2, 0.08), LADRILLO, [0, 13.1, 2.93]),
      pieza(caja(1.5, 2.2, 0.12), '#2a1d1c', [0, 17.2, 2.6]),
      pieza(new THREE.CircleGeometry(0.75, 18), '#2a1d1c', [0, 18.3, 2.67]),
      pieza(new THREE.TorusGeometry(0.85, 0.12, 6, 18, Math.PI), LADRILLO2, [0, 18.3, 2.66]),
      pieza(caja(0.9, 1.2, 0.1), '#ffcf70', [0, 17, 2.62], [0, 0, 0], { luz: 0.8 }),
      pieza(new THREE.CylinderGeometry(0.01, 3.1, 1.7, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.16), LADRILLO, [0, 21.4, 2.3]),
    );
    // Esquinas de piedra labrada.
    for (let i = 0; i < 9; i++) cara.push(pieza(caja(i % 2 ? 0.9 : 0.6, 0.5, 0.08), '#8f897e', [-2.6, 0.6 + i * 1.12, 3.03]), pieza(caja(i % 2 ? 0.6 : 0.9, 0.5, 0.08), '#8f897e', [2.6, 0.6 + i * 1.12, 3.03]));
    t.push(...cara.map((g) => g.rotateY((k * Math.PI) / 2)));
  }
  t.push(
    pieza(caja(5.7, 0.25, 5.7), PIEDRA2, [0, 20.65, 0]),
    pieza(new THREE.ConeGeometry(3.6, 2.2, 4).rotateY(Math.PI / 4), '#8d5b45', [0, 21.8, 0]),
    pieza(new THREE.ConeGeometry(1.35, 4.6, 12), '#8d989a', [0, 24, 0]),
    pieza(caja(0.12, 1.5, 0.12), '#d9dcd8', [0, 26.9, 0]),
    pieza(caja(0.8, 0.12, 0.12), '#d9dcd8', [0, 27.1, 0]),
    // Vitral redondo.
    pieza(new THREE.CircleGeometry(1.05, 28), '#35617c', [0, 7.4, 3.05], [0, 0, 0], { luz: 0.9 }),
    pieza(new THREE.CircleGeometry(0.42, 12).scale(0.7, 1.5, 1), '#f2e9d2', [0, 7.35, 3.08], [0, 0, 0], { luz: 0.9 }),
    pieza(new THREE.CircleGeometry(1, 16, Math.PI, Math.PI).scale(1, 0.55, 1), '#4f9a5c', [0, 7, 3.07], [0, 0, 0], { luz: 0.9 }),
    pieza(new THREE.TorusGeometry(1.15, 0.17, 8, 28), PIEDRA2, [0, 7.4, 3.06]),
    pieza(caja(2.1, 0.05, 0.08), '#3a3a3a', [0, 7.4, 3.1]),
    pieza(caja(0.05, 2.1, 0.08), '#3a3a3a', [0, 7.4, 3.1]),
    // Portada con tres arcos y reja.
    pieza(caja(2.4, 2.5, 0.2), '#2b211d', [0, 1.25, 3.02]),
    pieza(new THREE.CircleGeometry(1.2, 20, 0, Math.PI), '#2b211d', [0, 2.5, 3.13]),
    ...[1.32, 1.58, 1.84].map((r, i) => pieza(new THREE.TorusGeometry(r, 0.14, 6, 20, Math.PI), i % 2 ? PIEDRA : '#c9c2b4', [0, 2.5, 3.12 - i * 0.02])),
  );
  for (let i = -4; i <= 4; i++) t.push(pieza(caja(0.05, 2.4 + Math.sqrt(1.3 - (i * 0.27) ** 2) * 0.9, 0.05), '#d8d6cf', [i * 0.27, 1.7, 3.17]));
  for (const x of [-1.6, 1.6]) t.push(pieza(cil(0.15, 0.17, 2.4, 8), '#c9c2b4', [x, 1.25, 3.15]));

  const p: G[] = [mover(unir(t), 0, 0, 0, 0, 1.25)];
  // Alas de la fachada, con portada y ventana redonda cada una.
  for (const s of [-1, 1]) {
    p.push(pieza(caja(9.4, 9.4, 1.2), '#aaa498', [s * 8.4, 4.7, 0.6]));
    for (let i = 0; i < (ligero ? 9 : 17); i++) p.push(pieza(caja(9.44, 0.06, 1.24), '#8b857a', [s * 8.4, 0.5 + i * (ligero ? 1 : 0.53), 0.6]));
    for (let i = 0; i < 7; i++) p.push(pieza(new THREE.TorusGeometry(0.42, 0.1, 5, 8, Math.PI), PIEDRA2, [s * 8.4 - 2.9 + i * 0.97, 8.2, 1.24]));
    p.push(
      pieza(caja(10, 0.5, 2), PIEDRA2, [s * 8.5, 9.55, 0.6]),
      pieza(caja(1, 9.4, 1.5), '#908a7f', [s * 12.7, 4.7, 0.6]),
      pieza(new THREE.CircleGeometry(0.85, 20), '#35617c', [s * 8.5, 6.4, 1.25], [0, 0, 0], { luz: 0.8 }),
      pieza(new THREE.TorusGeometry(0.95, 0.16, 6, 20), PIEDRA2, [s * 8.5, 6.4, 1.24]),
      pieza(caja(2.3, 2.3, 0.1), '#2f3b39', [s * 8.5, 1.15, 1.22]),
      pieza(new THREE.CircleGeometry(1.15, 16, 0, Math.PI), '#2f3b39', [s * 8.5, 2.3, 1.28]),
      pieza(new THREE.TorusGeometry(1.35, 0.2, 6, 16, Math.PI), PIEDRA2, [s * 8.5, 2.3, 1.25]),
      // Nave lateral con teja inclinada.
      pieza(caja(7.6, 9.2, 46), LADRILLO, [s * 9.2, 4.6, -23]),
      pieza(caja(8.3, 1.7, 45.6), LADRILLO, [s * 9.3, 9.45, -23], [0, 0, -s * 0.22]),
      pieza(caja(8.6, 0.3, 46.6), '#9c5038', [s * 9.3, 10.4, -23], [0, 0, -s * 0.22]),
    );
    for (let i = 0; i < 10; i++) {
      p.push(
        pieza(caja(0.14, 2.6, 1.1), '#ffd27a', [s * 13.03, 5.4, -4 - i * 4.4], [0, 0, 0], { luz: 0.5 }),
        pieza(caja(0.4, 9, 0.7), PIEDRA, [s * 13, 4.5, -1.8 - i * 4.4]),
        pieza(caja(0.14, 1.9, 0.9), '#ffd27a', [s * 5.63, 13.6, -6 - i * 4.2], [0, 0, 0], { luz: 0.5 }),
        pieza(caja(0.3, 5, 0.5), LADRILLO2, [s * 5.6, 13.5, -4 - i * 4.2]),
      );
    }
  }
  // Nave central, más alta.
  p.push(
    pieza(caja(11.2, 16.4, 44), '#c4876a', [0, 8.2, -25]),
    pieza(caja(11.9, 0.45, 44.5), PIEDRA2, [0, 16.5, -25]),
    pieza(cil(6.9, 6.9, 45, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).scale(1, 0.4, 1), '#94503a', [0, 17.9, -25]),
  );
  return unir(p);
}

/** Baranda de balaustres sobre un muro ocre, a lo largo de x. */
function baranda(x0: number, x1: number, y: number, z: number, paso: number): G[] {
  const c = (x0 + x1) / 2;
  const l = x1 - x0;
  const p = [pieza(caja(l, 0.14, 0.34), OCRE2, [c, y + 0.95, z]), pieza(caja(l, 0.16, 0.36), OCRE, [c, y + 0.1, z])];
  for (let x = x0 + paso / 2; x < x1; x += paso) p.push(pieza(cil(0.07, 0.11, 0.75, 6), '#cfd3d6', [x, y + 0.5, z]));
  for (const x of [x0, x1]) p.push(pieza(caja(0.5, 1.25, 0.5), OCRE, [x, y + 0.6, z]));
  return p;
}

/** Ficus podado en cúpula, sobre su matera: los que rodean el parque. */
function ficus(r: () => number, ligero: boolean): G {
  const ancho = 3.1 + r() * 0.8;
  const alto = 2.7 + r() * 0.7;
  const base = 2.4;
  const copa = new THREE.IcosahedronGeometry(1, ligero ? 5 : 9);
  const pos = copa.attributes.position as THREE.BufferAttribute;
  const s = r() * 50;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = 0.9 + ruido(v.x * 3.4 + s, v.y * 3.4 + v.z * 2.9 + s) * 0.14 + ruido(v.x * 13 + s, v.z * 13 + v.y * 11) * 0.15;
    // Panza ancha abajo y corte casi plano, como lo dejan las tijeras.
    const y = v.y < -0.35 ? -0.35 + (v.y + 0.35) * 0.25 : v.y;
    pos.setXYZ(i, v.x * n * ancho, (y + 0.5) * n * alto, v.z * n * ancho);
  }
  copa.computeVertexNormals();
  const g = pieza(copa, '#6fa32b', [0, base, 0]);
  const col = g.attributes.color as THREE.BufferAttribute;
  const c = new THREE.Color();
  const abajo = new THREE.Color('#2a561f');
  const arriba = new THREE.Color('#7fae34');
  const p2 = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < col.count; i++) {
    const k = THREE.MathUtils.clamp((p2.getY(i) - base) / (alto * 1.4), 0, 1);
    c.copy(abajo).lerp(arriba, k * 0.8 + ruido(p2.getX(i) * 2.2 + s, p2.getZ(i) * 2.2 + p2.getY(i)) * 0.35);
    col.setXYZ(i, c.r, c.g, c.b);
  }
  const p = [g, pieza(caja(3, 0.5, 3), OCRE, [0, 0.25, 0]), pieza(caja(2.6, 0.06, 2.6), '#5d4a35', [0, 0.51, 0])];
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + s;
    p.push(pieza(tubo([[Math.cos(a) * 0.15, 0.4, Math.sin(a) * 0.15], [Math.cos(a) * 0.35, 1.7, Math.sin(a) * 0.35], [Math.cos(a) * 1.1, 3.3, Math.sin(a) * 1.1]], [0.17, 0.12, 0.08], 5, 5), '#6d5a47'));
  }
  return unir(p);
}

/** Plataforma redonda con gradas, muro curvo y montaje de concierto; el público queda en +z. */
function escenario(): G[] {
  const p: G[] = [];
  for (let i = 0; i < 4; i++) {
    p.push(pieza(cil(8.7 + (3 - i) * 0.55, 8.7 + (3 - i) * 0.55, 0.283, 56), i % 2 ? '#a89f8e' : CEMENTO, [0, 0.1415 + i * 0.283, 0]));
    p.push(pieza(new THREE.TorusGeometry(8.7 + (3 - i) * 0.55, 0.035, 4, 56).rotateX(Math.PI / 2), '#8b8272', [0, 0.27 + i * 0.283, 0]));
  }
  // Muro ocre que abraza el escenario por detrás.
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * (1.02 + (i / n) * 0.96);
    const punta = i === 0 || i === n;
    const h = punta ? 2.7 : 2.35;
    p.push(pieza(caja(punta ? 1.3 : 1.24, h, punta ? 1.1 : 0.5), OCRE, [Math.cos(a) * 9.6, h / 2, Math.sin(a) * 9.6], [0, -a + Math.PI / 2, 0]));
    p.push(pieza(caja(punta ? 1.45 : 1.27, 0.16, punta ? 1.25 : 0.72), OCRE2, [Math.cos(a) * 9.6, h + 0.05, Math.sin(a) * 9.6], [0, -a + Math.PI / 2, 0]));
  }
  // Fuentes en escalera, al costado.
  for (let i = 0; i < 5; i++) {
    const h = 1.75 - i * 0.32;
    const x = -11.9 - Math.sin((i / 4) * Math.PI) * 0.9;
    const z = -5.4 + i * 2.7;
    p.push(
      pieza(caja(3.2, h, 2.7), i % 2 ? '#b8b0a0' : CEMENTO, [x, h / 2, z]),
      pieza(caja(0.35, h + 0.3, 2.7), OCRE, [x - 1.7, h / 2 + 0.15, z]),
      pieza(cil(1.12, 0.8, 0.6, 18), '#d9d3c5', [x, h + 0.3, z]),
      pieza(new THREE.TorusGeometry(1.1, 0.1, 6, 20).rotateX(Math.PI / 2), '#eee9dc', [x, h + 0.6, z]),
      pieza(new THREE.CircleGeometry(1.02, 18).rotateX(-Math.PI / 2), '#4f9fb4', [x, h + 0.57, z], [0, 0, 0], { brillo: 0.8 }),
      pieza(cil(0.03, 0.09, 0.7, 6), '#dff3f7', [x, h + 0.9, z]),
    );
  }
  // Cerchas, techo, luces y sonido del concurso.
  const METAL = '#b9c0c9';
  const m = { brillo: 0.6 };
  for (const x of [-7, 7]) {
    for (const z of [-4, 4]) {
      for (const [dx, dz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) p.push(pieza(caja(0.07, 7.1, 0.07), METAL, [x + dx, 4.6, z + dz], [0, 0, 0], m));
      for (let i = 0; i < 9; i++) p.push(pieza(caja(0.05, 0.86, 0.05), METAL, [x, 1.6 + i * 0.76, z + 0.17], [0, 0, i % 2 ? 0.45 : -0.45], m));
    }
    p.push(pieza(caja(0.3, 0.3, 8.2), METAL, [x, 8.1, 0], [0, 0, 0], m));
    p.push(pieza(caja(1.7, 1.2, 1.4), '#23242b', [x * 1.42, 0.6, 5.4]));
    for (let i = 0; i < 5; i++) p.push(pieza(caja(1.35, 0.72, 0.9), '#15161c', [x * 1.42, 1.6 + i * 0.76, 5.4], [0.05 * i, 0, 0]), pieza(caja(1.2, 0.55, 0.04), '#34363f', [x * 1.42, 1.6 + i * 0.76, 5.87], [0.05 * i, 0, 0]));
  }
  for (const z of [-4, 4]) for (const y of [7.95, 8.3]) p.push(pieza(caja(14.2, 0.09, 0.09), METAL, [0, y, z], [0, 0, 0], m));
  for (let i = 0; i < 18; i++) p.push(pieza(caja(0.05, 0.5, 0.05), METAL, [-6.6 + i * 0.78, 8.12, 4], [0, 0, i % 2 ? 0.8 : -0.8], m));
  p.push(
    pieza(caja(13.8, 6.6, 0.12), '#17264f', [0, 4.6, -4.25]),
    pieza(new THREE.ConeGeometry(11, 2.8, 4).rotateY(Math.PI / 4).scale(1, 1, 0.62), '#f7f5ee', [0, 9.75, 0]),
    pieza(caja(15.6, 0.55, 0.06), '#f7f5ee', [0, 8.2, 4.85]),
  );
  ['#ffc62e', '#f0327c', '#58c7ff', '#ffc62e', '#8be36a', '#f0327c', '#58c7ff'].forEach((c, i) => p.push(pieza(cil(0.13, 0.24, 0.42, 10), c, [-5.7 + i * 1.9, 7.6, 3.9], [-0.5, 0, 0], { luz: 2.6 })));
  // Escalones para la banda.
  for (let i = 0; i < 3; i++) p.push(pieza(caja(12.2, 0.45 * (i + 1), 1.75), i % 2 ? '#27314f' : '#1d2540', [0, 1.13 + 0.225 * (i + 1), 0.1 - i * 1.75]));
  return p;
}

function sombrilla(color: string): G[] {
  return [
    pieza(new THREE.ConeGeometry(1.7, 0.75, 8), color, [0, 2.6, 0]),
    pieza(cil(0.04, 0.04, 2.5, 5), '#e9e6dc', [0, 1.25, 0]),
    pieza(caja(1.7, 0.85, 0.8), '#f3ead2', [0, 0.45, 0]),
    ...[0, 1, 2, 3].map((i) => pieza(cil(0.15, 0.12, 0.2, 9), ['#c23b3b', '#e9a23b', '#7a3b1e', '#f0d9a8'][i], [-0.6 + i * 0.4, 0.98, 0])),
  ];
}

/** Carpa blanca de los jurados. */
function carpa(): G[] {
  const p = [pieza(new THREE.ConeGeometry(4.3, 1.7, 4).rotateY(Math.PI / 4), '#fbfaf5', [0, 3.75, 0]), pieza(caja(5.6, 0.05, 1), '#3b4a78', [0, 0.8, 0.6])];
  for (const x of [-2.9, 2.9]) for (const z of [-2.9, 2.9]) p.push(pieza(cil(0.05, 0.05, 2.9, 5), '#dfe2e4', [x, 1.45, z]));
  p.push(pieza(caja(6.1, 0.4, 0.05), '#fbfaf5', [0, 2.75, 3.02]), pieza(caja(6, 2.7, 0.05), '#eeece4', [0, 1.4, -2.95]));
  return p;
}

/** Edificio amarillo de dos pisos del costado nororiental, de frente a +z. */
function edificioAmarillo(): G {
  const p = [pieza(caja(28, 8, 9), '#efb241', [0, 4, -4.5]), pieza(caja(28.2, 0.35, 0.5), '#c3cede', [0, 3.95, 0.1]), pieza(caja(28.4, 0.55, 0.7), '#c3cede', [0, 8.1, 0.1]), pieza(caja(28.05, 0.8, 0.1), '#8c5a33', [0, 0.4, 0.03])];
  for (const y of [2.1, 6]) {
    for (let i = 0; i < 5; i++) {
      if (y < 3 && i === 2) continue;
      p.push(pieza(caja(3.8, 1.8, 0.1), '#c3cede', [-11 + i * 5.5, y, 0.03]), pieza(caja(3.5, 1.5, 0.12), '#2c3a48', [-11 + i * 5.5, y, 0.05], [0, 0, 0], { luz: 0.9 }));
      for (let k = -1; k <= 1; k++) p.push(pieza(caja(0.06, 1.5, 0.14), '#e8ecf0', [-11 + i * 5.5 + k * 0.88, y, 0.06]));
    }
  }
  p.push(pieza(caja(2.8, 3, 0.16), '#5a3420', [0, 1.5, 0.05]), pieza(caja(3.4, 0.25, 1.4), '#c3cede', [0, 3.2, 0.6]));
  for (let i = 0; i < 6; i++) p.push(pieza(caja(0.35, 8, 0.25), '#dca036', [-13.8 + i * 5.52, 4, 0.08]));
  return unir(p);
}

function bandera(franjas: [string, number][]): G[] {
  const p = [pieza(cil(0.05, 0.08, 11, 6), '#d5d8da', [0, 5.5, 0])];
  let y = 10.8;
  for (const [c, h] of franjas) {
    const g = new THREE.PlaneGeometry(2.6, h, 8, 1);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin((pos.getX(i) + 1.3) * 2.2) * 0.16);
    g.computeVertexNormals();
    p.push(pieza(g, c, [1.35, y - h / 2, 0], [0, 0, 0], { doble: true }));
    y -= h;
  }
  return p;
}

/** Todo lo quieto del parque, en piezas para fundir con el resto del pueblo. */
export function piezasParque(r: () => number, ligero: boolean): G[] {
  const p: G[] = [];
  const paso = ligero ? 0.9 : 0.45;

  // Atrio y escalinata: la iglesia queda dos metros arriba.
  p.push(mover(iglesia(ligero), -20, 2, -46));
  p.push(pieza(caja(30, 2, 15), CEMENTO, [-20.5, 0.99, -42.5]));
  for (let i = 0; i < 8; i++) p.push(pieza(caja(13, 0.25 * (8 - i), 0.62), i % 2 ? '#a9a598' : '#bdb8ab', [-20, 0.125 * (8 - i), -34.7 + i * 0.62]));
  // Rampa ocre en el eje y muretes a los lados.
  p.push(pieza(caja(1.9, 0.12, 5.6), OCRE, [-20, 1.14, -32.3], [0.385, 0, 0]));
  for (const x of [-27, -13]) p.push(pieza(caja(0.8, 1.5, 5.4), OCRE, [x, 0.75, -32.3]), pieza(caja(1, 0.16, 5.6), OCRE2, [x, 1.55, -32.3]));
  p.push(...baranda(-35, -27.4, 2, -35.2, paso), ...baranda(-12.6, -6, 2, -35.2, paso));
  // Gradas ocres y blancas junto a la escalinata.
  for (let i = 0; i < 4; i++) p.push(pieza(caja(27, 0.42 * (i + 1), 1.1), i % 2 ? '#f2ecdd' : OCRE2, [17, 0.21 * (i + 1), -29.4 - i * 1.1]));
  p.push(pieza(caja(38, 1.7, 5), CEMENTO, [13, 0.84, -35.8]));

  // Cruz de piedra del callejón de la iglesia.
  p.push(
    pieza(cil(0.9, 1.1, 2.6, 10), PIEDRA2, [-4, 3, -42]),
    pieza(caja(0.55, 4.6, 0.45), '#b29a85', [-4, 6.4, -42]),
    pieza(caja(3.6, 0.5, 0.42), '#b29a85', [-4, 7.6, -42]),
    pieza(new THREE.SphereGeometry(0.42, 10, 8), '#b29a85', [-4, 8.9, -42]),
  );

  const [tx, tz] = [TARIMA.x, TARIMA.z];
  p.push(mover(unir(escenario()), tx, 0, tz, Math.PI));

  const arboles = [[-17, 26], [-8.5, 26.5], [0, 26], [8, 26], [15.5, 24], [22.5, 20], [27, 25.5], [25, 11.5], [-28, 23], [-28.5, 14], [-29, 1], [-29, -9], [-28.5, -21], [-8.6, -30.6], [28.5, -9], [28, -20]];
  const tipos = [0, 1, 2, 3].map(() => ficus(r, ligero));
  arboles.forEach(([x, z], i) => p.push(mover(tipos[i % 4], x, 0, z, r() * 6, 0.9 + r() * 0.22)));
  // Muretes ocres que sirven de banca.
  for (const [x, z, l, g] of [[-29, -4, 6, Math.PI / 2], [-28.5, 18.6, 5, Math.PI / 2], [4, 27.4, 24, 0], [28.6, -14.5, 6, Math.PI / 2], [26.5, 6.4, 6, Math.PI / 2]]) p.push(mover(pieza(caja(l, 0.75, 0.7), OCRE, [0, 0.37, 0]), x, 0, z, g), mover(pieza(caja(l + 0.1, 0.1, 0.85), OCRE2, [0, 0.78, 0]), x, 0, z, g));

  // Reflectores altos y faroles.
  for (const [x, z] of [[-31, -27], [31, -27], [-31, 27.5]]) {
    p.push(pieza(cil(0.1, 0.17, 14, 7), '#c9cdcf', [x, 7, z]), pieza(caja(2.4, 0.1, 0.1), '#9aa0a4', [x, 13.8, z]));
    for (let i = 0; i < 4; i++) p.push(pieza(caja(0.45, 0.38, 0.3), '#fff3d0', [x - 0.95 + i * 0.63, 14.1, z], [0.4, 0, 0], { luz: 2 }));
  }
  for (const [x, z] of [[-24, 8], [-24, -14], [14, -24], [23, -4], [-14, 22]]) {
    p.push(
      pieza(caja(0.9, 0.6, 0.9), OCRE, [x, 0.3, z]),
      pieza(cil(0.07, 0.09, 4.6, 7), '#1c1f24', [x, 2.8, z]),
      pieza(new THREE.ConeGeometry(0.75, 0.3, 14), '#1c1f24', [x, 5.25, z]),
      pieza(new THREE.SphereGeometry(0.24, 10, 8), '#ffe1a0', [x, 5.02, z], [0, 0, 0], { luz: 2.4 }),
    );
  }
  const banderas: [string, number][][] = [[['#ffcd00', 0.9], ['#1f3f9a', 0.45], ['#d3202f', 0.45]], [['#f7d117', 0.9], ['#2f9e44', 0.9]], [['#f8f8f4', 1.8]]];
  banderas.forEach((b, i) => p.push(...bandera(b).map((g) => mover(g, -33, 0, -9 + i * 3))));
  p.push(mover(edificioAmarillo(), -40, 0, -4, Math.PI / 2));

  // La fiesta: carpa, ventas y bombillos.
  p.push(...carpa().map((g) => mover(g, 9, 0, -25)));
  const toldos = ['#2456c9', '#d8566b', '#2456c9', '#1f8a5b', '#f0b429'];
  [[1.5, -26.5], [15.5, -26], [19.5, -26.4], [24, -25.6], [-3, -26.4]].forEach(([x, z], i) => p.push(...sombrilla(toldos[i]).map((g) => mover(g, x, 0, z))));
  const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  for (const z of [-7, -17, -26]) {
    p.push(...guirnalda(P(-30, 10, z), P(29, 10, z), 2.4, true));
    for (const x of [-30, 29]) p.push(pieza(cil(0.08, 0.1, 10, 6), '#2b2c33', [x, 5, z]));
  }
  return p;
}

/** Superficies con dibujo: piso con rayos que salen del escenario, y el sol del escenario. */
export function pisosParque(ligero: boolean): THREE.Group {
  const grupo = new THREE.Group();
  const lado = ligero ? 1024 : 2048;
  const [A, F] = [66, 59];
  const piso = new THREE.Mesh(
    new THREE.PlaneGeometry(A, F).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      roughness: 0.95,
      map: lienzo(lado, lado, (c, real) => {
        // Se dibuja en metros.
        c.scale(real / A, real / F);
        c.fillStyle = '#c4c0b5';
        c.fillRect(0, 0, A, F);
        const [x, y] = [TARIMA.x + A / 2, TARIMA.z + F / 2];
        c.fillStyle = '#c29b72';
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * Math.PI * 2 + 0.09;
          c.beginPath();
          c.moveTo(x + Math.cos(a - 0.05) * 9, y + Math.sin(a - 0.05) * 9);
          c.lineTo(x + Math.cos(a - 0.034) * 80, y + Math.sin(a - 0.034) * 80);
          c.lineTo(x + Math.cos(a + 0.034) * 80, y + Math.sin(a + 0.034) * 80);
          c.lineTo(x + Math.cos(a + 0.05) * 9, y + Math.sin(a + 0.05) * 9);
          c.fill();
        }
        for (let i = 0; i < A; i += 2) for (let j = 0; j < F; j += 2) {
          const n = ruido(i * 3.1, j * 2.7);
          c.fillStyle = n > 0.5 ? `rgba(255,252,240,${(n - 0.5) * 0.4})` : `rgba(70,62,50,${(0.5 - n) * 0.28})`;
          c.fillRect(i + 0.03, j + 0.03, 1.94, 1.94);
        }
        c.fillStyle = 'rgba(80,72,60,0.28)';
        for (let i = 0; i < A; i += 2) c.fillRect(i - 0.03, 0, 0.06, F);
        for (let j = 0; j < F; j += 2) c.fillRect(0, j - 0.03, A, 0.06);
      }),
    }),
  );
  // Por debajo del asfalto: donde se montan, a la misma altura, parpadeaban.
  piso.position.y = 0.02;
  const sol = new THREE.Mesh(
    new THREE.CircleGeometry(8.68, 56).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({
      roughness: 0.95,
      map: lienzo(512, 512, (c, w) => {
        c.fillStyle = '#cfc8b8';
        c.fillRect(0, 0, w, w);
        c.translate(w / 2, w / 2);
        c.fillStyle = '#c79f74';
        for (let i = 0; i < 16; i++) {
          c.rotate(Math.PI / 8);
          c.beginPath();
          c.moveTo(-10, 70);
          c.lineTo(-24, 256);
          c.lineTo(24, 256);
          c.lineTo(10, 70);
          c.fill();
        }
        for (const [rad, col] of [[96, '#c79f74'], [80, '#ddd5c3'], [34, '#c79f74']] as const) {
          c.fillStyle = col;
          c.beginPath();
          c.arc(0, 0, rad, 0, Math.PI * 2);
          c.fill();
        }
      }),
    }),
  );
  sol.position.set(TARIMA.x, 1.145, TARIMA.z);
  for (const m of [piso, sol]) {
    m.receiveShadow = true;
    grupo.add(m);
  }
  return grupo;
}

/** Manzanas de ladrillo y techos de zinc que suben hacia el cerro. */
export function manzanas(r: () => number, ligero: boolean): THREE.Mesh {
  const p: G[] = [];
  const muros = ['#a5684c', '#b07a5e', '#94604a', '#d9d2c4', '#c9b48a', '#8f9ea6', '#b98a6c'];
  const techos = ['#9aa3a8', '#7c8488', '#c4cacc', '#8a4a34', '#a8aeb0'];
  const zonas: [number, number, number, number, number][] = [[-62, 26, 50, 96, 44], [-100, -52, -40, 90, 40], [54, 98, -60, 90, 40], [-60, 28, -104, -92, 10]];
  for (const [x0, x1, z0, z1, n] of zonas) {
    for (let i = 0; i < (ligero ? n * 0.6 : n * 1.3); i++) {
      const [a, f, h] = [5 + r() * 6, 5 + r() * 6, 3 + Math.floor(r() * 3.4) * 2.7];
      const x = x0 + r() * (x1 - x0);
      const z = z0 + r() * (z1 - z0);
      const g = [pieza(caja(a, h, f), muros[Math.floor(r() * 7)], [0, h / 2, 0]), pieza(caja(a + 0.4, 0.18, f + 0.4), techos[Math.floor(r() * 5)], [0, h + 0.15, 0], [(r() - 0.5) * 0.12, 0, 0])];
      if (r() < 0.35) g.push(pieza(cil(0.55, 0.5, 1.1, 8), '#2f6fc0', [a * 0.25, h + 0.8, f * 0.2]));
      for (let y = 1.7; y < h; y += 2.7) for (const s of [-1, 1]) g.push(pieza(caja(1.2, 1.1, f + 0.08), '#33404c', [s * a * 0.24, y, 0], [0, 0, 0], { luz: r() < 0.5 ? 1.4 : 0 }));
      p.push(...g.map((q) => mover(q, x, 0, z, Math.floor(r() * 4) * (Math.PI / 2) + (r() - 0.5) * 0.12)));
    }
  }
  const m = new THREE.Mesh(unir(p), crearMaterial(false));
  m.receiveShadow = true;
  return m;
}
