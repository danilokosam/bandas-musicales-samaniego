import * as THREE from 'three';
import { OJO_Y, campana as campanaFina, crearMaterial, pieza, tubo as tuboFino, unir, type Acabado } from './util';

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
  | 'ruana'
  | 'bandera'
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

/**
 * Detalle con que se construye cada figura: 'alto' de cerca, 'medio' para la banda
 * en el celular y 'bajo' para el público, que se ve de lejos y es el más numeroso.
 */
export type Detalle = 'alto' | 'medio' | 'bajo';
let detalle: Detalle = 'alto';
const LADOS = { alto: 64, medio: 8, bajo: 5 };
const lados = (n: number) => Math.min(n, LADOS[detalle]);
/** Adornos que de lejos no se distinguen. */
const adorno = (f: () => THREE.BufferGeometry[]) => (detalle === 'alto' ? f() : []);

const cil = (r1: number, r2: number, h: number, l = 10) => new THREE.CylinderGeometry(r1, r2, h, lados(l));
const esf = (r: number, d = 10) => new THREE.SphereGeometry(r, lados(d), detalle === 'bajo' ? 4 : detalle === 'medio' ? 5 : Math.max(5, d - 3));
const lat = (p: number[][], n: number) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), detalle === 'alto' ? n : lados(n) + 2);
/**
 * Cinta ceñida a una pieza hecha con `lat`: con los mismos lados `n` que ella, sigue sus
 * caras y no la atraviesa cuando el detalle es bajo.
 */
const cinta = (r0: number, y0: number, r1: number, y1: number, n: number) => lat([[r0 - 0.02, y0], [r0, y0], [r1, y1], [r1 - 0.02, y1]], n);
const toro = (r: number, g: number, a: number, b: number) => new THREE.TorusGeometry(r, g, detalle === 'alto' ? a : 3, detalle === 'alto' ? b : lados(b) + 2);
const tubo = (p: P3[], r: number[], pasos = 24, l = 8) =>
  tuboFino(p, r, detalle === 'alto' ? pasos : Math.max(p.length - 1, Math.round(pasos * (detalle === 'medio' ? 0.4 : 0.25))), detalle === 'alto' ? l : detalle === 'medio' ? 5 : 4);
const campana = (a: number, b: number, c: number, l = 20, pasos = 10) => campanaFina(a, b, c, detalle === 'alto' ? l : lados(l) + 4, detalle === 'alto' ? pasos : 5);

type Parte = NonNullable<Acabado['parte']>;

function brazo(lado: 1 | -1, codo: P3, mano: P3, { parte = 0, gala = false, tela = TELA }: { parte?: Parte; gala?: boolean; tela?: Acabado } = {}) {
  const hombro: P3 = [0.2 * lado, 1.3, 0];
  const p = [
    pieza(tubo([hombro, codo, mano], [0.066, 0.06, 0.044], 10, 8), '#ffffff', [0, 0, 0], [0, 0, 0], { ...tela, parte }),
    pieza(esf(0.05, 9).scale(0.92, 1.08, 0.82), '#fff', mano, [0, 0, 0], { ...PIEL, parte }),
    ...adorno(() => [pieza(esf(0.022, 6).scale(1, 1.6, 1), '#fff', [mano[0] - lado * 0.036, mano[1] + 0.028, mano[2] + 0.012], [0, 0, lado * 0.5], { ...PIEL, parte })]),
  ];
  // Puño dorado (de gala) o camisa asomada.
  const t = 0.14;
  const puno: P3 = [mano[0] + (codo[0] - mano[0]) * t, mano[1] + (codo[1] - mano[1]) * t, mano[2] + (codo[2] - mano[2]) * t];
  const eje = new THREE.Vector3(codo[0] - mano[0], codo[1] - mano[1], codo[2] - mano[2]).normalize();
  const giro = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), eje));
  if (detalle !== 'bajo') p.push(pieza(cil(0.057, 0.054, 0.045, 10), gala ? ORO : '#fbfaf4', puno, [giro.x, giro.y, giro.z], { brillo: gala ? 0.8 : 0, parte }));
  return p;
}

type Pelo = 'corto' | 'mono' | 'trenza' | 'rizos';
interface Cara {
  sombrero?: 'toquilla' | 'kepis' | 'nada';
  pelo?: Pelo;
  /** Labios fruncidos para soplar, o sonrisa. */
  sopla?: boolean;
  bigote?: boolean;
  /** Tamaño de la cabeza; crece desde la boca para no despegarla del instrumento. */
  escala?: number;
  fino?: boolean;
}
const PELO = '#241610';

/** Cabeza completa. La boca queda siempre en (0, 1.54, 0.16). */
function cabeza({ sombrero = 'nada', pelo = 'corto', sopla = false, bigote = false, escala = 1.17, fino = false }: Cara) {
  const n = fino ? 32 : 14;
  const m = fino ? 16 : 7;
  const p: THREE.BufferGeometry[] = [
    pieza(esf(0.165, n).scale(0.95, 1.06, 0.97), '#fff', [0, 1.62, 0.01], [0, 0, 0], PIEL),
    pieza(esf(0.1, n).scale(1.05, 0.8, 0.95), '#fff', [0, 1.525, 0.045], [0, 0, 0], PIEL),
    pieza(esf(0.024, m).scale(1, 0.95, 1.1), '#fff', [0, 1.597, 0.172], [0, 0, 0], PIEL),
  ];
  // Los ojos se ponen después de escalar la altura, para que el párpado cierre en OJO_Y.
  const ojo = 1.54 + (OJO_Y - 1.54) / escala;
  for (const s of [-1, 1]) {
    p.push(
      pieza(esf(0.036, m).scale(0.5, 1.1, 0.85), '#fff', [0.156 * s, 1.61, 0.005], [0, 0, 0], PIEL),
      pieza(esf(0.03, m).scale(0.95, 1.12, 0.42), '#fdfcf8', [0.059 * s, ojo, 0.151], [0, 0.36 * s, 0], { parte: 9 }),
      pieza(esf(0.0215, m).scale(0.95, 1.18, 0.45), '#1b100b', [0.057 * s, ojo - 0.001, 0.161], [0, 0.36 * s, 0], { parte: 9 }),
      ...adorno(() => [pieza(esf(0.0068, 6), '#ffffff', [0.057 * s + 0.008, ojo + 0.011, 0.171], [0, 0, 0], { parte: 9 })]),
      pieza(tubo([[0.028 * s, ojo + 0.044, 0.163], [0.06 * s, ojo + 0.054, 0.157], [0.094 * s, ojo + 0.042, 0.137]], [0.0075, 0.009, 0.005], 6, 5), PELO),
      pieza(esf(0.03, m).scale(1, 0.7, 0.3), '#e2826c', [0.099 * s, 1.578, 0.122], [0, 0.66 * s, 0]),
    );
  }
  if (sopla) p.push(pieza(esf(0.021, m).scale(1.25, 0.85, 0.6), '#a9493f', [0, 1.54, 0.148]));
  else {
    p.push(
      pieza(tubo([[-0.05, 1.555, 0.142], [-0.028, 1.537, 0.151], [0, 1.531, 0.154], [0.028, 1.537, 0.151], [0.05, 1.555, 0.142]], [0.006, 0.011, 0.012, 0.011, 0.006], 10, 6), '#8f2f2c'),
      pieza(tubo([[-0.034, 1.548, 0.148], [0, 1.54, 0.158], [0.034, 1.548, 0.148]], [0.004, 0.0065, 0.004], 8, 5), '#fffaf0'),
    );
  }
  if (bigote) p.push(pieza(tubo([[-0.06, 1.557, 0.142], [-0.02, 1.572, 0.163], [0.02, 1.572, 0.163], [0.06, 1.557, 0.142]], [0.006, 0.014, 0.014, 0.006], 10, 6), PELO));

  // Pelo: casquete corrido hacia atrás y detalles según el peinado.
  p.push(pieza(esf(0.176, n).scale(1, 1, 0.97), PELO, [0, 1.655, -0.034]));
  for (const s of [-1, 1]) p.push(pieza(esf(0.034, m).scale(0.5, 1.5, 0.8), PELO, [0.151 * s, 1.655, 0.045]));
  if (pelo === 'corto' && sombrero === 'nada') {
    for (const [x, y, z, r] of [[-0.09, 1.765, 0.085, 0.055], [-0.03, 1.785, 0.1, 0.06], [0.04, 1.78, 0.098, 0.058], [0.1, 1.755, 0.075, 0.05], [0, 1.81, 0.02, 0.075]]) {
      p.push(pieza(esf(r, m).scale(1.1, 0.7, 1), PELO, [x, y, z], [0.4, 0, x * 3]));
    }
  } else if (pelo === 'rizos') {
    const n = detalle === 'bajo' ? 9 : 15;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const atras = Math.sin(a) < 0;
      p.push(pieza(esf(0.062, m), PELO, [Math.cos(a) * 0.15, (atras ? 1.68 : 1.76) + (i % 2) * 0.045, Math.sin(a) * 0.12 - 0.03]));
    }
  } else if (pelo === 'mono') {
    p.push(
      pieza(esf(0.09, m), PELO, [0, 1.77, -0.17]),
      pieza(toro(0.066, 0.022, 6, 14), '#f0327c', [0, 1.74, -0.135], [0.9, 0, 0]),
      pieza(esf(0.075, m).scale(1.5, 0.45, 0.8), PELO, [0.03, 1.765, 0.09], [0.55, 0, -0.18]),
    );
  } else if (pelo === 'trenza') {
    p.push(pieza(esf(0.075, m).scale(1.5, 0.45, 0.8), PELO, [-0.03, 1.765, 0.09], [0.55, 0, 0.18]));
    for (const s of [-1, 1]) {
      for (let i = 0; i < 5; i++) p.push(pieza(esf(0.044 - i * 0.003, m).scale(1, 1.15, 0.9), PELO, [s * (0.14 + i * 0.006), 1.545 - i * 0.058, -0.05 + i * 0.022]));
      p.push(pieza(esf(0.03, m).scale(1.4, 0.7, 1), '#f0327c', [s * 0.166, 1.262, 0.052]));
    }
  }

  if (sombrero === 'toquilla') {
    const ala = [[0.15, 0], [0.24, -0.012], [0.3, 0.004], [0.322, 0.026], [0.318, 0.036], [0.24, 0.006], [0.15, 0.016]];
    const copa = [[0.172, 0], [0.166, 0.07], [0.15, 0.128], [0.112, 0.15], [0.05, 0.126], [0.001, 0.12]];
    p.push(
      pieza(lat(ala, fino ? 40 : 20), '#fbf3da', [0, 1.722, -0.012], [-0.05, 0, 0], { doble: true }),
      pieza(lat(copa, fino ? 32 : 16), '#fbf3da', [0, 1.726, -0.012], [-0.05, 0, 0], { doble: true }),
      pieza(cinta(0.178, 0.009, 0.175, 0.043, fino ? 32 : 16), '#1a1a22', [0, 1.726, -0.012], [-0.05, 0, 0]),
    );
  } else if (sombrero === 'kepis') {
    p.push(
      pieza(cil(0.186, 0.178, 0.135, 18), '#ffffff', [0, 1.765, -0.012], [0, 0, 0], TELA),
      pieza(cil(0.19, 0.19, 0.018, 18), ORO, [0, 1.834, -0.012], [0, 0, 0], { brillo: 0.8 }),
      pieza(cil(0.183, 0.183, 0.03, 18), ORO, [0, 1.712, -0.012], [0, 0, 0], { brillo: 0.8 }),
      pieza(new THREE.CylinderGeometry(0.175, 0.185, 0.014, 16, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 0.72), '#14131a', [0, 1.7, 0.1], [0.3, 0, 0], { brillo: 0.3 }),
      pieza(new THREE.CylinderGeometry(0.034, 0.034, 0.014, 8), ORO, [0, 1.775, 0.176], [Math.PI / 2, 0, 0], METAL),
      pieza(esf(0.04, 8).scale(0.85, 2.3, 0.85), '#fbfaf4', [0, 1.91, 0.12], [-0.1, 0, 0]),
      pieza(esf(0.03, 7), '#f0327c', [0, 1.835, 0.135]),
    );
  }
  for (const g of p) g.translate(0, -1.54, -0.14).scale(escala, escala, escala).translate(0, 1.54, 0.14);
  return p;
}

interface Cuerpo extends Cara {
  falda?: 'corta' | 'baile';
  pantalon?: string;
  /** Uniforme de banda: charreteras, cordones y botonadura. */
  gala?: boolean;
  blusa?: boolean;
}

function cuerpo({ falda, pantalon = '#23222b', gala = false, blusa = false, ...cara }: Cuerpo) {
  const p: THREE.BufferGeometry[] = [];
  for (const [i, x] of [-0.095, 0.095].entries()) {
    const parte = (i + 1) as 1 | 2;
    const piernaPiel = falda ? PIEL : {};
    const s = Math.sign(x);
    p.push(
      pieza(cil(0.094, 0.073, 0.43, 10), pantalon, [x, 0.675, 0], [0, 0, 0], { ...piernaPiel, parte }),
      pieza(cil(0.073, 0.056, 0.4, 10), pantalon, [x, 0.27, 0], [0, 0, 0], { ...piernaPiel, parte }),
      pieza(esf(0.073, 8), pantalon, [x, 0.468, 0], [0, 0, 0], { ...piernaPiel, parte }),
      // Zapato redondeado con suela.
      pieza(esf(0.075, 10).scale(0.88, 0.72, 1.75), falda ? '#7a2230' : '#17161c', [x, 0.062, 0.045], [0, 0, 0], { brillo: 0.25, parte }),
      pieza(new THREE.BoxGeometry(0.12, 0.022, 0.24), '#0d0c10', [x, 0.013, 0.045], [0, 0, 0], { parte }),
    );
    if (gala && !falda) {
      p.push(
        pieza(new THREE.BoxGeometry(0.012, 0.36, 0.034), ORO, [x + s * 0.083, 0.68, 0], [0, 0, s * 0.045], { parte }),
        pieza(new THREE.BoxGeometry(0.012, 0.34, 0.03), ORO, [x + s * 0.065, 0.28, 0], [0, 0, s * 0.045], { parte }),
      );
    }
  }
  // Torso de una sola pieza, con hombros y cintura.
  const tela: Acabado = blusa ? {} : TELA;
  const perfil = [[0.168, 0.8], [0.17, 0.9], [0.182, 1.0], [0.212, 1.16], [0.228, 1.28], [0.212, 1.36], [0.15, 1.41], [0.075, 1.435], [0.001, 1.44]];
  p.push(
    pieza(lat(perfil, 18).scale(1, 1, 0.72), blusa ? '#fdfbf4' : '#ffffff', [0, 0, 0], [0, 0, 0], tela),
    pieza(cil(0.058, 0.066, 0.13, 10), '#fff', [0, 1.455, 0], [0, 0, 0], PIEL),
  );
  if (gala) {
    p.push(
      pieza(cil(0.079, 0.088, 0.06, 12), '#ffffff', [0, 1.42, 0.004], [0, 0, 0], TELA),
      pieza(toro(0.081, 0.008, 5, 14), ORO, [0, 1.448, 0.004], [Math.PI / 2, 0, 0], { brillo: 0.8 }),
      pieza(cinta(0.182, 0.9025, 0.187, 0.9575, 18).scale(1, 1, 0.74), '#fbfaf4'),
      pieza(new THREE.BoxGeometry(0.07, 0.06, 0.015), ORO, [0, 0.93, 0.139], [0, 0, 0], METAL),
    );
    for (let i = 0; i < (detalle === 'alto' ? 4 : 0); i++) {
      const y = 1.04 + i * 0.085;
      const z = 0.142 + i * 0.0075;
      p.push(pieza(tubo([[-0.105, y + 0.02, z - 0.022], [0, y, z + 0.004], [0.105, y + 0.02, z - 0.022]], [0.0075, 0.0075], 6, 4), ORO, [0, 0, 0], [0, 0, 0], { brillo: 0.7 }));
      for (const s of [-1, 0, 1]) p.push(pieza(esf(0.0145, 6), ORO, [0.107 * s, y + (s ? 0.02 : 0), z + (s ? -0.018 : 0.01)], [0, 0, 0], METAL));
    }
    for (const s of [-1, 1]) {
      p.push(pieza(esf(0.075, 10).scale(1.05, 0.34, 0.95), ORO, [0.205 * s, 1.372, 0], [0, 0, -0.32 * s], { brillo: 0.8 }));
      for (let i = 0; i < (detalle === 'alto' ? 6 : 0); i++) {
        const a = -1.2 + i * 0.48;
        p.push(pieza(cil(0.008, 0.006, 0.055, 4), ORO, [s * (0.212 + Math.cos(a) * 0.064), 1.33, Math.sin(a) * 0.066], [0, 0, 0], { brillo: 0.6 }));
      }
    }
  } else if (!blusa) {
    // Camisa: cuello, tapeta y cinturón.
    p.push(
      pieza(toro(0.075, 0.02, 6, 14), '#ffffff', [0, 1.42, 0.008], [Math.PI / 2 + 0.2, 0, 0], TELA),
      pieza(new THREE.BoxGeometry(0.028, 0.36, 0.01), '#e9e4d8', [0, 1.17, 0.156], [-0.1, 0, 0]),
      pieza(cinta(0.177, 0.85, 0.178, 0.89, 18).scale(1, 1, 0.74), '#3a2a20'),
    );
  }
  if (falda === 'corta') {
    p.push(
      pieza(new THREE.CylinderGeometry(0.172, 0.37, 0.46, detalle === 'bajo' ? 12 : 24, detalle === 'bajo' ? 1 : 3), '#ffffff', [0, 0.72, 0], [0, 0, 0], { tinte: 1, parte: 3 }),
      pieza(new THREE.CylinderGeometry(0.357, 0.377, 0.045, detalle === 'bajo' ? 12 : 24, 1), gala ? ORO : '#fbfaf4', [0, 0.515, 0], [0, 0, 0], { parte: 3 }),
    );
  }
  if (falda === 'baile') {
    // Falda amplia con cintas y encaje, blusa bordada y faja.
    p.push(
      pieza(new THREE.CylinderGeometry(0.17, 0.64, 0.5, 40, 6), '#ffffff', [0, 0.72, 0], [0, 0, 0], { tinte: 1, parte: 3 }),
      pieza(new THREE.CylinderGeometry(0.478, 0.512, 0.035, 40, 1), '#ffc62e', [0, 0.603, 0], [0, 0, 0], { parte: 3 }),
      pieza(new THREE.CylinderGeometry(0.55, 0.584, 0.035, 40, 1), '#fbfaf4', [0, 0.533, 0], [0, 0, 0], { parte: 3 }),
      pieza(new THREE.CylinderGeometry(0.64, 0.71, 0.075, 40, 1), '#fbfaf4', [0, 0.44, 0], [0, 0, 0], { parte: 3 }),
      pieza(cinta(0.186, 0.9175, 0.191, 0.9925, 18).scale(1, 1, 0.8), '#f0327c'),
    );
  }
  if (blusa) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      p.push(pieza(esf(0.022, 6), ['#f0327c', '#ffc62e', '#19a06b', '#2b46d6'][i % 4], [Math.cos(a) * 0.158, 1.375 - Math.abs(Math.sin(a)) * 0.012, Math.sin(a) * 0.12]));
    }
  }
  return [...p, ...cabeza(cara)];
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
      pieza(toro(0.055, 0.014, 6, fino ? 24 : 10), ORO, [0.02 + i * 0.07, 0.95, 0.33], [0, 0.4, 0], METAL),
    ]),
  ];
}

/** Sombrero que la pareja lleva en alto. */
function sombreroEnMano(x: number) {
  const m: Acabado = { tinte: 1, parte: 4 };
  return [
    pieza(cil(0.27, 0.27, 0.025, 20), '#ffffff', [x, 2.03, 0.08], [0.5, 0, -0.35], m),
    pieza(cil(0.12, 0.14, 0.13, 14), '#ffffff', [x + 0.03, 2.09, 0.12], [0.5, 0, -0.35], m),
    pieza(cil(0.143, 0.146, 0.03, 14), '#ffc62e', [x + 0.012, 2.05, 0.096], [0.5, 0, -0.35], { parte: 4 }),
  ];
}

const constructores: Record<Tipo, () => THREE.BufferGeometry[]> = {
  flauta: () => [
    ...cuerpo({ gala: true, pelo: 'trenza', falda: 'corta', sopla: true }),
    ...brazo(1, [0.36, 1.2, 0.16], [0.3, 1.5, 0.22], { gala: true }),
    ...brazo(-1, [-0.34, 1.18, 0.16], [0.08, 1.45, 0.25], { gala: true }),
    pieza(cil(0.013, 0.013, 0.66, 8), PLATA, [0.24, 1.53, 0.2], [0, 0, Math.PI / 2], METAL),
  ],
  clarinete: () => [
    ...cuerpo({ gala: true, pelo: 'mono', sopla: true }),
    ...brazo(1, [0.32, 1.06, 0.14], [0.03, 1.2, 0.38], { gala: true }),
    ...brazo(-1, [-0.32, 1.0, 0.18], [-0.03, 1.06, 0.5], { gala: true }),
    pieza(tubo([[0, 1.53, 0.17], [0, 1.25, 0.37], [0, 0.93, 0.6]], [0.012, 0.019, 0.02, 0.022, 0.05], 14, 8), EBANO, [0, 0, 0], [0, 0, 0], { brillo: 0.35 }),
    ...[0.25, 0.5, 0.75].map((t) =>
      pieza(toro(0.024, 0.006, 5, 10), PLATA, [0, 1.53 - 0.6 * t, 0.17 + 0.43 * t], [0.62, 0, 0], METAL),
    ),
  ],
  saxofon: () => [
    ...cuerpo({ gala: true, pelo: 'rizos', sopla: true }),
    ...brazo(1, [0.33, 1.08, 0.12], [0.0, 1.2, 0.3], { gala: true }),
    ...brazo(-1, [-0.34, 1.0, 0.1], [-0.1, 0.96, 0.33], { gala: true }),
    pieza(
      tubo([[0, 1.53, 0.17], [-0.01, 1.55, 0.27], [-0.03, 1.42, 0.31], [-0.09, 1.05, 0.28], [-0.13, 0.82, 0.31], [-0.15, 0.76, 0.41], [-0.14, 0.9, 0.49], [-0.12, 1.12, 0.55]],
        [0.012, 0.018, 0.025, 0.036, 0.048, 0.058, 0.07, 0.125], 34, 10),
      ORO, [0, 0, 0], [0, 0, 0], METAL),
    ...[0.2, 0.4, 0.6, 0.8].map((t) =>
      pieza(cil(0.02, 0.02, 0.02, 8), PLATA, [-0.03 - 0.07 * t, 1.42 - 0.5 * t, 0.345 - 0.02 * t], [Math.PI / 2, 0, 0], METAL)),
  ],
  trompeta: () => [
    ...cuerpo({ gala: true, sombrero: 'kepis', sopla: true }),
    ...brazo(1, [0.36, 1.24, 0.2], [0.04, 1.5, 0.42], { gala: true }),
    ...brazo(-1, [-0.36, 1.24, 0.2], [-0.04, 1.49, 0.38], { gala: true }),
    pieza(cil(0.012, 0.012, 0.42, 8), ORO, [0, 1.555, 0.38], [Math.PI / 2, 0, 0], METAL),
    pieza(campana(0.082, 0.014, 0.3, 16, 8), ORO, [0, 1.555, 0.56], [0, 0, 0], METAL),
    pieza(tubo([[0, 1.55, 0.3], [0, 1.46, 0.26], [0, 1.44, 0.4], [0, 1.46, 0.6], [0, 1.55, 0.58]], [0.012, 0.012], 20, 6), ORO, [0, 0, 0], [0, 0, 0], METAL),
    ...[0, 1, 2].map((i) => pieza(cil(0.017, 0.017, 0.15, 8), PLATA, [0, 1.51, 0.38 + i * 0.045], [0, 0, 0], METAL)),
  ],
  trombon: () => [
    ...cuerpo({ gala: true, sombrero: 'toquilla', sopla: true }),
    ...brazo(1, [0.32, 1.22, 0.3], [0.05, 1.42, 0.66], { gala: true }),
    ...brazo(-1, [-0.34, 1.24, 0.14], [-0.1, 1.5, 0.28], { gala: true }),
    pieza(tubo([[0, 1.54, 0.18], [0.02, 1.5, 0.7], [0.03, 1.46, 1.08], [0.03, 1.38, 1.1], [0.02, 1.41, 0.7], [-0.02, 1.46, 0.3]], [0.013, 0.013], 30, 7), ORO, [0, 0, 0], [0, 0, 0], METAL),
    pieza(tubo([[-0.02, 1.46, 0.3], [-0.12, 1.5, -0.12], [-0.18, 1.6, -0.24], [-0.2, 1.66, -0.1], [-0.2, 1.63, 0.3]], [0.014, 0.016, 0.02, 0.026], 26, 8), ORO, [0, 0, 0], [0, 0, 0], METAL),
    pieza(campana(0.125, 0.026, 0.36, 18, 8), ORO, [-0.2, 1.63, 0.28], [0.04, 0, 0], METAL),
  ],
  sousafon: () => [
    ...cuerpo({ gala: true, sopla: true, escala: 1.06 }),
    ...brazo(1, [0.3, 1.04, 0.2], [0.1, 1.2, 0.36], { gala: true }),
    ...brazo(-1, [-0.34, 1.06, 0.14], [-0.24, 0.94, 0.33], { gala: true }),
    ...sousafon(),
  ],
  solista: () => [
    ...cuerpo({ gala: true, sopla: true, escala: 1.06, fino: true }),
    ...brazo(1, [0.3, 1.04, 0.2], [0.1, 1.2, 0.36], { gala: true }),
    ...brazo(-1, [-0.34, 1.06, 0.14], [-0.24, 0.94, 0.33], { gala: true }),
    ...sousafon(true),
  ],
  redoblante: () => [
    ...cuerpo({ gala: true, sombrero: 'kepis' }),
    ...brazo(1, [0.34, 1.06, 0.08], [0.17, 1.04, 0.34], { parte: 6, gala: true }),
    ...brazo(-1, [-0.34, 1.06, 0.08], [-0.17, 1.04, 0.34], { parte: 7, gala: true }),
    pieza(cil(0.2, 0.2, 0.17, 20), PLATA, [0, 0.86, 0.4], [0.18, 0, 0], { brillo: 0.8 }),
    pieza(cil(0.197, 0.197, 0.18, 20), '#fbfaf4', [0, 0.862, 0.4], [0.18, 0, 0]),
    pieza(cil(0.01, 0.007, 0.36, 6), '#e6c48c', [0.1, 1.0, 0.46], [1.25, 0, -0.35], { parte: 6 }),
    pieza(cil(0.01, 0.007, 0.36, 6), '#e6c48c', [-0.1, 1.02, 0.46], [1.15, 0, 0.35], { parte: 7 }),
  ],
  bombo: () => [
    ...cuerpo({ gala: true, sombrero: 'kepis' }),
    ...brazo(1, [0.42, 1.12, 0.12], [0.44, 1.06, 0.36], { gala: true }),
    ...brazo(-1, [-0.42, 1.12, 0.12], [-0.44, 1.12, 0.36], { gala: true }),
    ...bomboPiezas('#c81f3a').map((g) => g.scale(0.42, 0.42, 0.42).rotateY(Math.PI / 2).translate(0, 1.02, 0.55)),
    pieza(esf(0.055, 8), '#fbfaf4', [0.36, 1.08, 0.6]),
    pieza(cil(0.012, 0.012, 0.26, 6), '#e6c48c', [0.41, 1.07, 0.48], [1.3, 0, 0.4]),
  ],
  platillos: () => [
    ...cuerpo({ gala: true, sombrero: 'kepis' }),
    ...brazo(1, [0.36, 1.12, 0.2], [0.13, 1.26, 0.42], { parte: 8, gala: true }),
    ...brazo(-1, [-0.36, 1.12, 0.2], [-0.13, 1.26, 0.42], { parte: 8, gala: true }),
    ...[1, -1].map((s) =>
      pieza(new THREE.LatheGeometry([new THREE.Vector2(0.001, 0.05), new THREE.Vector2(0.05, 0.03), new THREE.Vector2(0.06, 0.012), new THREE.Vector2(0.21, 0)], 24), ORO, [0.08 * s, 1.28, 0.46], [0, 0, (-Math.PI / 2) * s + 0.12 * s], { ...METAL, parte: 8, doble: true })),
  ],
  director: () => [
    ...cuerpo({ gala: true, pantalon: '#17161c' }),
    ...brazo(1, [0.4, 1.4, 0.16], [0.42, 1.72, 0.34], { parte: 4, gala: true }),
    ...brazo(-1, [-0.4, 1.3, 0.2], [-0.36, 1.5, 0.42], { parte: 5, gala: true }),
    pieza(cil(0.006, 0.003, 0.36, 5), '#fbfaf4', [0.42, 1.84, 0.46], [0.8, 0, 0], { parte: 4 }),
  ],
  publico: () => [
    ...cuerpo({ sombrero: 'toquilla', pantalon: '#3a4157' }),
    ...brazo(1, [0.32, 1.42, 0.08], [0.24, 1.74, 0.2], { parte: 4 }),
    ...brazo(-1, [-0.32, 1.42, 0.08], [-0.24, 1.74, 0.2], { parte: 5 }),
  ],
  publica: () => [
    ...cuerpo({ pelo: 'mono', falda: 'corta' }),
    ...brazo(1, [0.34, 1.42, 0.06], [0.3, 1.8, 0.1], { parte: 4 }),
    ...brazo(-1, [-0.34, 1.42, 0.06], [-0.3, 1.8, 0.1], { parte: 5 }),
  ],
  // Ruana de lana, sombrero y bigote.
  ruana: () => [
    ...cuerpo({ sombrero: 'toquilla', bigote: true, pantalon: '#2f2a2a' }),
    pieza(new THREE.CylinderGeometry(0.13, 0.47, 0.6, 22, 3).scale(1, 1, 0.8), '#ffffff', [0, 1.13, 0], [0, 0, 0], TELA),
    pieza(new THREE.CylinderGeometry(0.412, 0.44, 0.05, 22, 1).scale(1, 1, 0.8), '#fbf3da', [0, 0.92, 0]),
    pieza(new THREE.CylinderGeometry(0.361, 0.378, 0.03, 22, 1).scale(1, 1, 0.8), '#fbf3da', [0, 1.02, 0]),
    ...[-1, 1].map((s) => pieza(esf(0.05, 8), '#fff', [0.36 * s, 0.84, 0.12], [0, 0, 0], PIEL)),
  ],
  // Bandera de Nariño: amarillo arriba y verde abajo.
  bandera: () => [
    ...cuerpo({ pelo: 'rizos', pantalon: '#3a4157' }),
    ...brazo(1, [0.36, 1.36, 0.1], [0.3, 1.66, 0.2]),
    ...brazo(-1, [-0.3, 1.16, 0.2], [0.22, 1.3, 0.24]),
    pieza(cil(0.014, 0.014, 1.75, 6), '#e6c48c', [0.3, 2.05, 0.21]),
    pieza(new THREE.PlaneGeometry(0.95, 0.32, 12, 2), '#ffd02e', [0.785, 2.72, 0.21], [0, 0, 0], { parte: 10, doble: true }),
    pieza(new THREE.PlaneGeometry(0.95, 0.32, 12, 2), '#17964f', [0.785, 2.4, 0.21], [0, 0, 0], { parte: 10, doble: true }),
  ],
  bailarina: () => [
    ...cuerpo({ pelo: 'trenza', falda: 'baile', blusa: true }),
    ...brazo(1, [0.34, 1.56, 0.02], [0.3, 1.96, 0.06], { tela: {}, parte: 4 }),
    ...brazo(-1, [-0.4, 1.12, 0.06], [-0.52, 0.86, 0.12], { tela: {} }),
    ...sombreroEnMano(0.32),
  ],
  bailarin: () => [
    ...cuerpo({ blusa: true, pantalon: '#2c2d3b' }),
    ...brazo(1, [0.34, 1.56, 0.02], [0.28, 1.96, 0.06], { tela: {}, parte: 4 }),
    ...brazo(-1, [-0.34, 1.56, 0.02], [-0.28, 1.94, 0.06], { tela: {}, parte: 5 }),
    ...sombreroEnMano(0.3),
    pieza(cil(0.192, 0.184, 0.085, 16).scale(1, 1, 0.8), '#ffffff', [0, 0.89, 0], [0, 0, 0], TELA),
    // Pañuelo al cuello.
    pieza(new THREE.ConeGeometry(0.13, 0.17, 3).scale(1, 1, 0.4), '#ffffff', [0, 1.31, 0.135], [Math.PI - 0.12, 0, 0], TELA),
  ],
};

/** Bombo de radio 1 con el parche mirando a +z. */
export function bomboPiezas(color: string, apagado = false) {
  const aro = apagado ? '#26262c' : '#f3c33c';
  const g = [
    pieza(new THREE.CylinderGeometry(0.96, 0.96, 0.9, 36, 1, true), color, [0, 0, 0], [Math.PI / 2, 0, 0], { brillo: 0.15 }),
    pieza(new THREE.CircleGeometry(0.95, 36), apagado ? '#34343b' : '#fbf8ec', [0, 0, 0.44]),
    pieza(new THREE.CircleGeometry(0.95, 36), apagado ? '#34343b' : '#fbf8ec', [0, 0, -0.44], [0, Math.PI, 0]),
    pieza(toro(0.97, 0.055, 8, 40), aro, [0, 0, 0.45]),
    pieza(toro(0.97, 0.055, 8, 40), aro, [0, 0, -0.45]),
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

const cache = new Map<string, THREE.BufferGeometry>();
function geometria(t: Tipo, d: Detalle) {
  let g = cache.get(t + d);
  if (!g) {
    detalle = d;
    g = unir(constructores[t]());
    detalle = 'alto';
    cache.set(t + d, g);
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
let materialGente: THREE.Material | undefined;

/** Grupo de personas dibujado con una malla instanciada por tipo. */
export class Gente {
  readonly grupo = new THREE.Group();
  readonly personas: Persona[];
  private mallas = new Map<Tipo, { malla: THREE.InstancedMesh; indices: number[] }>();
  private o = new THREE.Object3D();

  constructor(personas: Persona[], sombra = true, detalle: Detalle = 'alto') {
    this.personas = personas;
    materialGente ??= crearMaterial(true);
    const porTipo = new Map<Tipo, number[]>();
    personas.forEach((p, i) => porTipo.set(p.tipo, [...(porTipo.get(p.tipo) ?? []), i]));
    const c = new THREE.Color();
    for (const [tipo, indices] of porTipo) {
      const g = geometria(tipo, detalle).clone();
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
