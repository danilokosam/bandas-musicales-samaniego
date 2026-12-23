import * as THREE from 'three';
import { campana, crearMaterial, pieza, tubo, unir, type Acabado } from './util';

export type Tipo =
  | 'flauta'
  | 'clarinete'
  | 'saxofon'
  | 'trompeta'
  | 'trombon'
  | 'sousafon'
  | 'redoblante'
  | 'bombo'
  | 'platillos'
  | 'director'
  | 'publico'
  | 'publica'
  | 'bailarina'
  | 'bailarin'
  | 'solista';

const ORO = '#e2a93b';
const PLATA = '#d5dbe0';
const EBANO = '#1c1a20';
const METAL: Acabado = { brillo: 1 };
const PIEL: Acabado = { tinte: 2 };
const TELA: Acabado = { tinte: 1 };

type P3 = [number, number, number];

const cil = (r1: number, r2: number, h: number, l = 10) => new THREE.CylinderGeometry(r1, r2, h, l);
const esf = (r: number, d = 10) => new THREE.SphereGeometry(r, d, Math.max(6, d - 3));

function brazo(lado: 1 | -1, codo: P3, mano: P3, tela: Acabado = TELA) {
  const hombro: P3 = [0.2 * lado, 1.3, 0];
  return [
    pieza(tubo([hombro, codo, mano], [0.062, 0.055, 0.042], 8, 6), '#ffffff', [0, 0, 0], [0, 0, 0], tela),
    pieza(esf(0.05, 7), '#fff', mano, [0, 0, 0], PIEL),
  ];
}

interface Cuerpo {
  sombrero?: 'toquilla' | 'gorra' | 'mono' | 'nada';
  falda?: 'corta' | 'baile';
  pantalon?: string;
}

function cuerpo({ sombrero = 'toquilla', falda, pantalon = '#23222b' }: Cuerpo) {
  const p: THREE.BufferGeometry[] = [];
  for (const [i, x] of [-0.095, 0.095].entries()) {
    const parte = (i + 1) as 1 | 2;
    const piernaPiel = falda ? PIEL : {};
    p.push(
      pieza(cil(0.085, 0.062, 0.8, 7), pantalon, [x, 0.46, 0], [0, 0, 0], { ...piernaPiel, parte }),
      pieza(new THREE.BoxGeometry(0.12, 0.08, 0.26), '#15141a', [x, 0.04, 0.045], [0, 0, 0], { parte }),
    );
  }
  // Torso, solapas y cuello.
  p.push(
    pieza(cil(0.225, 0.17, 0.56, 10).scale(1, 1, 0.72), '#ffffff', [0, 1.1, 0], [0, 0, 0], TELA),
    pieza(esf(0.225, 10).scale(1, 0.42, 0.72), '#ffffff', [0, 1.37, 0], [0, 0, 0], TELA),
    pieza(new THREE.ConeGeometry(0.08, 0.26, 3), '#fbfaf4', [0, 1.27, 0.142], [Math.PI, 0, 0]),
    pieza(cil(0.06, 0.07, 0.12, 8), '#fff', [0, 1.46, 0], [0, 0, 0], PIEL),
    pieza(esf(0.165, 14).scale(0.94, 1.08, 0.98), '#fff', [0, 1.62, 0.01], [0, 0, 0], PIEL),
    pieza(esf(0.173, 12).scale(0.98, 1, 0.98), '#19130f', [0, 1.665, -0.035]),
    pieza(esf(0.02, 6), '#16110e', [0.06, 1.63, 0.158]),
    pieza(esf(0.02, 6), '#16110e', [-0.06, 1.63, 0.158]),
  );
  if (falda === 'corta') {
    p.push(pieza(cil(0.17, 0.36, 0.46, 14), '#ffffff', [0, 0.72, 0], [0, 0, 0], { tinte: 1, parte: 3 }));
  }
  if (falda === 'baile') {
    p.push(
      pieza(new THREE.CylinderGeometry(0.17, 0.62, 0.5, 26, 4), '#1f3fae', [0, 0.72, 0], [0, 0, 0], { parte: 3 }),
      pieza(new THREE.CylinderGeometry(0.62, 0.7, 0.1, 26, 1), '#f0327c', [0, 0.43, 0], [0, 0, 0], { parte: 3 }),
      pieza(cil(0.185, 0.185, 0.07, 12), '#f0327c', [0, 0.95, 0]),
    );
  }
  if (sombrero === 'toquilla') {
    p.push(
      pieza(cil(0.3, 0.31, 0.022, 18), '#fbf6e2', [0, 1.725, 0]),
      pieza(cil(0.135, 0.165, 0.14, 14), '#fbf6e2', [0, 1.8, 0]),
      pieza(cil(0.168, 0.17, 0.035, 14), '#1a1a22', [0, 1.75, 0]),
    );
  } else if (sombrero === 'gorra') {
    p.push(
      pieza(esf(0.182, 12).scale(1, 0.72, 1), '#ffffff', [0, 1.69, -0.01], [0, 0, 0], TELA),
      pieza(cil(0.13, 0.13, 0.02, 12), '#ffffff', [0, 1.695, 0.15]),
    );
  } else if (sombrero === 'mono') {
    p.push(
      pieza(esf(0.09, 9).scale(1, 2.1, 0.8), '#19130f', [0, 1.5, -0.17]),
      pieza(new THREE.TorusGeometry(0.075, 0.026, 6, 12), '#f0327c', [0, 1.62, -0.19], [Math.PI / 2, 0, 0]),
    );
  }
  return p;
}

/**
 * Sousafón blanco con herrajes dorados, como los que salen al desfile.
 * El tubo abraza el cuerpo y la campana queda sobre la cabeza, mirando al frente.
 */
export function sousafon(fino = false) {
  const l = fino ? 28 : 10;
  const n = fino ? 110 : 34;
  const blanco = '#f2f6f1';
  const laca: Acabado = { brillo: 0.12 };
  const aro: P3[] = [];
  // Vuelta alrededor del cuerpo: de la cadera derecha al hombro izquierdo.
  for (let i = 0; i <= 9; i++) {
    const a = -2.1 + (i / 9) * Math.PI * 1.72;
    aro.push([Math.cos(a) * 0.43, 1.02 + Math.sin(a + 0.35) * 0.4, Math.sin(a) * 0.36 + 0.02]);
  }
  aro.push([-0.2, 1.66, -0.33], [-0.06, 1.95, -0.33], [0, 2.1, -0.22]);
  return [
    pieza(tubo(aro, [0.035, 0.05, 0.06, 0.07, 0.085, 0.1], n, l), blanco, [0, 0, 0], [0, 0, 0], laca),
    pieza(cil(0.108, 0.108, 0.05, l), ORO, [-0.035, 2.0, -0.3], [0.45, 0, 0], METAL),
    pieza(campana(0.46, 0.1, 0.42, fino ? 72 : 22, fino ? 26 : 9), blanco, [0, 2.13, -0.24], [-0.12, 0, 0], laca),
    // Fondo oscuro de la garganta, para que no se vea a través.
    pieza(new THREE.CircleGeometry(0.104, l), '#0b0f16', [0, 2.135, -0.2], [-0.12, 0, 0]),
    // Tubería de pistones, boquilla.
    pieza(
      tubo([[0.05, 1.54, 0.2], [0.14, 1.5, 0.3], [0.2, 1.3, 0.34], [0.16, 1.08, 0.3], [0.02, 1.0, 0.3], [-0.2, 0.92, 0.26]], [0.014, 0.018, 0.022, 0.026, 0.03, 0.036], fino ? 60 : 18, fino ? 14 : 7),
      ORO, [0, 0, 0], [0, 0, 0], METAL,
    ),
    ...[0, 1, 2].flatMap((i) => [
      pieza(cil(0.026, 0.026, 0.2, fino ? 16 : 7), ORO, [0.02 + i * 0.07, 1.06, 0.34], [0, 0, 0], METAL),
      pieza(cil(0.02, 0.02, 0.05, 8), PLATA, [0.02 + i * 0.07, 1.19, 0.34], [0, 0, 0], METAL),
      pieza(new THREE.TorusGeometry(0.055, 0.014, 6, fino ? 24 : 10), ORO, [0.02 + i * 0.07, 0.95, 0.33], [0, 0.4, 0], METAL),
    ]),
  ];
}

const constructores: Record<Tipo, () => THREE.BufferGeometry[]> = {
  flauta: () => [
    ...cuerpo({ sombrero: 'mono', falda: 'corta' }),
    ...brazo(1, [0.36, 1.2, 0.16], [0.3, 1.5, 0.22]),
    ...brazo(-1, [-0.34, 1.18, 0.16], [0.08, 1.45, 0.25]),
    pieza(cil(0.013, 0.013, 0.66, 8), PLATA, [0.24, 1.53, 0.2], [0, 0, Math.PI / 2], METAL),
  ],
  clarinete: () => [
    ...cuerpo({ sombrero: 'mono' }),
    ...brazo(1, [0.32, 1.06, 0.14], [0.03, 1.2, 0.38]),
    ...brazo(-1, [-0.32, 1.0, 0.18], [-0.03, 1.06, 0.5]),
    pieza(tubo([[0, 1.53, 0.17], [0, 1.25, 0.37], [0, 0.93, 0.6]], [0.012, 0.019, 0.02, 0.022, 0.05], 14, 8), EBANO, [0, 0, 0], [0, 0, 0], { brillo: 0.35 }),
    ...[0.25, 0.5, 0.75].map((t) =>
      pieza(new THREE.TorusGeometry(0.024, 0.006, 5, 10), PLATA, [0, 1.53 - 0.6 * t, 0.17 + 0.43 * t], [0.62, 0, 0], METAL),
    ),
  ],
  saxofon: () => [
    ...cuerpo({ sombrero: 'gorra' }),
    ...brazo(1, [0.33, 1.08, 0.12], [0.0, 1.2, 0.3]),
    ...brazo(-1, [-0.34, 1.0, 0.1], [-0.1, 0.96, 0.33]),
    pieza(
      tubo([[0, 1.53, 0.17], [-0.01, 1.55, 0.27], [-0.03, 1.42, 0.31], [-0.09, 1.05, 0.28], [-0.13, 0.82, 0.31], [-0.15, 0.76, 0.41], [-0.14, 0.9, 0.49], [-0.12, 1.12, 0.55]],
        [0.012, 0.018, 0.025, 0.036, 0.048, 0.058, 0.07, 0.125], 34, 10),
      ORO, [0, 0, 0], [0, 0, 0], METAL),
    ...[0.2, 0.4, 0.6, 0.8].map((t) =>
      pieza(cil(0.02, 0.02, 0.02, 8), PLATA, [-0.03 - 0.07 * t, 1.42 - 0.5 * t, 0.345 - 0.02 * t], [Math.PI / 2, 0, 0], METAL)),
  ],
  trompeta: () => [
    ...cuerpo({ sombrero: 'toquilla' }),
    ...brazo(1, [0.36, 1.24, 0.2], [0.04, 1.5, 0.42]),
    ...brazo(-1, [-0.36, 1.24, 0.2], [-0.04, 1.49, 0.38]),
    pieza(cil(0.012, 0.012, 0.42, 8), ORO, [0, 1.555, 0.38], [Math.PI / 2, 0, 0], METAL),
    pieza(campana(0.082, 0.014, 0.3, 16, 8), ORO, [0, 1.555, 0.56], [0, 0, 0], METAL),
    pieza(tubo([[0, 1.55, 0.3], [0, 1.46, 0.26], [0, 1.44, 0.4], [0, 1.46, 0.6], [0, 1.55, 0.58]], [0.012, 0.012], 20, 6), ORO, [0, 0, 0], [0, 0, 0], METAL),
    ...[0, 1, 2].map((i) => pieza(cil(0.017, 0.017, 0.15, 8), PLATA, [0, 1.51, 0.38 + i * 0.045], [0, 0, 0], METAL)),
  ],
  trombon: () => [
    ...cuerpo({ sombrero: 'toquilla' }),
    ...brazo(1, [0.32, 1.22, 0.3], [0.05, 1.42, 0.66]),
    ...brazo(-1, [-0.34, 1.24, 0.14], [-0.1, 1.5, 0.28]),
    pieza(tubo([[0, 1.54, 0.18], [0.02, 1.5, 0.7], [0.03, 1.46, 1.08], [0.03, 1.38, 1.1], [0.02, 1.41, 0.7], [-0.02, 1.46, 0.3]], [0.013, 0.013], 30, 7), ORO, [0, 0, 0], [0, 0, 0], METAL),
    pieza(tubo([[-0.02, 1.46, 0.3], [-0.12, 1.5, -0.12], [-0.18, 1.6, -0.24], [-0.2, 1.66, -0.1], [-0.2, 1.63, 0.3]], [0.014, 0.016, 0.02, 0.026], 26, 8), ORO, [0, 0, 0], [0, 0, 0], METAL),
    pieza(campana(0.125, 0.026, 0.36, 18, 8), ORO, [-0.2, 1.63, 0.28], [0.04, 0, 0], METAL),
  ],
  sousafon: () => [
    ...cuerpo({ sombrero: 'nada' }),
    ...brazo(1, [0.3, 1.04, 0.2], [0.1, 1.2, 0.36]),
    ...brazo(-1, [-0.34, 1.06, 0.14], [-0.24, 0.94, 0.33]),
    ...sousafon(),
  ],
  solista: () => [
    ...cuerpo({ sombrero: 'nada' }),
    ...brazo(1, [0.3, 1.04, 0.2], [0.1, 1.2, 0.36]),
    ...brazo(-1, [-0.34, 1.06, 0.14], [-0.24, 0.94, 0.33]),
    ...sousafon(true),
  ],
  redoblante: () => [
    ...cuerpo({ sombrero: 'gorra' }),
    ...brazo(1, [0.34, 1.06, 0.08], [0.17, 1.04, 0.34]),
    ...brazo(-1, [-0.34, 1.06, 0.08], [-0.17, 1.04, 0.34]),
    pieza(cil(0.2, 0.2, 0.17, 20), PLATA, [0, 0.86, 0.4], [0.18, 0, 0], { brillo: 0.8 }),
    pieza(cil(0.197, 0.197, 0.18, 20), '#fbfaf4', [0, 0.862, 0.4], [0.18, 0, 0]),
    pieza(cil(0.01, 0.007, 0.36, 6), '#e6c48c', [0.1, 1.0, 0.46], [1.25, 0, -0.35]),
    pieza(cil(0.01, 0.007, 0.36, 6), '#e6c48c', [-0.1, 1.02, 0.46], [1.15, 0, 0.35]),
  ],
  bombo: () => [
    ...cuerpo({ sombrero: 'gorra' }),
    ...brazo(1, [0.42, 1.12, 0.12], [0.44, 1.06, 0.36]),
    ...brazo(-1, [-0.42, 1.12, 0.12], [-0.44, 1.12, 0.36]),
    ...bomboPiezas('#c81f3a').map((g) => g.scale(0.42, 0.42, 0.42).rotateY(Math.PI / 2).translate(0, 1.02, 0.55)),
    pieza(esf(0.055, 8), '#fbfaf4', [0.36, 1.08, 0.6]),
    pieza(cil(0.012, 0.012, 0.26, 6), '#e6c48c', [0.41, 1.07, 0.48], [1.3, 0, 0.4]),
  ],
  platillos: () => [
    ...cuerpo({ sombrero: 'gorra' }),
    ...brazo(1, [0.36, 1.12, 0.2], [0.13, 1.26, 0.42]),
    ...brazo(-1, [-0.36, 1.12, 0.2], [-0.13, 1.26, 0.42]),
    ...[1, -1].map((s) =>
      pieza(new THREE.LatheGeometry([new THREE.Vector2(0.001, 0.05), new THREE.Vector2(0.05, 0.03), new THREE.Vector2(0.06, 0.012), new THREE.Vector2(0.21, 0)], 24), ORO, [0.08 * s, 1.28, 0.46], [0, 0, (-Math.PI / 2) * s + 0.12 * s], METAL)),
  ],
  director: () => [
    ...cuerpo({ sombrero: 'nada' }),
    ...brazo(1, [0.4, 1.4, 0.16], [0.42, 1.72, 0.34]),
    ...brazo(-1, [-0.4, 1.3, 0.2], [-0.36, 1.5, 0.42]),
    pieza(cil(0.006, 0.003, 0.36, 5), '#fbfaf4', [0.42, 1.84, 0.46], [0.8, 0, 0]),
  ],
  publico: () => [
    ...cuerpo({ sombrero: 'toquilla', pantalon: '#3a4157' }),
    ...brazo(1, [0.3, 1.1, 0.16], [0.05, 1.24, 0.3]),
    ...brazo(-1, [-0.3, 1.1, 0.16], [-0.05, 1.24, 0.3]),
  ],
  publica: () => [
    ...cuerpo({ sombrero: 'mono', falda: 'corta' }),
    ...brazo(1, [0.32, 1.42, 0.06], [0.26, 1.78, 0.1]),
    ...brazo(-1, [-0.32, 1.42, 0.06], [-0.26, 1.78, 0.1]),
  ],
  bailarina: () => [
    ...cuerpo({ sombrero: 'mono', falda: 'baile' }),
    ...brazo(1, [0.34, 1.56, 0.02], [0.3, 1.96, 0.06]),
    ...brazo(-1, [-0.4, 1.12, 0.06], [-0.52, 0.86, 0.12]),
    pieza(cil(0.27, 0.27, 0.025, 18), '#2b46d6', [0.32, 2.03, 0.08], [0.5, 0, -0.35]),
    pieza(cil(0.12, 0.14, 0.13, 12), '#2b46d6', [0.35, 2.09, 0.12], [0.5, 0, -0.35]),
  ],
  bailarin: () => [
    ...cuerpo({ sombrero: 'nada', pantalon: '#2c2d3b' }),
    ...brazo(1, [0.34, 1.56, 0.02], [0.28, 1.96, 0.06]),
    ...brazo(-1, [-0.34, 1.56, 0.02], [-0.28, 1.94, 0.06]),
    pieza(cil(0.27, 0.27, 0.025, 18), '#2b46d6', [0.3, 2.03, 0.08], [0.4, 0, -0.3]),
    pieza(cil(0.12, 0.14, 0.13, 12), '#2b46d6', [0.33, 2.09, 0.11], [0.4, 0, -0.3]),
    pieza(cil(0.19, 0.18, 0.08, 12), '#2456c9', [0, 0.87, 0]),
  ],
};

/** Bombo de radio 1 con el parche mirando a +z. */
export function bomboPiezas(color: string, apagado = false) {
  const aro = apagado ? '#26262c' : '#f3c33c';
  const g = [
    pieza(new THREE.CylinderGeometry(0.96, 0.96, 0.9, 36, 1, true), color, [0, 0, 0], [Math.PI / 2, 0, 0], { brillo: 0.15 }),
    pieza(new THREE.CircleGeometry(0.95, 36), apagado ? '#34343b' : '#fbf8ec', [0, 0, 0.44]),
    pieza(new THREE.CircleGeometry(0.95, 36), apagado ? '#34343b' : '#fbf8ec', [0, 0, -0.44], [0, Math.PI, 0]),
    pieza(new THREE.TorusGeometry(0.97, 0.055, 8, 40), aro, [0, 0, 0.45]),
    pieza(new THREE.TorusGeometry(0.97, 0.055, 8, 40), aro, [0, 0, -0.45]),
  ];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const b = a + (i % 2 ? 0.26 : -0.26);
    g.push(
      pieza(
        tubo([[Math.cos(a) * 0.99, Math.sin(a) * 0.99, 0.44], [Math.cos((a + b) / 2) * 1.0, Math.sin((a + b) / 2) * 1.0, 0], [Math.cos(b) * 0.99, Math.sin(b) * 0.99, -0.44]], [0.014, 0.014], 3, 4),
        '#fbf8ec',
      ),
    );
  }
  return g;
}

const cache = new Map<Tipo, THREE.BufferGeometry>();
function geometria(t: Tipo) {
  let g = cache.get(t);
  if (!g) {
    g = unir(constructores[t]());
    cache.set(t, g);
  }
  return g;
}

export interface Persona {
  tipo: Tipo;
  x: number;
  y?: number;
  z: number;
  /** Giro en Y; 0 mira a +z. */
  giro?: number;
  color: string;
  escala?: number;
  fase?: number;
  /** 0 = quieto, 1 = marchando. */
  anda?: number;
}

const PIELES = ['#c98d62', '#b67a50', '#d9a47a', '#a56a43', '#c58860', '#8f5a3a'];
let materialGente: THREE.MeshStandardMaterial | undefined;

/** Grupo de personas dibujado con una malla instanciada por tipo. */
export class Gente {
  readonly grupo = new THREE.Group();
  readonly personas: Persona[];
  private mallas = new Map<Tipo, { malla: THREE.InstancedMesh; indices: number[] }>();
  private o = new THREE.Object3D();

  constructor(personas: Persona[], sombra = true) {
    this.personas = personas;
    materialGente ??= crearMaterial(true);
    const porTipo = new Map<Tipo, number[]>();
    personas.forEach((p, i) => porTipo.set(p.tipo, [...(porTipo.get(p.tipo) ?? []), i]));
    const c = new THREE.Color();
    for (const [tipo, indices] of porTipo) {
      const g = geometria(tipo).clone();
      const n = indices.length;
      const tela = new Float32Array(n * 3);
      const piel = new Float32Array(n * 3);
      const marcha = new Float32Array(n * 2);
      indices.forEach((k, i) => {
        const p = personas[k];
        c.set(p.color).toArray(tela, i * 3);
        c.set(PIELES[(k * 7) % PIELES.length]).toArray(piel, i * 3);
        marcha.set([p.fase ?? 0, p.anda ?? 0], i * 2);
      });
      g.setAttribute('aTela', new THREE.InstancedBufferAttribute(tela, 3));
      g.setAttribute('aPiel', new THREE.InstancedBufferAttribute(piel, 3));
      g.setAttribute('aMarcha', new THREE.InstancedBufferAttribute(marcha, 2));
      const malla = new THREE.InstancedMesh(g, materialGente, n);
      malla.castShadow = sombra;
      malla.receiveShadow = true;
      malla.frustumCulled = false;
      malla.userData.tipo = tipo;
      this.mallas.set(tipo, { malla, indices });
      this.grupo.add(malla);
    }
    this.actualizar();
  }

  /** Vuelca posiciones de `personas` a la GPU. */
  actualizar() {
    for (const { malla, indices } of this.mallas.values()) {
      indices.forEach((k, i) => {
        const p = this.personas[k];
        this.o.position.set(p.x, p.y ?? 0, p.z);
        this.o.rotation.y = p.giro ?? 0;
        this.o.scale.setScalar(p.escala ?? 1);
        this.o.updateMatrix();
        malla.setMatrixAt(i, this.o.matrix);
      });
      malla.instanceMatrix.needsUpdate = true;
      // Sin esto, el raycaster conserva la esfera de la primera posición.
      malla.boundingSphere = null;
    }
  }

  /** Atenúa o devuelve el color a todos los de un tipo (sección en silencio). */
  atenuar(tipo: Tipo, k: number) {
    const m = this.mallas.get(tipo);
    if (!m) return;
    const c = new THREE.Color();
    for (const [nombre, color] of [
      ['aTela', (i: number) => this.personas[i].color],
      ['aPiel', (i: number) => PIELES[(i * 7) % PIELES.length]],
    ] as const) {
      const at = m.malla.geometry.getAttribute(nombre) as THREE.InstancedBufferAttribute;
      m.indices.forEach((p, i) => c.set(color(p)).multiplyScalar(k).toArray(at.array, i * 3));
      at.needsUpdate = true;
    }
  }

  persona(malla: THREE.Object3D, instancia: number): Persona | undefined {
    const m = this.mallas.get(malla.userData.tipo as Tipo);
    return m && m.malla === malla ? this.personas[m.indices[instancia]] : undefined;
  }
}
