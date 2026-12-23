import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Banda, type Seccion } from '../audio/banda';
import { CAPITULOS, INSTRUMENTOS } from '../data/contenido';
import { EDICIONES, HISTORIAL } from '../data/tipos';
import { crearCielo, crearPolvora, type Hora } from './cielo';
import { crearBombos, crearEspejo, crearMapa } from './mapa';
import { crearConfeti, crearHaces } from './fiesta';
import { Gente, type Persona, type Tipo } from './musicos';
import { crearOrigen } from './origen';
import { RONDA, TARIMA, enTarima } from './parque';
import { crearPueblo } from './pueblo';
import { ajustes, uniformes } from './util';

type P3 = [number, number, number];
type Lugar = 'pueblo' | 'origen' | 'mapa';

interface Toma {
  lugar: Lugar;
  hora: Hora;
  /** Posición y objetivo al entrar y al salir del capítulo. */
  desde: [P3, P3];
  hasta: [P3, P3];
  /** Trayecto propio al cruzar hacia otro lugar. */
  salida?: [P3, P3];
  entrada?: [P3, P3];
  foco: P3;
}

const SOLISTA: P3 = [-7.5, 0.03, 13];
/** Punto visto desde la tarima, con el público en +z. */
const T3 = (x: number, y: number, z: number): P3 => {
  const [a, b] = enTarima(x, z);
  return [a, y, b];
};
const ESC_SOLISTA = 1.16;
const BOCA: P3 = [SOLISTA[0], 2.18 * ESC_SOLISTA, SOLISTA[2] + 0.2 * ESC_SOLISTA];
const BOMBOS: P3 = [62, 9.6, -6];

const TOMAS: Toma[] = [
  {
    lugar: 'pueblo',
    hora: { cenit: '#3a78c2', horizonte: '#ffd3a6', sol: '#ffd09a', intensidad: 3, ambiente: 1.5, dir: [0.55, 0.62, 0.7], noche: 0.12, niebla: 620 },
    desde: [[-8.05, 1.7, 16.9], [-8.3, 3.0, 8.4]],
    hasta: [[-7.75, 1.95, 16.3], [-7.95, 2.95, 8.4]],
    salida: [[BOCA[0], BOCA[1] - 0.02, BOCA[2] + 0.12], [BOCA[0], BOCA[1], BOCA[2] - 3]],
    foco: [-8, 0, 0],
  },
  {
    lugar: 'origen',
    hora: { cenit: '#6fa9cc', horizonte: '#f6e3b8', sol: '#ffe0a4', intensidad: 3, ambiente: 1.25, dir: [-0.55, 0.7, 0.62], noche: 0, niebla: 420 },
    entrada: [[0, 4.1, 1.1], [0, 3.8, -3]],
    desde: [[-3, 3.7, 16.5], [0, 2.9, 0]],
    hasta: [[4.5, 3.2, 14.5], [0, 2.7, 0]],
    foco: [0, 0, 3],
  },
  {
    lugar: 'pueblo',
    hora: { cenit: '#2b7ad4', horizonte: '#cfe9f5', sol: '#fff1d6', intensidad: 3.5, ambiente: 1.5, dir: [-0.5, 0.95, -0.42], noche: 0, niebla: 640 },
    desde: [[34.2, 1.65, 17], [37.3, 2.5, 34]],
    hasta: [[35.6, 4.4, 11], [37.4, 1.7, 30]],
    foco: [37, 0, 32],
  },
  {
    lugar: 'pueblo',
    hora: { cenit: '#2f84d8', horizonte: '#dcecf0', sol: '#fff0d0', intensidad: 3.3, ambiente: 1.6, dir: [-0.35, 0.72, -0.72], noche: 0, niebla: 640 },
    desde: [T3(-4.5, 4.6, 16.6), T3(0, 3.5, -1)],
    hasta: [T3(3.5, 4.2, 14.4), T3(0, 3.3, -1)],
    foco: T3(0, 0, 6),
  },
  {
    lugar: 'pueblo',
    hora: { cenit: '#3b86d1', horizonte: '#ffe2b4', sol: '#ffdb9c', intensidad: 3.5, ambiente: 1.4, dir: [-0.75, 0.5, 0.55], noche: 0, niebla: 620 },
    desde: [[RONDA.x + 7.5, 2.7, RONDA.z + 11.9], [RONDA.x, 2.5, RONDA.z]],
    hasta: [[RONDA.x - 4, 5.2, RONDA.z + 12.9], [RONDA.x, 1.9, RONDA.z]],
    foco: [RONDA.x, 0, RONDA.z],
  },
  {
    lugar: 'mapa',
    hora: { cenit: '#24376e', horizonte: '#f0966a', sol: '#ffd7ac', intensidad: 3, ambiente: 1.5, dir: [-0.6, 0.72, 0.42], noche: 0.25, niebla: 900 },
    desde: [[-4, 34, 31], [1.5, 0, 0.5]],
    hasta: [[8, 28, 33], [1.5, 0, 0.5]],
    foco: [0, 0, 0],
  },
  {
    lugar: 'mapa',
    hora: { cenit: '#1a2356', horizonte: '#b0587c', sol: '#ffd9c0', intensidad: 2.7, ambiente: 1.6, dir: [0.3, 0.5, 0.85], noche: 0.6, niebla: 900 },
    desde: [[BOMBOS[0] - 1.5, BOMBOS[1] + 1.1, BOMBOS[2] + 16.5], [BOMBOS[0], BOMBOS[1], BOMBOS[2]]],
    hasta: [[BOMBOS[0] + 1.5, BOMBOS[1] + 1.1, BOMBOS[2] + 16.5], [BOMBOS[0], BOMBOS[1], BOMBOS[2]]],
    foco: [BOMBOS[0], 4, BOMBOS[2]],
  },
  {
    lugar: 'pueblo',
    hora: { cenit: '#070d2e', horizonte: '#2c3c78', sol: '#a9c0ff', intensidad: 0.9, ambiente: 0.85, dir: [-0.5, 0.7, -0.4], noche: 1, niebla: 560 },
    desde: [[-4, 3.4, -19], [3, 8, 9]],
    hasta: [[-11, 9, -27], [2.5, 10.5, 10]],
    foco: [0, 0, 4],
  },
];

const PALETA = ['#ffc62e', '#f0327c', '#2b46d6', '#19a06b', '#e5352f', '#fbf8ec'];
const seccionDe = (t: Tipo): Seccion | undefined =>
  t === 'flauta' ? 'clarinete' : t === 'solista' ? 'sousafon' : INSTRUMENTOS.some((i) => i.id === t) ? (t as Seccion) : undefined;

const suave = THREE.MathUtils.smoothstep;
const siguienteCuadro = () => new Promise<void>((r) => setTimeout(r, 16));

export async function iniciar(lienzoEl: HTMLCanvasElement) {
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s);
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ligero = matchMedia('(pointer: coarse)').matches || innerWidth < 760;

  const renderer = new THREE.WebGLRenderer({ canvas: lienzoEl, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = !ligero;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  let dpr = Math.min(devicePixelRatio, ligero ? 1.5 : 1.75);
  renderer.setPixelRatio(dpr);

  const escena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.42;
  const camara = new THREE.PerspectiveCamera(48, 1, 0.05, 1400);
  escena.add(camara);

  await document.fonts.load('900 40px "Anybody Variable"').catch(() => {});
  await siguienteCuadro();

  ajustes.ligero = ligero;
  const cielo = crearCielo(escena, ligero);
  const lugares = { pueblo: new THREE.Group(), origen: new THREE.Group(), mapa: new THREE.Group() };
  for (const g of Object.values(lugares)) escena.add(g);

  // --- Pueblo ---------------------------------------------------------------
  const pueblo = crearPueblo(ligero);
  lugares.pueblo.add(pueblo.grupo);
  const solista = new Gente([{ tipo: 'solista', x: SOLISTA[0], y: SOLISTA[1], z: SOLISTA[2], giro: 0, color: '#8e1d33', escala: ESC_SOLISTA }]);
  lugares.pueblo.add(solista.grupo);
  const polvora = crearPolvora(ligero ? 8 : 14, ligero ? 170 : 280);
  lugares.pueblo.add(polvora.grupo);
  const confeti = crearConfeti(ligero ? 110 : 260);
  const haces = crearHaces(TARIMA.x, 8.6, TARIMA.z - 1);
  lugares.pueblo.add(confeti.malla, haces.grupo);
  const luces: [THREE.PointLight, number][] = [];
  for (const [x, y, z, color, fuerza, alcance] of [
    [TARIMA.x, 6.8, TARIMA.z - 4, '#ffcf8a', 260, 34],
    [-10, 7, -14, '#ffb45e', 210, 38],
    [16, 7, -14, '#ffb45e', 170, 36],
    [-20, 7, -38, '#8f8bff', 260, 40],
  ].slice(0, ligero ? 2 : 4) as [number, number, number, string, number, number][]) {
    const l = new THREE.PointLight(color, 0, alcance, 1.7);
    l.position.set(x, y, z);
    lugares.pueblo.add(l);
    luces.push([l, fuerza]);
  }

  // --- Ondas de sonido: la música se ve --------------------------------------
  const ondas = Array.from({ length: 26 }, () => {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1, 48),
      new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }),
    );
    m.visible = false;
    escena.add(m);
    return { m, vida: 1, tam: 1 };
  });
  let sigOnda = 0;
  const onda = (p: THREE.Vector3, color: string, tam: number, giro = 0) => {
    const o = ondas[sigOnda++ % ondas.length];
    o.m.position.copy(p);
    o.m.rotation.set(0, giro, 0);
    (o.m.material as THREE.MeshBasicMaterial).color.set(color);
    o.vida = 0;
    o.tam = tam;
    o.m.visible = true;
  };

  // --- Transición: anillos que se cierran como la garganta de una campana -----
  const iris = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      transparent: true,
      uniforms: { cierre: { value: 0 }, aspecto: { value: 1 }, t: { value: 0 }, centro: { value: new THREE.Vector2() } },
      vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 v; uniform float cierre, aspecto, t; uniform vec2 centro;
        vec3 tono(float i){ i = mod(i, 6.0);
          if(i<1.) return vec3(.055,.09,.17); if(i<2.) return vec3(1.,.55,.03); if(i<3.) return vec3(.84,.03,.2);
          if(i<4.) return vec3(.94,.93,.85); if(i<5.) return vec3(.025,.06,.67); return vec3(.01,.33,.15); }
        void main(){
          float d = length((v - centro) * vec2(max(aspecto,1.0), max(1.0/aspecto,1.0)));
          float r = (1.0 - cierre) * 2.6;
          float a = smoothstep(r - 0.006, r + 0.006, d);
          if (cierre >= 0.999) a = 1.0;
          float k = log(d + 0.02) * 3.2 - t * 1.6;
          vec3 c = tono(floor(k)) * (0.72 + 0.28 * smoothstep(0.0, 0.35, fract(k)));
          c *= smoothstep(0.0, 0.5, d + 0.12);
          gl_FragColor = vec4(c, a);
          #include <colorspace_fragment>
        }`,
    }),
  );
  iris.frustumCulled = false;
  iris.renderOrder = 999;
  escena.add(iris);
  const uIris = (iris.material as THREE.ShaderMaterial).uniforms;

  // --- Sonido ---------------------------------------------------------------
  const banda = new Banda();
  const saltos = new Map<Persona, number>();
  let golpe = 0;
  const tarimaPorSeccion = new Map<Seccion, Persona[]>();
  for (const p of pueblo.banda.personas) {
    const s = seccionDe(p.tipo)!;
    tarimaPorSeccion.set(s, [...(tarimaPorSeccion.get(s) ?? []), p]);
  }
  const base = new Map(pueblo.banda.personas.map((p) => [p, p.y ?? 0]));
  const colorSeccion: Record<Seccion, string> = {
    clarinete: '#fbf8ec', saxofon: '#ffc62e', trompeta: '#ff7a1f', trombon: '#19a06b', sousafon: '#f0327c', redoblante: '#58c7ff', bombo: '#e5352f', platillos: '#ffe48a',
  };
  let capitulo = 0;
  const _v = new THREE.Vector3();
  banda.alAtacar = (s, f) => {
    if (s === 'bombo') golpe = Math.max(golpe, f);
    if (capitulo === 3 || capitulo === 7) {
      const fila = tarimaPorSeccion.get(s) ?? [];
      for (const p of fila) saltos.set(p, Math.max(saltos.get(p) ?? 0, f));
      if (f > 0.5 && fila.length) {
        const p = fila[Math.floor(Math.random() * fila.length)];
        onda(_v.set(p.x, (base.get(p) ?? 0) + (s === 'sousafon' ? 2.2 : 1.5), p.z - 0.75), colorSeccion[s], s === 'sousafon' ? 1.7 : 0.8, Math.PI);
      }
    } else if (s === 'sousafon' && capitulo === 0) onda(_v.set(BOCA[0], BOCA[1], BOCA[2] + 0.18), PALETA[sigOnda % 5], 2.4);
    else if (s === 'sousafon' && capitulo === 1) onda(_v.set(0, 3.8, -1.3), PALETA[sigOnda % 5], 2.6);
  };

  // Los demás lugares se construyen después del primer cuadro.
  let origen: ReturnType<typeof crearOrigen> | undefined;
  let mapa: ReturnType<typeof crearMapa> | undefined;
  let bombos: ReturnType<typeof crearBombos> | undefined;

  // --- Desplazamiento ---------------------------------------------------------
  const secciones = CAPITULOS.map((c) => document.getElementById(c.id)!);
  let centros: number[] = [];
  let finMain = Infinity;
  let [ancho, alto, dprPuesto] = [0, 0, 0];
  const medir = () => {
    const w = lienzoEl.clientWidth;
    const h = lienzoEl.clientHeight;
    // Al esconderse la barra del navegador cambia la ventana, no el lienzo: no lo recreamos.
    if (w !== ancho || h !== alto || dpr !== dprPuesto) {
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      [ancho, alto, dprPuesto] = [w, h, dpr];
    }
    camara.aspect = w / h;
    const vertical = w / h < 0.9;
    camara.fov = vertical ? 64 : 48;
    // El panel ocupa la izquierda (o la parte baja en el celular): corremos el encuadre.
    if (w >= 900) camara.setViewOffset(w, h, -w * 0.17, 0, w, h);
    else if (vertical) camara.setViewOffset(w, h, 0, h * 0.085, w, h);
    else camara.setViewOffset(w, h, -w * 0.22, h * 0.06, w, h);
    camara.updateProjectionMatrix();
    uIris.aspecto.value = w / h;
    centros = secciones.map((s) => s.offsetTop + s.offsetHeight / 2);
    finMain = secciones.at(-1)!.offsetTop + secciones.at(-1)!.offsetHeight;
  };
  medir();
  // Cambiar el tamaño borra el lienzo: se aplica al empezar el cuadro, nunca después de dibujar.
  let sucio = false;
  const ensuciar = () => (sucio = true);
  new ResizeObserver(ensuciar).observe(document.body);
  addEventListener('resize', ensuciar);

  const leer = () => {
    const c = scrollY + innerHeight / 2;
    if (c <= centros[0]) return THREE.MathUtils.clamp((c - centros[0]) / centros[0], -0.5, 0) * 0.6;
    for (let i = 0; i < centros.length - 1; i++) if (c < centros[i + 1]) return i + (c - centros[i]) / (centros[i + 1] - centros[i]);
    return centros.length - 1;
  };
  let p = leer();
  let salto = 0; // cierre extra del iris al saltar desde el menú
  let saltando = false;

  const ir = (i: number, enfocar = true) => {
    const s = secciones[i];
    // Al vecino se llega viajando; a uno lejano, de un salto.
    const cerca = Math.abs(i - capitulo) === 1 && !reducido;
    scrollTo({ top: s.offsetTop + s.offsetHeight / 2 - innerHeight / 2, behavior: cerca ? 'smooth' : 'instant' });
    history.replaceState(null, '', `#${CAPITULOS[i].id}`);
    if (enfocar) s.querySelector<HTMLElement>('h1, h2')?.focus({ preventScroll: true });
  };
  const enlaces = [...document.querySelectorAll<HTMLAnchorElement>('[data-ir]')];
  for (const a of enlaces) {
    a.addEventListener('click', (e) => {
      const i = CAPITULOS.findIndex((c) => c.id === a.dataset.ir);
      if (i < 0) return;
      e.preventDefault();
      ir(i);
    });
  }
  $('#atras')!.addEventListener('click', () => ir(Math.max(0, capitulo - 1), false));
  $('#sigue')!.addEventListener('click', () => {
    if (capitulo < secciones.length - 1) ir(capitulo + 1, false);
    else $('#guia')!.scrollIntoView({ behavior: reducido ? 'instant' : 'smooth' });
  });

  // Con el teclado se puede llegar a un control de otro capítulo: lo traemos a la vista.
  secciones.forEach((s) =>
    s.addEventListener('focusin', () => {
      if (!s.classList.contains('activo')) scrollTo({ top: s.offsetTop + s.offsetHeight / 2 - innerHeight / 2, behavior: 'instant' });
    }),
  );

  // --- Botones ----------------------------------------------------------------
  const botones = [...document.querySelectorAll<HTMLButtonElement>('[data-sonido]')];
  const pintarSonido = () => {
    for (const b of botones) {
      b.setAttribute('aria-pressed', String(banda.sonando));
      const t = b.querySelector('[data-texto]');
      if (t) t.textContent = banda.sonando ? 'Silenciar' : (b.dataset.sonido || 'Encender la banda');
    }
    document.documentElement.classList.toggle('suena', banda.sonando);
  };
  for (const b of botones) b.addEventListener('click', async () => {
    if (banda.sonando) banda.apagar();
    else await banda.encender();
    pintarSonido();
  });

  const teclas = [...document.querySelectorAll<HTMLButtonElement>('[data-seccion]')];
  const pintarSecciones = () => {
    for (const b of teclas) b.setAttribute('aria-pressed', String(banda.activas.has(b.dataset.seccion as Seccion)));
    for (const s of INSTRUMENTOS) {
      const k = banda.activas.has(s.id) ? 1 : 0.16;
      pueblo.banda.atenuar(s.id as Tipo, k);
      if (s.id === 'clarinete') pueblo.banda.atenuar('flauta', k);
    }
    const todas = INSTRUMENTOS.every((s) => banda.activas.has(s.id));
    $('[data-todos]')!.textContent = todas ? 'Dejar solo la percusión' : 'Que toquen todos';
  };
  const alternar = async (s: Seccion) => {
    banda.alternar(s);
    pintarSecciones();
    for (const q of tarimaPorSeccion.get(s) ?? []) saltos.set(q, 1);
    if (!banda.sonando) {
      await banda.encender();
      pintarSonido();
    }
  };
  for (const b of teclas) b.addEventListener('click', () => alternar(b.dataset.seccion as Seccion));
  $('[data-todos]')?.addEventListener('click', () => {
    const todas = INSTRUMENTOS.every((s) => banda.activas.has(s.id));
    // Con todas encendidas, deja solo la percusión: buen punto de partida para armar.
    for (const s of INSTRUMENTOS) banda.alternar(s.id, !todas || s.id === 'bombo' || s.id === 'redoblante');
    pintarSecciones();
  });

  // --- Rótulo flotante ----------------------------------------------------------
  const rotulo = $('#rotulo')!;
  let anclaRotulo: (() => THREE.Vector3) | null = null;
  let finRotulo = 0;
  const mostrarRotulo = (titulo: string, texto: string, ancla: () => THREE.Vector3, ms = 2600) => {
    rotulo.querySelector('b')!.textContent = titulo;
    rotulo.querySelector('span')!.textContent = texto;
    anclaRotulo = ancla;
    finRotulo = performance.now() + ms;
    rotulo.hidden = false;
  };

  // --- Mapa -------------------------------------------------------------------
  const selMun = $<HTMLSelectElement>('#municipio')!;
  const detMun = $('#detalle-municipio')!;
  const veces = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
  const elegirMunicipio = (n: string) => {
    selMun.value = n;
    const h = HISTORIAL.get(n);
    const partes: Node[] = [];
    const el = (t: string, x: string) => Object.assign(document.createElement(t), { textContent: x });
    if (!h) partes.push(el('p', 'Todavía no aparece en los podios documentados.'));
    else {
      partes.push(el('p', `${veces(h.primeros, 'primer puesto', 'primeros puestos')} y ${veces(h.podios, 'podio', 'podios')} en total.`));
      const ul = document.createElement('ul');
      for (const b of h.bandas.slice(0, 4)) ul.append(el('li', b.anios.length ? `${b.nombre}: ${b.anios.join(', ')}` : b.nombre));
      partes.push(ul);
    }
    detMun.replaceChildren(...partes);
    mapa?.resaltar(n);
    if (mapa && capitulo === 5) mostrarRotulo(n, h?.primeros ? veces(h.primeros, 'primer puesto', 'primeros puestos') : h ? 'Con podio' : 'Sin podio documentado', () => mapa!.ancla(n), 1e9);
  };
  selMun.addEventListener('change', () => elegirMunicipio(selMun.value));

  // --- Palmarés -----------------------------------------------------------------
  const rango = $<HTMLInputElement>('#anio')!;
  const ficha = $('#ficha')!;
  let edicion = EDICIONES.length - 1;
  const elegirEdicion = (i: number, sonido = true) => {
    edicion = THREE.MathUtils.clamp(i, 0, EDICIONES.length - 1);
    const e = EDICIONES[edicion];
    rango.value = String(e.anio);
    rango.setAttribute('aria-valuetext', e.romano ? `${e.anio}, edición ${e.romano}` : `${e.anio}, sin concurso`);
    // Las fichas vienen ya escritas en el HTML; aquí solo se muestra la elegida.
    for (const f of ficha.querySelectorAll<HTMLElement>('[data-anio]')) f.hidden = f.dataset.anio !== String(e.anio);
    ficha.scrollTop = 0;
    bombos?.elegir(edicion, sonido);
    if (sonido) void banda.golpe(e.estado === 'no-realizada');
  };
  rango.addEventListener('input', () => elegirEdicion(Number(rango.value) - 1983));
  $('#anterior')!.addEventListener('click', () => elegirEdicion(edicion - 1));
  $('#siguiente')!.addEventListener('click', () => elegirEdicion(edicion + 1));

  // --- Puntero --------------------------------------------------------------------
  const rayo = new THREE.Raycaster();
  const raton = new THREE.Vector2();
  const mira = new THREE.Vector2();
  const apuntar = (e: PointerEvent) => {
    const r = lienzoEl.getBoundingClientRect();
    raton.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    rayo.setFromCamera(raton, camara);
  };
  const buscarMusico = (): { g: Gente; q: Persona } | undefined => {
    const grupos = capitulo === 0 ? [solista, pueblo.desfile] : capitulo === 1 && origen ? [origen.banda] : capitulo === 2 ? [pueblo.desfile] : capitulo === 3 ? [pueblo.banda] : [];
    let mejor: { g: Gente; q: Persona; d: number } | undefined;
    for (const g of grupos) {
      const h = rayo.intersectObject(g.grupo, true)[0];
      if (!h || (mejor && mejor.d < h.distance)) continue;
      const q = g.persona(h.object, h.instanceId ?? 0);
      if (q) mejor = { g, q, d: h.distance };
    }
    return mejor;
  };
  const municipioBajo = () => (mapa ? (rayo.intersectObjects(mapa.piezas, false)[0]?.object.userData.municipio as string | undefined) : undefined);

  let abajo: { x: number; y: number } | null = null;
  let ultimoMov = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') mira.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    if (e.target !== lienzoEl || e.pointerType !== 'mouse' || e.timeStamp - ultimoMov < 60) return;
    ultimoMov = e.timeStamp;
    apuntar(e);
    let mano = capitulo === 7;
    if (capitulo === 5) {
      const m = municipioBajo();
      mano = !!m;
      if (m && m !== selMun.value) elegirMunicipio(m);
    } else if (capitulo === 6) mano = !!bombos && rayo.intersectObjects(bombos.mallas, true).length > 0;
    else if (capitulo < 4) mano = !!buscarMusico();
    lienzoEl.style.cursor = mano ? 'pointer' : '';
  });
  lienzoEl.addEventListener('pointerdown', (e) => (abajo = { x: e.clientX, y: e.clientY }));
  lienzoEl.addEventListener('pointerup', (e) => {
    if (!abajo || Math.hypot(e.clientX - abajo.x, e.clientY - abajo.y) > 9) return;
    apuntar(e);
    if (capitulo === 7) {
      const q = rayo.ray.at(62, new THREE.Vector3());
      polvora.lanzar(q.x, Math.max(16, q.y), q.z);
      banda.polvora();
    } else if (capitulo === 5) {
      const m = municipioBajo();
      if (m) elegirMunicipio(m);
    } else if (capitulo === 6 && bombos) {
      const h = rayo.intersectObjects(bombos.mallas, true)[0];
      if (h) elegirEdicion(h.object.userData.edicion as number);
    } else {
      const m = buscarMusico();
      const s = m && seccionDe(m.q.tipo);
      if (!m) return;
      const alto = (m.q.tipo === 'sousafon' || m.q.tipo === 'solista' ? 2.75 : 2.05) * (m.q.escala ?? 1);
      const ancla = () => new THREE.Vector3(m.q.x, (m.q.y ?? 0) + alto, m.q.z);
      if (!s) return mostrarRotulo('Director', 'Marca la entrada y el tempo', ancla);
      if (capitulo === 3) void alternar(s);
      else if (!banda.sonando) void banda.muestra(s);
      onda(ancla().setY((m.q.y ?? 0) + 1.5), colorSeccion[s], 1.4, m.q.giro);
      const info = INSTRUMENTOS.find((i) => i.id === s)!;
      mostrarRotulo(info.nombre, info.papel, ancla);
    }
  });

  // --- Ciclo ------------------------------------------------------------------------
  const pos = new THREE.Vector3();
  const obj = new THREE.Vector3();
  const a1 = new THREE.Vector3();
  const a2 = new THREE.Vector3();
  const b1 = new THREE.Vector3();
  const b2 = new THREE.Vector3();
  const foco = new THREE.Vector3();
  const giroMira = new THREE.Vector2();
  const nav = [...document.querySelectorAll<HTMLElement>('nav [data-ir]')];
  const titulo = $('#titulo span:last-child');
  // El estado del menú y de los paneles solo se toca al cambiar de capítulo.
  const marcar = () => {
    document.querySelectorAll<HTMLButtonElement>('.abierto .abrir').forEach((b) => b.click());
    document.documentElement.dataset.capitulo = CAPITULOS[capitulo].id;
    nav.forEach((n, k) => (k === capitulo ? n.setAttribute('aria-current', 'true') : n.removeAttribute('aria-current')));
    secciones.forEach((s, k) => s.classList.toggle('activo', k === capitulo));
    $('#aqui b')!.textContent = CAPITULOS[capitulo].nombre;
    $('#aqui span')!.textContent = `${capitulo + 1} de ${CAPITULOS.length}`;
    $<HTMLButtonElement>('#atras')!.disabled = capitulo === 0;
  };
  marcar();
  let antes = performance.now();
  let tiempo = 0;
  let proximoCohete = 0;
  let lentos = 0;
  let cuadros = 0;
  const _y = new THREE.Vector3();

  const tomar = (i: number, f: number, p1: THREE.Vector3, p2: THREE.Vector3) => {
    // f va de -0.5 a 0.5 alrededor del centro del capítulo.
    const t = THREE.MathUtils.clamp(f + 0.5, 0, 1);
    const T = TOMAS[i];
    p1.fromArray(T.desde[0]).lerp(_y.fromArray(T.hasta[0]), t);
    p2.fromArray(T.desde[1]).lerp(_y.fromArray(T.hasta[1]), t);
    if (i === 6 && bombos) {
      p1.y += bombos.altura();
      p2.y += bombos.altura();
    }
  };

  let ultimoScroll = 0;
  let enPie = false;
  for (const e of ['scroll', 'pointerdown']) addEventListener(e, () => (ultimoScroll = performance.now()), { passive: true });

  // Cada lugar se dibuja una vez, a escondidas en un pixel, mientras no hay scroll:
  // así sus figuras y shaders ya están en la GPU cuando la cámara llega.
  const porCalentar: (() => void)[] = [];
  let compilando = false;
  const listos = new Set<() => void>();
  const calentar = () => {
    if (compilando || !porCalentar.length || performance.now() - ultimoScroll < 250) return;
    const vis = new Map<THREE.Object3D, boolean>();
    const recorte = new Map<THREE.Object3D, boolean>();
    escena.traverse((o) => {
      vis.set(o, o.visible);
      recorte.set(o, o.frustumCulled);
      o.frustumCulled = false;
    });
    porCalentar[0]();
    if (listos.has(porCalentar[0])) {
      porCalentar.shift();
      renderer.setScissorTest(true);
      renderer.setScissor(0, 0, 1, 1);
      renderer.render(escena, camara);
      renderer.setScissorTest(false);
    } else {
      // Primero los shaders, que el navegador compila aparte sin frenar la página.
      listos.add(porCalentar[0]);
      compilando = true;
      void renderer.compileAsync(escena, camara).finally(() => (compilando = false));
    }
    for (const [o, v] of vis) o.visible = v;
    for (const [o, v] of recorte) o.frustumCulled = v;
  };
  const soloLugar = (n: Lugar, deNoche: boolean) => () => {
    for (const [k, g] of Object.entries(lugares)) g.visible = k === n;
    if (n === 'pueblo') pueblo.grupo.traverse((o) => (o.visible = true));
    haces.grupo.visible = polvora.grupo.visible = deNoche;
    for (const [l] of luces) l.visible = deNoche;
  };
  porCalentar.push(soloLugar('pueblo', false), soloLugar('pueblo', true));

  const cuadro = (ahora: number) => {
    // Con el pie de página encima no hay nada que dibujar.
    if (scrollY >= finMain - 8 !== enPie) {
      enPie = !enPie;
      document.documentElement.classList.toggle('pie', enPie);
    }
    if (enPie && antes) return;
    // En el celular: 60 cuadros mientras hay actividad y 30 tras un rato quieto, para no calentarlo.
    const quieto = ligero && ahora - ultimoScroll > 7000 && !saltando && Math.abs(leer() - p) < 0.002;
    if (ligero && ahora - antes < (quieto ? 30 : 10.5)) return;
    const dt = Math.min(0.05, (ahora - antes) / 1000);
    const real = ahora - antes;
    antes = ahora;
    tiempo += dt;
    if (sucio) {
      sucio = false;
      medir();
    }

    const meta = leer();
    if (!saltando && Math.abs(meta - p) > 1.25) saltando = true;
    if (saltando) {
      salto = Math.min(1, salto + dt * (reducido ? 20 : 3));
      if (salto >= 1) {
        p = meta;
        saltando = false;
      }
    } else {
      salto = Math.max(0, salto - dt * (reducido ? 20 : 2.2));
      p = reducido ? meta : THREE.MathUtils.damp(p, meta, 5.5, dt);
    }

    const i = THREE.MathUtils.clamp(Math.floor(p), 0, TOMAS.length - 1);
    const j = Math.min(i + 1, TOMAS.length - 1);
    const f = THREE.MathUtils.clamp(p - i, p < 0 ? -0.5 : 0, 1);
    const corte = TOMAS[i].lugar !== TOMAS[j].lugar;
    const actual = f > 0.5 ? j : i;
    if (actual !== capitulo) {
      capitulo = actual;
      rotulo.hidden = true;
      anclaRotulo = null;
      lienzoEl.style.cursor = '';
      if (capitulo === 5) elegirMunicipio(selMun.value);
      if (capitulo === 7) proximoCohete = 0;
      marcar();
    }

    // Cámara.
    let cierre = 0;
    let mezclaHora = suave(f, 0.3, 0.7);
    if (corte && f > 0) {
      const lado = f <= 0.5;
      const k = lado ? suave(f, 0.22, 0.5) : 1 - suave(f, 0.5, 0.8);
      cierre = lado ? suave(f, 0.38, 0.5) : 1 - suave(f, 0.5, 0.62);
      const T = TOMAS[lado ? i : j];
      tomar(lado ? i : j, lado ? f : f - 1, pos, obj);
      const via = lado ? T.salida : T.entrada;
      if (via && !reducido) {
        const kk = k * k * (3 - 2 * k);
        pos.lerp(a1.fromArray(via[0]), kk);
        obj.lerp(a2.fromArray(via[1]), kk);
      }
      mezclaHora = lado ? 0 : 1;
    } else {
      tomar(i, Math.min(f, 0.5), a1, a2);
      tomar(j, Math.max(f - 1, -0.5), b1, b2);
      const k = suave(f, 0.24, 0.76);
      pos.lerpVectors(a1, b1, k);
      // La mirada gira como una cabeza; mezclar los objetivos la haría pasar por el piso.
      a2.sub(a1);
      b2.sub(b1);
      const [ya, yb] = [Math.atan2(a2.x, a2.z), Math.atan2(b2.x, b2.z)];
      const yaw = ya + Math.atan2(Math.sin(yb - ya), Math.cos(yb - ya)) * k;
      const plano = THREE.MathUtils.lerp(Math.hypot(a2.x, a2.z), Math.hypot(b2.x, b2.z), k);
      obj.set(Math.sin(yaw) * plano, THREE.MathUtils.lerp(a2.y, b2.y, k), Math.cos(yaw) * plano).add(pos);
      // Los viajes largos pasan por encima de los techos.
      pos.y += Math.sin(k * Math.PI) * Math.min(9, a1.distanceTo(b1) * 0.16);
    }
    if (camara.aspect < 0.9) {
      // En vertical tomamos distancia para que quepa la escena.
      const distancias = [1.12, 1, 0.95, 1.42, 1.1, 1.22, 1.2, 1.05];
      const q = suave(f, 0.24, 0.76);
      const lejos = THREE.MathUtils.lerp(distancias[i], distancias[j], q);
      // El cartel del palmarés es alto: el bombo sube en pantalla.
      const sube = 3.1 * THREE.MathUtils.lerp(+(i === 6), +(j === 6), q);
      if (!(corte && f > 0.22 && f < 0.8)) pos.sub(obj).multiplyScalar(lejos).add(obj);
      // Donde lo importante está alto, bajamos el encuadre para no gastar pantalla en piso.
      const alza = [0, 1.7, 0, 0.9, 0.5, 0, 0, 0];
      if (!corte || f < 0.22 || f > 0.8) obj.y += THREE.MathUtils.lerp(alza[i], alza[j], q);
      pos.y -= sube;
      obj.y -= sube;
    }
    giroMira.lerp(mira, 1 - Math.exp(-3 * dt));
    camara.position.copy(pos);
    camara.lookAt(obj);
    if (!reducido && !ligero && cierre < 0.02) {
      const d = pos.distanceTo(obj);
      camara.translateX(giroMira.x * d * 0.035);
      camara.translateY(-giroMira.y * d * 0.018);
      camara.lookAt(obj);
    }

    const lugar = TOMAS[actual].lugar;
    for (const [n, g] of Object.entries(lugares)) g.visible = n === lugar;
    uIris.cierre.value = Math.max(cierre, salto * salto * (3 - 2 * salto));
    uIris.t.value = reducido ? 0 : tiempo;
    iris.visible = uIris.cierre.value > 0.001;

    // Luz del día.
    a1.fromArray(TOMAS[i].foco);
    foco.copy(a1).lerp(b1.fromArray(TOMAS[j].foco), mezclaHora);
    const noche = cielo.aplicar(TOMAS[i].hora, TOMAS[j].hora, mezclaHora, foco, reducido ? 0 : tiempo);
    cielo.seguir(camara.position);
    uniformes.uNoche.value = noche;
    escena.environmentIntensity = 0.42 - noche * 0.24;
    const prendidas = noche > 0.3;
    for (const [l, fz] of luces) {
      // De día no alumbran: apagadas del todo, no se calculan en cada pixel.
      l.visible = prendidas;
      l.intensity = fz * noche * (1 + golpe * 0.35);
    }

    // Música y movimiento.
    const pulso = banda.pulso(dt);
    if (!reducido) uniformes.uPulso.value = pulso;
    banda.avisar();
    golpe = THREE.MathUtils.damp(golpe, 0, 7, dt);
    if (titulo && !reducido && capitulo === 0) titulo.style.transform = `scaleX(${(1 + (banda.sonando ? golpe : 0) * 0.07).toFixed(3)})`;

    if (lugar === 'pueblo') {
      pueblo.mostrar(p);
      confeti.malla.visible = !reducido && (capitulo === 0 || capitulo === 2 || capitulo === 4 || capitulo === 7);
      if (confeti.malla.visible) confeti.animar(tiempo, camara.position, noche);
      haces.animar(reducido ? 0 : tiempo, noche, golpe);
      solista.grupo.visible = p < 0.55;
      pueblo.animar(tiempo, dt, reducido ? 0 : pulso, reducido);
      if (saltos.size) {
        for (const [q, v] of saltos) {
          const n = THREE.MathUtils.damp(v, 0, 8, dt);
          q.y = (base.get(q) ?? 0) + (reducido ? 0 : n * 0.16);
          if (n < 0.01) saltos.delete(q);
          else saltos.set(q, n);
        }
        pueblo.banda.actualizar();
      }
      if (noche > 0.8 && !reducido) {
        proximoCohete -= dt;
        if (proximoCohete <= 0) {
          polvora.lanzar(-34 + Math.random() * 62, 25 + Math.random() * 17, 48 + Math.random() * 24);
          banda.polvora();
          proximoCohete = 0.9 + Math.random() * 1.5;
        }
      }
      polvora.animar(dt, dpr);
    } else if (lugar === 'origen') {
      if (!reducido) origen?.animar(tiempo);
    } else {
      mapa?.animar(dt, 1);
      bombos?.animar(dt, reducido);
    }

    for (const o of ondas) {
      if (o.vida >= 1) continue;
      o.vida += dt * 1.15;
      o.m.visible = o.vida < 1 && !reducido;
      o.m.scale.setScalar(0.25 + o.tam * (1 - (1 - o.vida) ** 2));
      o.m.translateZ(dt * 1.7);
      (o.m.material as THREE.MeshBasicMaterial).opacity = (1 - o.vida) * 0.9;
    }

    if (anclaRotulo) {
      if (ahora > finRotulo) {
        rotulo.hidden = true;
        anclaRotulo = null;
      } else {
        const v = anclaRotulo().project(camara);
        rotulo.style.transform = `translate(${(((v.x + 1) / 2) * ancho).toFixed(1)}px, ${(((1 - v.y) / 2) * alto).toFixed(1)}px) translate(-50%, -100%)`;
        rotulo.style.visibility = v.z > 1 ? 'hidden' : '';
      }
    }

    calentar();
    renderer.render(escena, camara);

    // Si el equipo no da, bajamos la resolución antes que la fluidez.
    if (++cuadros > 40 && real < 200 && !quieto) {
      lentos = real > (ligero ? 21 : 27) ? lentos + 1 : Math.max(0, lentos - 0.5);
      if (lentos > (ligero ? 18 : 45) && dpr > 0.8) {
        dpr = Math.max(0.8, dpr * 0.8);
        sucio = true;
        lentos = 0;
      }
    }
  };

  elegirEdicion(edicion, false);
  elegirMunicipio('Samaniego');
  pintarSecciones();
  pintarSonido();

  const conocerResto = async () => {
    origen = crearOrigen(ligero);
    lugares.origen.add(origen.grupo);
    await siguienteCuadro();
    mapa = crearMapa();
    lugares.mapa.add(mapa.grupo);
    await siguienteCuadro();
    bombos = crearBombos();
    bombos.grupo.position.set(...BOMBOS);
    const pie = crearEspejo();
    pie.position.set(BOMBOS[0], 0.4, BOMBOS[2]);
    lugares.mapa.add(bombos.grupo, pie);
    bombos.elegir(edicion, false);
    mapa.resaltar(selMun.value);
    // Las texturas se suben de a una, y no de golpe al llegar.
    const mapas = new Set<THREE.Texture>();
    for (const n of ['origen', 'mapa'] as const) {
      lugares[n].traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (m?.map) mapas.add(m.map);
      });
    }
    for (const t of mapas) {
      renderer.initTexture(t);
      await siguienteCuadro();
    }
    for (const n of ['origen', 'mapa'] as const) porCalentar.push(soloLugar(n, false), soloLugar(n, true));
    // Con la escena lista, la banda se graba en memoria para sonar sin cortes.
    void banda.precargar();
  };
  // Si la visita empieza en un capítulo lejano, no mostramos un lugar vacío.
  if (TOMAS[Math.max(0, Math.round(p))].lugar !== 'pueblo') await conocerResto();
  else setTimeout(() => void conocerResto(), 60);

  cuadro(performance.now());
  renderer.setAnimationLoop(cuadro);
  document.documentElement.classList.add('lista');
}
