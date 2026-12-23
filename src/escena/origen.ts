import * as THREE from 'three';
import { Gente, type Persona, type Tipo } from './musicos';
import { guirnalda, crearValle } from './pueblo';
import { azar, crearMaterial, lienzo, mover, pieza, tubo, unir } from './util';

const caja = (a: number, h: number, f: number) => new THREE.BoxGeometry(a, h, f);
const cil = (r1: number, r2: number, h: number, l = 14) => new THREE.CylinderGeometry(r1, r2, h, l);

/** 1983: la primera tarima, sobre tanques de agua y adornada con esteras. */
export function crearOrigen(ligero: boolean) {
  const r = azar(604);
  const grupo = new THREE.Group();
  const p: THREE.BufferGeometry[] = [];

  // Tanques llenos de agua, en cuatro filas.
  const colores = ['#2f6f9c', '#b8452f', '#3d7d5a', '#c9952d', '#58626e'];
  for (let i = 0; i < 7; i++) {
    for (let j = 0; j < 4; j++) {
      const x = -4.8 + i * 1.6;
      const z = -2.7 + j * 1.8;
      const c = colores[Math.floor(r() * colores.length)];
      p.push(pieza(cil(0.58, 0.58, 1.5, 20), c, [x, 0.75, z], [0, r() * 3, 0], { brillo: 0.22 }));
      for (const y of [0.04, 0.5, 1, 1.46]) p.push(pieza(new THREE.TorusGeometry(0.59, 0.03, 5, 20), c, [x, y, z], [Math.PI / 2, 0, 0], { brillo: 0.25 }));
    }
  }
  // Tablones, dispares a propósito.
  for (let i = 0; i < 15; i++) {
    p.push(pieza(caja(0.72, 0.1, 7.6 + r() * 0.5), ['#a4713f', '#8e5e33', '#b98450', '#7d5230'][i % 4], [-5.2 + i * 0.745, 1.57 + r() * 0.03, (r() - 0.5) * 0.2]));
  }
  // Postes y techo ligero de esteras.
  for (const x of [-5.3, 0, 5.3]) p.push(pieza(cil(0.07, 0.09, 4.4, 7), '#7a5534', [x, 3.6, -3.5]));
  p.push(pieza(caja(11, 0.1, 0.1), '#7a5534', [0, 5.7, -3.5]));

  const tejido = lienzo(512, 512, (c, w) => {
    c.fillStyle = '#d9b46a';
    c.fillRect(0, 0, w, w);
    for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) {
      const h = (i + j) % 2;
      c.fillStyle = h ? '#e8c983' : '#bf9448';
      c.fillRect(i * 16 + 1, j * 16 + 1, 14, 14);
      c.fillStyle = 'rgba(90,55,20,.28)';
      for (let k = 0; k < 3; k++) h ? c.fillRect(i * 16, j * 16 + 3 + k * 5, 16, 1) : c.fillRect(i * 16 + 3 + k * 5, j * 16, 1, 16);
    }
  });
  const matEstera = new THREE.MeshStandardMaterial({ map: tejido, roughness: 0.95, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) {
    const e = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 3.7), matEstera);
    e.position.set(-4.4 + i * 2.2, 3.75 + (i % 2) * 0.12, -3.42 + (i % 2) * 0.05);
    e.rotation.z = (r() - 0.5) * 0.05;
    e.castShadow = true;
    grupo.add(e);
  }
  for (let i = 0; i < 4; i++) {
    const e = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.95), matEstera);
    e.position.set(-4 + i * 2.66, 1.1, 3.95);
    e.rotation.x = -0.05;
    grupo.add(e);
  }

  // Seis banderas: las seis bandas participantes de la primera edición.
  const participantes = ['Ancuyá', 'Puerres', 'Samaniego', 'Guachucal', 'Buesaco', 'Ospina'];
  const tonos = ['#1f7a55', '#c22f3d', '#2b46d6', '#d98a1f', '#8e1d33', '#1c6f86'];
  const telas: THREE.Mesh[] = [];
  participantes.forEach((n, i) => {
    const x = i < 3 ? -12.5 + i * 2.7 : 7.1 + (i - 3) * 2.7;
    const z = 1.5 - (i < 3 ? 2 - i : i - 3) * -1.1;
    p.push(pieza(cil(0.045, 0.06, 5.6, 7), '#efe6d2', [x, 2.8, z]));
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 1.15, 12, 1).translate(1.05, 0, 0),
      new THREE.MeshStandardMaterial({
        side: THREE.DoubleSide,
        roughness: 0.9,
        map: lienzo(420, 230, (c, w, h) => {
          c.fillStyle = tonos[i];
          c.fillRect(0, 0, w, h);
          c.fillStyle = '#fbf8ec';
          c.fillRect(0, h - 26, w, 10);
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.font = '800 66px "Anybody Variable", sans-serif';
          c.fillText(n, w / 2, h / 2 - 10, w - 34);
        }),
      }),
    );
    m.position.set(x, 4.95, z);
    m.castShadow = true;
    telas.push(m);
    grupo.add(m);
  });

  // Puestos de la plaza de mercado: toldos, bultos y frutas.
  const toldo = ['#d9cba6', '#b8452f', '#3f7f8a', '#e0b04a'];
  for (let i = 0; i < 12; i++) {
    const a = 0.5 + (i / 12) * Math.PI * 2;
    const d = 21 + r() * 4;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d + 3;
    if (z > 17) continue;
    const g = [
      pieza(caja(4, 0.08, 3), toldo[i % 4], [0, 2.6, 0], [0.16, 0, 0]),
      ...[[-1.8, -1.3], [1.8, -1.3], [-1.8, 1.3], [1.8, 1.3]].map(([a1, b1]) => pieza(cil(0.05, 0.05, 2.6, 5), '#6e4d30', [a1, 1.3, b1])),
      pieza(caja(3.4, 0.7, 1.5), '#8e6138', [0, 0.35, 0]),
      ...Array.from({ length: 14 }, () => pieza(new THREE.IcosahedronGeometry(0.17, 1), ['#e08a2b', '#c93a32', '#e6c63a', '#6a9a3a'][Math.floor(r() * 4)], [(r() - 0.5) * 3, 0.82, (r() - 0.5) * 1.1])),
      ...[0, 1].map((k) => pieza(new THREE.SphereGeometry(0.45, 9, 7).scale(0.8, 1.15, 0.7), '#cbb37e', [2.3 + k * 0.6, 0.45, 0.6])),
    ];
    p.push(...g.map((q) => mover(q, x, 0, z, -a - Math.PI / 2 + Math.PI)));
  }
  // Casas bajas de teja al fondo.
  for (let i = 0; i < 17; i++) {
    const a = Math.PI + (i / 16) * Math.PI;
    const x = Math.cos(a) * 36;
    const z = Math.sin(a) * 33 + 6;
    const col = ['#f2eadb', '#e9ddc2', '#dfe5e2', '#f5efe2'][i % 4];
    const g = [
      pieza(caja(7.4, 3.6, 5), col, [0, 1.8, 0]),
      pieza(caja(7.45, 0.8, 5.05), ['#7a2f2a', '#2f5c6e', '#4d6b3a'][i % 3], [0, 0.4, 0]),
      pieza(caja(8, 0.16, 3.4), '#a8502f', [0, 4.15, 1.35], [0.42, 0, 0]),
      pieza(caja(8, 0.16, 3.4), '#944428', [0, 4.15, -1.35], [-0.42, 0, 0]),
      pieza(caja(1, 2.1, 0.1), '#4a2f20', [-1.6, 1.05, 2.52]),
      pieza(caja(1, 1.2, 0.1), '#4a2f20', [1.5, 1.9, 2.52]),
    ];
    p.push(...g.map((q) => mover(q, x, 0, z, Math.atan2(-x, 6 - z))));
  }
  p.push(...guirnalda(new THREE.Vector3(-5.3, 5.75, -3.4), new THREE.Vector3(-9.8, 5.5, 1.5), 0.6), ...guirnalda(new THREE.Vector3(5.3, 5.75, -3.4), new THREE.Vector3(7.1, 5.5, 1.5), 0.4));
  p.push(pieza(tubo([[-5.3, 5.8, -3.5], [0, 5.5, -3.5], [5.3, 5.8, -3.5]], [0.02, 0.02], 12, 4), '#444'));

  const malla = new THREE.Mesh(unir(p), crearMaterial(false));
  malla.castShadow = malla.receiveShadow = true;
  grupo.add(malla);

  const suelo = new THREE.Mesh(
    new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#b98f5e', roughness: 1 }),
  );
  suelo.position.y = 0.01;
  suelo.receiveShadow = true;
  grupo.add(suelo, crearValle(31.4, 66, 640, ligero ? 100 : 160, 40));

  // Banda pequeña y público de espaldas a la cámara.
  const banda: Persona[] = (['clarinete', 'trompeta', 'saxofon', 'trompeta', 'trombon'] as Tipo[]).map((tipo, i) => ({ tipo, x: -3.4 + i * 1.7, y: 1.63, z: 0.9, color: '#efe9da', fase: i }));
  banda.push(
    { tipo: 'bombo', x: -2.4, y: 1.63, z: -1.5, color: '#efe9da' },
    { tipo: 'sousafon', x: 0, y: 1.63, z: -1.8, color: '#efe9da' },
    { tipo: 'redoblante', x: 2.2, y: 1.63, z: -1.5, color: '#efe9da' },
  );
  const ropa = ['#8c3b2e', '#2f4d6b', '#d9cdb1', '#5c7247', '#a9803d', '#6d4a63'];
  const n = ligero ? 46 : 110;
  const publico: Persona[] = Array.from({ length: n }, () => {
    const x = (r() - 0.5) * 24;
    return {
      tipo: (r() < 0.4 ? 'ruana' : r() < 0.5 ? 'publico' : 'publica') as Tipo,
      x,
      z: 7 + Math.pow(r(), 1.3) * 9 + Math.abs(x) * 0.06,
      giro: Math.PI + x * 0.05 + (r() - 0.5) * 0.5,
      color: ropa[Math.floor(r() * 6)],
      escala: 0.74 + r() * 0.28,
      fase: r() * 6,
    };
  }).filter((q) => Math.abs(q.x) > 2.1);
  const gBanda = new Gente(banda, !ligero, ligero ? 'medio' : 'alto');
  grupo.add(gBanda.grupo, new Gente(publico, !ligero, 'bajo').grupo);

  return {
    grupo,
    banda: gBanda,
    animar(t: number) {
      telas.forEach((m, i) => {
        const pos = m.geometry.attributes.position as THREE.BufferAttribute;
        for (let k = 0; k < pos.count; k++) {
          const x = pos.getX(k);
          pos.setZ(k, Math.sin(x * 2.6 - t * 4 + i) * 0.11 * x);
        }
        pos.needsUpdate = true;
        m.geometry.computeVertexNormals();
      });
    },
  };
}
