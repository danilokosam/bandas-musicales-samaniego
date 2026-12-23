import * as THREE from 'three';
import { Gente, type Persona, type Tipo } from './musicos';
import { RONDA, enTarima, manzanas, piezasParque, pisosParque } from './parque';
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

const FACHADAS = ['#f4ede0', '#e8a83a', '#4f9f86', '#d9743f', '#6fa9d6', '#efe3c4', '#86a83a', '#b9795c', '#f7f3ea', '#3d86c6', '#c9cdd0', '#ad6d52'];
const MADERAS = ['#5b3222', '#1e5a4e', '#7a2230', '#27426b', '#3b2a22'];

/**
 * Casa de frente hacia +z, con la fachada en z = 0. Cada capa sale al menos 3 cm más que
 * la de atrás; más juntas, de lejos parpadean.
 */
function casa(r: () => number, ancho: number, pisos: number): THREE.BufferGeometry[] {
  const p: THREE.BufferGeometry[] = [];
  const h = pisos * 2.9;
  const fondo = 8;
  const color = FACHADAS[Math.floor(r() * FACHADAS.length)];
  const madera = MADERAS[Math.floor(r() * MADERAS.length)];
  p.push(
    pieza(caja(ancho, h, fondo), color, [0, h / 2, -fondo / 2]),
    pieza(caja(ancho, 0.7, 0.08), madera, [0, 0.35, 0]),
  );
  if (pisos < 3 && r() < 0.5) {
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
        p.push(pieza(caja(1.25, 2.3, 0.1), '#f7f2e6', [x, 1.15, 0.03]), pieza(caja(1, 2.15, 0.14), madera, [x, 1.08, 0.05]));
        continue;
      }
      if (piso === 0 && r() < 0.35) {
        // Local con toldo.
        const toldo = ['#d8303f', '#2456c9', '#f0b429', '#1f8a5b'][Math.floor(r() * 4)];
        p.push(
          pieza(caja(1.6, 2.1, 0.1), '#ffdf9a', [x, 1.05, 0.05], [0, 0, 0], { luz: 1 }),
          pieza(caja(1.9, 0.07, 1.1), toldo, [x, 2.35, 0.5], [0.32, 0, 0]),
        );
        continue;
      }
      const prende = r() < 0.6 ? 0.9 : 0.05;
      p.push(
        pieza(caja(1.05, 1.35, 0.08), '#f7f2e6', [x, y + 1.65, 0.03]),
        pieza(caja(0.82, 1.12, 0.1), prende > 0.5 ? '#8a7d68' : '#33475a', [x, y + 1.65, 0.05], [0, 0, 0], { luz: prende * 2 }),
        pieza(caja(0.05, 1.12, 0.12), '#f7f2e6', [x, y + 1.65, 0.08]),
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
    const pisos = 1 + Math.floor(r() * 3.3);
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
    else p.push(pieza(new THREE.CircleGeometry(0.27, 3, -Math.PI / 2).scale(0.8, 1.1, 1), colores[i % 6], [v.x, v.y - 0.16, v.z], [0, ang, 0], { doble: true }));
  }
  p.push(pieza(tubo(pts, [0.014, 0.014], n, 3), '#3a3a40'));
  return p;
}

export const UNIFORMES = ['#8e1d33', '#1f3f8f', '#f3f1ea', '#1f7a55', '#d98a1f', '#4a2a6e', '#c22f3d', '#2a2d3a'];
export const RUTA = { x: 37, desde: 96, hasta: -30 };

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

export function crearPueblo(ligero: boolean): Pueblo {
  const r = azar(1983);
  const grupo = new THREE.Group();
  const material = crearMaterial(false);
  const estatico: THREE.BufferGeometry[] = [];

  estatico.push(...piezasParque(r, ligero));

  // Casas alrededor del parque y a los dos lados de la calle del desfile.
  const sube = (g: THREE.BufferGeometry) => mover(g, 0, 1.68, 0);
  estatico.push(
    ...cuadra(r, -30, 38, 51, 'x', Math.PI),
    ...cuadra(r, -40, 12, 24, 'z', Math.PI / 2),
    ...cuadra(r, -40, -46, 26, 'z', Math.PI / 2),
    ...cuadra(r, -1, -38, 31, 'x', 0).map(sube),
    ...cuadra(r, 44, -52, 164, 'z', -Math.PI / 2),
    ...cuadra(r, 30, 38, 70, 'z', Math.PI / 2),
  );
  if (!ligero) estatico.push(...cuadra(r, 62, -40, 110, 'z', Math.PI / 2));
  grupo.add(manzanas(r, ligero));

  // Calle, andenes y plaza.
  estatico.push(
    pieza(caja(200, 0.04, 200), '#98948b', [0, -0.03, 0]),
    pieza(caja(9, 0.08, 190), '#5b5c63', [RUTA.x, 0, 20]),
    pieza(caja(2.4, 0.24, 190), '#b7b0a3', [RUTA.x - 5.4, 0.02, 20]),
    pieza(caja(2.6, 0.24, 190), '#b7b0a3', [RUTA.x + 5.8, 0.02, 20]),
    pieza(caja(62, 0.08, 6.5), '#66676d', [0, 0, 33.6]),
    pieza(caja(5.6, 0.08, 78), '#66676d', [-36.6, 0, 0]),
  );
  for (let i = 0; i < 28; i++) estatico.push(pieza(caja(0.16, 0.02, 2.4), '#e9c94d', [RUTA.x, 0.05, -60 + i * 6]));

  // Monte bajo alrededor del pueblo.
  for (let i = 0; i < (ligero ? 26 : 70); i++) {
    const a = r() * Math.PI * 2;
    const d = 108 + r() * 34;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    if (Math.abs(x - RUTA.x) < 16) continue;
    estatico.push(...arbol(r, 5 + r() * 5).map((g) => mover(g, x, 0, z)));
  }

  // Banderines en la calle.
  const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  for (let z = -22; z < 94; z += ligero ? 14 : 9) {
    estatico.push(...guirnalda(P(30.6, 5.8 + r(), z), P(43.6, 5.8 + r(), z + 2), 0.9));
  }

  const malla = new THREE.Mesh(unir(estatico), material);
  malla.castShadow = true;
  malla.receiveShadow = true;
  grupo.add(malla);

  grupo.add(pisosParque(ligero));

  // Pendón de la tarima.
  const pendon = new THREE.Mesh(
    new THREE.PlaneGeometry(13.4, 4.6),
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
  const [px, pz] = enTarima(0, -4.15);
  pendon.position.set(px, 5.5, pz);
  pendon.rotation.y = Math.PI;
  grupo.add(pendon);

  const valle = crearValle(4.7, 100, 760, ligero ? 84 : 190, 96);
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
  const suma = (x: number, z: number, giro: number, y = 0.05) => {
    const tipo = cualquiera();
    publico.push({ tipo, x, z, giro: giro + (r() - 0.5) * 0.7, color: tipo === 'ruana' ? lanas[Math.floor(r() * 5)] : colores[Math.floor(r() * 8)], escala: 0.78 + r() * 0.26, fase: r() * 6, y });
  };
  const paso = ligero ? 2.6 : 1.35;
  for (let z = -24; z < 92; z += paso) {
    if (r() < 0.8) suma(31.4 + r() * 0.9, z, Math.PI / 2);
    if (r() < 0.8) suma(42.2 + r() * 0.8, z + 0.5, -Math.PI / 2);
  }
  publico = enPlaza;
  for (let i = 0; i < (ligero ? 40 : 120); i++) {
    const [x, z] = enTarima((r() - 0.5) * 21, 11.4 + Math.pow(r(), 1.4) * 7);
    suma(x, z, 0);
  }
  // Los que miran desde las gradas.
  for (let i = 0; i < (ligero ? 14 : 34); i++) {
    const g = i % 4;
    suma(5 + r() * 24, -29.4 - g * 1.1, 0, 0.42 * (g + 1));
  }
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
  const musicos: Persona[] = [];
  const fila = (tipos: Tipo[], z: number, y: number, ancho: number) =>
    tipos.forEach((tipo, i) => {
      const x = (i - (tipos.length - 1) / 2) * (ancho / Math.max(1, tipos.length - 1));
      const [px, pz] = enTarima(x, z);
      musicos.push({ tipo, x: px, y, z: pz, giro: Math.PI - x * 0.035, color: '#8e1d33', fase: (i % 2) * 0.4 });
    });
  fila(['flauta', 'flauta', 'clarinete', 'clarinete', 'clarinete', 'clarinete'], 2.4, 1.18, 10);
  fila(['saxofon', 'saxofon', 'saxofon', 'trombon', 'trombon', 'trombon'], 0.15, 1.63, 10.6);
  fila(['trompeta', 'trompeta', 'trompeta', 'trompeta', 'platillos', 'redoblante'], -1.6, 2.08, 10.8);
  fila(['sousafon', 'sousafon', 'sousafon', 'bombo'], -3.35, 2.53, 9.4);
  const banda = new Gente(musicos, !ligero, ligero ? 'medio' : 'alto');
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
        p.x = RONDA.x + Math.cos(a) * radio;
        p.z = RONDA.z + Math.sin(a) * radio;
        p.giro = p.tipo === 'bailarina' ? pulso * 0.8 + i : -a - Math.PI / 2;
      });
      danza.actualizar();
    },
  };
}
