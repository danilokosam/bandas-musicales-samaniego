import * as THREE from 'three';
import { EDICIONES, HISTORIAL, MUNICIPIOS, ganador } from '../data/tipos';
import { bomboPiezas } from './musicos';
import { crearMaterial, dibujarSol, lienzo, pieza, unir } from './util';

const ESCALA = 0.36;
/** De sin registro a más victorias; un solo tono que se calienta. */
const RAMPA = ['#24625c', '#c98a22', '#e8a52a', '#f7bd34', '#ffd45c'];
export const ALTO = (n: number) => 0.45 + n * 0.62;

export interface Mapa {
  grupo: THREE.Group;
  piezas: THREE.Mesh[];
  /** Resalta un municipio; devuelve el punto donde poner su etiqueta. */
  resaltar(nombre: string | null): void;
  ancla(nombre: string): THREE.Vector3;
  animar(dt: number, visible: number): void;
}

export function crearMapa(): Mapa {
  const grupo = new THREE.Group();
  const piezas: THREE.Mesh[] = [];
  const estado = new Map<string, { m: THREE.Mesh; borde: THREE.LineSegments; alto: number; alza: number; color: THREE.Color; orden: number }>();
  const samaniego = MUNICIPIOS.find((m) => m.nombre === 'Samaniego')!;

  for (const mun of MUNICIPIOS) {
    const n = HISTORIAL.get(mun.nombre)?.primeros ?? 0;
    const formas = mun.poligonos.map((pol) => new THREE.Shape(pol.map(([x, y]) => new THREE.Vector2(x * ESCALA, y * ESCALA))));
    const g = new THREE.ExtrudeGeometry(formas, { depth: 1, bevelEnabled: false }).rotateX(-Math.PI / 2);
    const podio = HISTORIAL.has(mun.nombre);
    const color = new THREE.Color(n === 0 ? (podio ? '#3a8a78' : RAMPA[0]) : RAMPA[Math.min(4, Math.ceil(n / 2.3))]);
    if (mun === samaniego) color.set('#f0327c');
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05 }));
    m.castShadow = m.receiveShadow = true;
    m.userData.municipio = mun.nombre;
    const borde = new THREE.LineSegments(new THREE.EdgesGeometry(g, 30), new THREE.LineBasicMaterial({ color: '#0d1f2c', transparent: true, opacity: 0.55 }));
    m.add(borde);
    grupo.add(m);
    piezas.push(m);
    const d = Math.hypot(mun.centro[0] - samaniego.centro[0], mun.centro[1] - samaniego.centro[1]);
    estado.set(mun.nombre, { m, borde, alto: ALTO(n), alza: 0, color: color.clone(), orden: d });
  }

  // Mesa lacada con el sol, como una pieza de barniz de Pasto.
  const mesa = new THREE.Mesh(
    new THREE.CylinderGeometry(25, 25.6, 0.8, 72),
    [
      new THREE.MeshStandardMaterial({ color: '#5a1424', roughness: 0.3 }),
      new THREE.MeshStandardMaterial({
        roughness: 0.38,
        map: lienzo(1024, 1024, (c, w) => {
          c.fillStyle = '#14233a';
          c.fillRect(0, 0, w, w);
          c.strokeStyle = '#c98a22';
          c.lineWidth = 5;
          for (const r of [494, 470]) { c.beginPath(); c.arc(w / 2, w / 2, r, 0, 7); c.stroke(); }
          for (let i = 0; i < 48; i++) {
            const a = (i / 48) * Math.PI * 2;
            c.fillStyle = ['#c98a22', '#a3283f', '#2f8f7a'][i % 3];
            dibujarSol(c, w / 2 + Math.cos(a) * 482, w / 2 + Math.sin(a) * 482, 10);
            c.fill();
          }
          c.globalAlpha = 0.5;
          c.strokeStyle = '#2b4a66';
          c.lineWidth = 3;
          for (let i = 1; i < 6; i++) { dibujarSol(c, w / 2, w / 2, i * 78); c.stroke(); }
        }),
      }),
      new THREE.MeshStandardMaterial({ color: '#111' }),
    ],
  );
  mesa.position.y = -0.41;
  mesa.receiveShadow = true;
  grupo.add(mesa);

  let activo: string | null = null;
  const blanco = new THREE.Color('#ffffff');
  let entrada = 0;
  return {
    grupo,
    piezas,
    resaltar(n) {
      activo = n;
    },
    ancla(n) {
      const mun = MUNICIPIOS.find((m) => m.nombre === n)!;
      const e = estado.get(n)!;
      return new THREE.Vector3(mun.centro[0] * ESCALA, e.m.scale.y + 0.3, -mun.centro[1] * ESCALA).applyMatrix4(grupo.matrixWorld);
    },
    animar(dt, visible) {
      entrada = THREE.MathUtils.damp(entrada, visible, 1.5, dt);
      for (const [n, e] of estado) {
        // Los municipios crecen en onda desde Samaniego.
        const k = THREE.MathUtils.smoothstep(entrada * 75 - e.orden * 0.75, 0, 16);
        e.alza = THREE.MathUtils.damp(e.alza, n === activo ? 1 : 0, 10, dt);
        e.m.scale.y = Math.max(0.05, e.alto * k + e.alza * 0.9);
        const mat = e.m.material as THREE.MeshStandardMaterial;
        mat.color.copy(e.color).lerp(blanco, e.alza * 0.12);
      }
    },
  };
}

export interface Bombos {
  grupo: THREE.Group;
  mallas: THREE.Mesh[];
  elegir(i: number, golpe?: boolean): void;
  /** Altura del bombo elegido, para que la cámara lo siga. */
  altura(): number;
  animar(dt: number, reducido: boolean): void;
}

/** Los 44 años como una espiral de bombos; 1994 y 2023 quedan sin parche. */
export function crearBombos(): Bombos {
  const grupo = new THREE.Group();
  const mallas: THREE.Mesh[] = [];
  const material = crearMaterial(false);
  const POR_VUELTA = 11;
  const RADIO = 6.4;
  const PASO = 0.36;
  const COLOR: Record<string, string> = {
    Puerres: '#c22f3d', Samaniego: '#f0327c', 'Los Andes': '#1c6f86', Pasto: '#2b46d6', Imués: '#d98a1f', Pupiales: '#1f7a55', Gualmatán: '#6a3fa0', Ancuyá: '#2f8f7a',
  };
  const y0 = -((EDICIONES.length - 1) * PASO) / 2;
  // Los bombos del mismo color comparten figura.
  const figuras = new Map<string, THREE.BufferGeometry>();
  const cuero = new THREE.CircleGeometry(0.9, 40);
  EDICIONES.forEach((e, i) => {
    const apagado = e.estado === 'no-realizada';
    const sin = e.estado === 'sin-datos';
    const g = ganador(e);
    const color = apagado ? '#1b1b20' : sin ? '#8b8f98' : (g?.municipio && COLOR[g.municipio]) || '#a4602c';
    if (!figuras.has(color)) figuras.set(color, unir(bomboPiezas(color, apagado)));
    const m = new THREE.Mesh(figuras.get(color)!, material);
    const parche = new THREE.Mesh(
      cuero,
      new THREE.MeshStandardMaterial({
        roughness: 0.9,
        map: lienzo(256, 256, (c, w) => {
          c.fillStyle = apagado ? '#2a2a31' : '#fbf8ec';
          c.fillRect(0, 0, w, w);
          if (!apagado) {
            c.strokeStyle = color;
            c.lineWidth = 7;
            dibujarSol(c, w / 2, w / 2, 118);
            c.stroke();
          }
          c.fillStyle = apagado ? '#77777f' : '#16202e';
          c.textAlign = 'center';
          c.font = '900 72px "Anybody Variable", sans-serif';
          c.fillText(String(e.anio), w / 2, 142, 200);
          c.font = '700 28px "Anybody Variable", sans-serif';
          c.fillStyle = apagado ? '#77777f' : color;
          c.fillText(e.romano ?? 'silencio', w / 2, 184, 150);
        }),
      }),
    );
    parche.position.z = 0.452;
    m.add(parche);
    const a = (i / POR_VUELTA) * Math.PI * 2;
    m.position.set(Math.sin(a) * RADIO, y0 + i * PASO, Math.cos(a) * RADIO);
    m.rotation.y = a;
    m.castShadow = true;
    m.userData.edicion = i;
    parche.userData.edicion = i;
    mallas.push(m);
    grupo.add(m);
  });

  let sel = EDICIONES.length - 1;
  let giro = -(sel / POR_VUELTA) * Math.PI * 2;
  let y = y0 + sel * PASO;
  let golpe = 0;
  return {
    grupo,
    mallas,
    elegir(i, conGolpe = true) {
      sel = i;
      if (conGolpe) golpe = 1;
    },
    altura: () => y,
    animar(dt, reducido) {
      const meta = -(sel / POR_VUELTA) * Math.PI * 2;
      const lam = reducido ? 60 : 5;
      giro = THREE.MathUtils.damp(giro, meta, lam, dt);
      y = THREE.MathUtils.damp(y, y0 + sel * PASO, lam, dt);
      golpe = THREE.MathUtils.damp(golpe, 0, 6, dt);
      grupo.rotation.y = giro;
      mallas.forEach((m, i) => {
        const activo = i === sel ? 1 : 0;
        const s = THREE.MathUtils.damp(m.scale.x, 0.82 + activo * 0.55, 9, dt);
        m.scale.setScalar(s);
        const a = m.rotation.y;
        const r = RADIO + (s - 0.82) * 3.2 + (activo ? Math.sin(golpe * 9) * golpe * 0.22 : 0);
        m.position.x = Math.sin(a) * r;
        m.position.z = Math.cos(a) * r;
      });
    },
  };
}

/** Suelo oscuro y brillante bajo la espiral, para que no flote en el vacío. */
export function crearEspejo() {
  const g = unir([
    pieza(new THREE.CylinderGeometry(9.2, 9.6, 0.5, 64), '#5a1424', [0, 0, 0], [0, 0, 0], { brillo: 0.3 }),
    pieza(new THREE.TorusGeometry(9.25, 0.12, 8, 80), '#c98a22', [0, 0.25, 0], [Math.PI / 2, 0, 0], { brillo: 1 }),
  ]);
  return new THREE.Mesh(g, crearMaterial(false));
}
