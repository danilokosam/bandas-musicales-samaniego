/**
 * La banda del sitio toca «La Guaneña», bambuco tradicional de Nariño, en un arreglo
 * propio sintetizado en vivo con Web Audio. No usa grabaciones de ninguna agrupación.
 */
export type Seccion =
  | 'clarinete'
  | 'saxofon'
  | 'trompeta'
  | 'trombon'
  | 'sousafon'
  | 'redoblante'
  | 'bombo'
  | 'platillos';

export const SECCIONES: Seccion[] = ['clarinete', 'saxofon', 'trompeta', 'trombon', 'sousafon', 'redoblante', 'bombo', 'platillos'];

/** Tiempos (negra con puntillo) por minuto. */
export const TEMPO = 104;
const TIEMPO = 60 / TEMPO;
const CORCHEA = TIEMPO / 3;

type Nota = [altura: string | null, corcheas: number];

/* Melodía tradicional en la menor. Cada frase dura cuatro compases de seis corcheas. */
const A: Nota[] = [
  ['A5', 1], ['A5', 1], ['A5', 1], ['A5', 1], ['C6', 1], ['A5', 1],
  ['G5', 1], ['G5', 1], ['G5', 1], ['G5', 1], ['A5', 1], ['G5', 1],
  ['E5', 1], ['E5', 1], ['D5', 1], ['C5', 1], ['A4', 1], ['C5', 2], ['C5', 2],
];
const B: Nota[] = [
  ['E5', 1], ['E5', 1], ['D5', 1], ['C5', 1], ['E5', 1], ['A5', 2], ['G5', 2], [null, 1], ['A5', 1], ['G5', 1],
  ['E5', 1], ['E5', 1], ['D5', 1], ['C5', 1], ['A4', 1], ['C5', 2], ['C5', 2],
];
const C: Nota[] = [
  ['A5', 4], ['C6', 1], ['A5', 1],
  ['G5', 4], ['A5', 1], ['G5', 1],
  ['E5', 1], ['A5', 1], ['G5', 1], ['E5', 2], ['D5', 1],
];
/* Finales de frase: completan el cuarto compás con la anacrusa de la que sigue. */
const A_A: Nota[] = [[null, 1], ['C5', 1], ['E5', 1]];
const A_B: Nota[] = [[null, 2], ['C5', 1]];
const C_A: Nota[] = [['C5', 4], ['C5', 1], ['E5', 1]];
const FIN: Nota[] = [[null, 3]];

/** Quién lleva la melodía en cada frase. */
type Papel = 'intro' | 'maderas' | 'metales' | 'todos';
const FORMA: { notas: Nota[]; papel: Papel }[] = [
  { notas: [[null, 22], ['C5', 1], ['E5', 1]], papel: 'intro' },
  { notas: [...A, ...A_A], papel: 'maderas' },
  { notas: [...A, ...A_B], papel: 'todos' },
  { notas: [...B, ...A_B], papel: 'maderas' },
  { notas: [...B, ...A_A], papel: 'todos' },
  { notas: [...C, ...C_A], papel: 'metales' },
  { notas: [...C, ...C_A], papel: 'todos' },
  { notas: [...A, ...A_A], papel: 'metales' },
  { notas: [...A, ...FIN], papel: 'todos' },
];
const ACORDES: Record<string, string[]> = {
  Am: ['A2', 'E2', 'A3', 'C4', 'E4'],
  C: ['C3', 'G2', 'G3', 'C4', 'E4'],
};
/* La misma vuelta en todas las frases. */
const ARMONIA = ['Am', 'C', 'C', 'Am'];
const COMPASES = FORMA.length * 4;

const SEMITONO: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function hz(nota: string, trans = 0) {
  const m = /^([A-G])(#?)(\d)$/.exec(nota)!;
  const midi = 12 * (Number(m[3]) + 1) + SEMITONO[m[1]] + (m[2] ? 1 : 0) + trans;
  return 440 * 2 ** ((midi - 69) / 12);
}

interface Evento {
  corchea: number;
  dura: number;
  s: Seccion;
  nota?: string;
  trans?: number;
  fuerza: number;
}

/** Segunda voz: la nota del acorde que queda debajo, a una tercera o más. */
const VOZ_BAJA: Record<string, string> = { C6: 'A5', A5: 'E5', G5: 'E5', E5: 'C5', D5: 'A4', C5: 'A4', A4: 'E4' };

function partitura(): Evento[] {
  const ev: Evento[] = [];
  FORMA.forEach(({ notas, papel }, f) => {
    let c = f * 24;
    for (const [n, d] of notas) {
      if (n) {
        const maderas = papel !== 'metales';
        const metales = papel !== 'maderas';
        if (maderas) ev.push({ corchea: c, dura: d, s: 'clarinete', nota: n, fuerza: 0.85 });
        if (metales) {
          ev.push({ corchea: c, dura: d * 0.85, s: 'trompeta', nota: n, fuerza: 0.75 });
          ev.push({ corchea: c, dura: d * 0.85, s: 'trompeta', nota: VOZ_BAJA[n], fuerza: 0.5 });
        }
        if (papel === 'todos') ev.push({ corchea: c, dura: d, s: 'saxofon', nota: n, trans: -12, fuerza: 0.6 });
      }
      c += d;
    }
  });
  for (let b = 0; b < COMPASES; b++) {
    const { papel } = FORMA[Math.floor(b / 4)];
    const ac = ACORDES[ARMONIA[b % 4]];
    const o = b * 6;
    ev.push({ corchea: o, dura: 1.8, s: 'sousafon', nota: ac[0], fuerza: 1 });
    ev.push({ corchea: o + 3, dura: 1, s: 'sousafon', nota: ac[1], fuerza: 0.8 });
    if (b % 4 === 3) ev.push({ corchea: o + 5, dura: 0.8, s: 'sousafon', nota: ac[1], fuerza: 0.7 });
    for (const c of [2, 5]) for (const n of [ac[2], ac[3]]) ev.push({ corchea: o + c, dura: 0.8, s: 'trombon', nota: n, fuerza: 0.6 });
    // Contracanto del saxofón en arpegio.
    const arp = b % 2 ? [ac[4], ac[3], ac[2]] : [ac[2], ac[3], ac[4]];
    if (papel === 'maderas' || papel === 'metales') [1, 2, 4].forEach((c, i) => ev.push({ corchea: o + c, dura: i === 2 ? 1.8 : 0.9, s: 'saxofon', nota: arp[i], fuerza: 0.6 }));
    for (const [c, f] of [[0, 1], [2, 0.55], [3, 0.85]] as const) ev.push({ corchea: o + c, dura: 1, s: 'bombo', fuerza: f });
    const golpes = b % 8 === 7 ? [0.6, 0.5, 0.7, 0.7, 0.85, 1] : [0.35, 0.3, 0.9, 0.35, 0.35, 0.85];
    golpes.forEach((f, c) => ev.push({ corchea: o + c, dura: 1, s: 'redoblante', fuerza: f }));
    if (b % 8 === 0) ev.push({ corchea: o, dura: 6, s: 'platillos', fuerza: 1 });
    ev.push({ corchea: o + 3, dura: 1, s: 'platillos', fuerza: 0.28 });
  }
  return ev.sort((a, b) => a.corchea - b.corchea);
}

const PARTITURA = partitura();
const TOTAL = COMPASES * 6;

interface Timbre {
  parciales: number[];
  ataque: number;
  brillo: number;
  vol: number;
  vibrato: number;
}
const TIMBRES: Record<'clarinete' | 'saxofon' | 'trompeta' | 'trombon' | 'sousafon', Timbre> = {
  clarinete: { parciales: [1, 0.06, 0.55, 0.05, 0.32, 0.05, 0.16, 0.03, 0.08], ataque: 0.022, brillo: 5, vol: 0.2, vibrato: 4 },
  saxofon: { parciales: [1, 0.75, 0.6, 0.42, 0.3, 0.26, 0.16, 0.1, 0.07, 0.05], ataque: 0.026, brillo: 5, vol: 0.15, vibrato: 7 },
  trompeta: { parciales: [0.7, 0.95, 1, 0.85, 0.65, 0.5, 0.36, 0.25, 0.17, 0.11, 0.07], ataque: 0.016, brillo: 8, vol: 0.115, vibrato: 5 },
  trombon: { parciales: [0.8, 1, 0.85, 0.65, 0.45, 0.32, 0.2, 0.12, 0.07], ataque: 0.024, brillo: 7, vol: 0.14, vibrato: 3 },
  sousafon: { parciales: [1, 0.8, 0.45, 0.24, 0.13, 0.07, 0.03], ataque: 0.02, brillo: 6, vol: 0.42, vibrato: 0 },
};

export class Banda {
  sonando = false;
  readonly activas = new Set<Seccion>(SECCIONES);
  /** Aviso visual cuando una sección ataca una nota. */
  alAtacar: (s: Seccion, fuerza: number) => void = () => {};

  private ctx?: AudioContext;
  private maestro!: GainNode;
  private sala!: GainNode;
  private canales = new Map<Seccion, GainNode>();
  private ondas = new Map<string, PeriodicWave>();
  private ruido!: AudioBuffer;
  private inicio = 0;
  private indice = 0;
  private vuelta = 0;
  private reloj = 0;
  private pulsoLibre = 0;
  private cola: { t: number; s: Seccion; f: number }[] = [];
  /** El mismo en todos los capítulos. */
  private readonly volumen = 0.95;

  private preparar() {
    const ctx = new AudioContext({ latencyHint: 'playback' });
    this.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    comp.connect(ctx.destination);
    this.maestro = ctx.createGain();
    this.maestro.gain.value = 0;
    this.maestro.connect(comp);

    // Reverberación de plaza abierta: impulso corto generado.
    const largo = Math.floor(ctx.sampleRate * 1.5);
    const imp = ctx.createBuffer(2, largo, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = imp.getChannelData(c);
      for (let i = 0; i < largo; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / largo) ** 3.4;
    }
    const conv = ctx.createConvolver();
    conv.buffer = imp;
    this.sala = ctx.createGain();
    this.sala.gain.value = 0.2;
    this.sala.connect(conv).connect(this.maestro);

    const pan: Record<Seccion, number> = { clarinete: -0.35, saxofon: -0.55, trompeta: 0.3, trombon: 0.55, sousafon: 0.05, redoblante: 0.2, bombo: 0, platillos: -0.15 };
    for (const s of SECCIONES) {
      const g = ctx.createGain();
      g.gain.value = this.activas.has(s) ? 1 : 0;
      const p = ctx.createStereoPanner();
      p.pan.value = pan[s];
      g.connect(p);
      p.connect(this.maestro);
      p.connect(this.sala);
      this.canales.set(s, g);
    }
    for (const [k, t] of Object.entries(TIMBRES)) {
      const im = new Float32Array(t.parciales.length + 1);
      t.parciales.forEach((v, i) => (im[i + 1] = v));
      this.ondas.set(k, ctx.createPeriodicWave(new Float32Array(im.length), im));
    }
    this.ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = this.ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  async encender() {
    if (!this.ctx) this.preparar();
    const ctx = this.ctx!;
    await ctx.resume();
    if (this.sonando) return;
    this.sonando = true;
    this.inicio = ctx.currentTime + 0.12;
    this.indice = 0;
    this.vuelta = 0;
    this.pulsoLibre = Math.ceil(this.pulsoLibre / 2) * 2;
    this.maestro.gain.cancelScheduledValues(ctx.currentTime);
    this.maestro.gain.setTargetAtTime(this.volumen, ctx.currentTime, 0.05);
    this.reloj = window.setInterval(() => this.programar(), 60);
    this.programar();
  }

  apagar() {
    if (!this.sonando || !this.ctx) return;
    this.pulsoLibre = this.pulso(0);
    this.sonando = false;
    clearInterval(this.reloj);
    this.cola = [];
    this.maestro.gain.cancelScheduledValues(this.ctx.currentTime);
    this.maestro.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
  }

  /** Posición musical en tiempos; sin sonido avanza sola al mismo tempo. */
  pulso(dt: number) {
    if (this.sonando && this.ctx) return this.pulsoLibre + Math.max(0, (this.ctx.currentTime - this.inicio) / TIEMPO);
    this.pulsoLibre += dt / TIEMPO;
    return this.pulsoLibre;
  }

  alternar(s: Seccion, activa = !this.activas.has(s)) {
    if (activa) this.activas.add(s);
    else this.activas.delete(s);
    const g = this.canales.get(s);
    if (g && this.ctx) g.gain.setTargetAtTime(activa ? 1 : 0, this.ctx.currentTime, 0.03);
  }

  /** Despacha los avisos visuales que ya sonaron. */
  avisar() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    while (this.cola.length && this.cola[0].t <= t) {
      const e = this.cola.shift()!;
      if (this.activas.has(e.s)) this.alAtacar(e.s, e.f);
    }
  }

  private programar() {
    const ctx = this.ctx!;
    // Con la pestaña en segundo plano el temporizador se espacia: miramos más lejos.
    const hasta = ctx.currentTime + (document.hidden ? 1.6 : 0.35);
    for (;;) {
      const e = PARTITURA[this.indice];
      const t = this.inicio + (this.vuelta * TOTAL + e.corchea) * CORCHEA;
      if (t > hasta) break;
      if (t > ctx.currentTime - 0.05) {
        this.tocar(e.s, t, e.dura * CORCHEA, e.fuerza, e.nota, e.trans);
        this.cola.push({ t, s: e.s, f: e.fuerza });
      }
      if (++this.indice >= PARTITURA.length) {
        this.indice = 0;
        this.vuelta++;
      }
    }
  }

  private tocar(s: Seccion, t: number, dura: number, f: number, nota?: string, trans = 0, destino?: AudioNode) {
    const ctx = this.ctx!;
    const sal = destino ?? this.canales.get(s)!;
    const en = Math.max(ctx.currentTime, t + (Math.random() - 0.5) * 0.008);
    if (s === 'bombo') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.setValueAtTime(128, en);
      o.frequency.exponentialRampToValueAtTime(48, en + 0.11);
      g.gain.setValueAtTime(0.85 * f, en);
      g.gain.exponentialRampToValueAtTime(0.001, en + 0.34);
      o.connect(g).connect(sal);
      o.start(en);
      o.stop(en + 0.36);
      this.soplo(en, 0.03, 900, 'lowpass', 0.3 * f, sal);
      return;
    }
    if (s === 'redoblante') {
      this.soplo(en, 0.075 + f * 0.05, 2100, 'highpass', 0.24 * f * f, sal);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(215, en);
      g.gain.setValueAtTime(0.16 * f, en);
      g.gain.exponentialRampToValueAtTime(0.001, en + 0.07);
      o.connect(g).connect(sal);
      o.start(en);
      o.stop(en + 0.08);
      return;
    }
    if (s === 'platillos') {
      this.soplo(en, dura > 1 ? 1.3 : 0.13, 6200, 'highpass', 0.17 * f, sal);
      return;
    }
    const T = TIMBRES[s];
    const fr = hz(nota ?? 'A4', trans);
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.8;
    // El filtro se abre con el ataque: es lo que hace sonar a "metal".
    lp.frequency.setValueAtTime(fr * 1.4, en);
    lp.frequency.linearRampToValueAtTime(Math.min(11000, fr * T.brillo * (0.6 + f * 0.6)), en + T.ataque * 2.4);
    lp.frequency.setTargetAtTime(fr * T.brillo * 0.55, en + T.ataque * 3, 0.12);
    const v = T.vol * f;
    g.gain.setValueAtTime(0, en);
    g.gain.linearRampToValueAtTime(v, en + T.ataque);
    g.gain.setTargetAtTime(v * 0.72, en + T.ataque, 0.09);
    const fin = en + Math.max(0.07, dura * 0.9);
    g.gain.setTargetAtTime(0, fin, 0.028);
    lp.connect(g).connect(sal);
    // Dos ejecutantes ligeramente desafinados: suena a fila, no a teclado.
    for (const d of s === 'sousafon' ? [0] : [-6, 7]) {
      const o = ctx.createOscillator();
      o.setPeriodicWave(this.ondas.get(s)!);
      o.frequency.setValueAtTime(fr * 0.985, en);
      o.frequency.exponentialRampToValueAtTime(fr, en + 0.035);
      o.detune.value = d;
      if (T.vibrato && dura > 0.33) {
        const lfo = ctx.createOscillator();
        const lg = ctx.createGain();
        lfo.frequency.value = 5.4;
        lg.gain.setValueAtTime(0, en + 0.12);
        lg.gain.linearRampToValueAtTime(T.vibrato, en + 0.3);
        lfo.connect(lg).connect(o.detune);
        lfo.start(en);
        lfo.stop(fin + 0.2);
      }
      o.connect(lp);
      o.start(en);
      o.stop(fin + 0.2);
    }
  }

  private soplo(t: number, dura: number, frec: number, tipo: BiquadFilterType, vol: number, sal: AudioNode) {
    const ctx = this.ctx!;
    const n = ctx.createBufferSource();
    n.buffer = this.ruido;
    n.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = tipo;
    f.frequency.value = frec;
    const g = ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.0002, vol), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    n.connect(f).connect(g).connect(sal);
    n.start(t, Math.random());
    n.stop(t + dura + 0.02);
  }

  private async listo() {
    if (!this.ctx) this.preparar();
    await this.ctx!.resume();
    if (!this.sonando) this.maestro.gain.setTargetAtTime(0.8, this.ctx!.currentTime, 0.01);
    return this.ctx!.currentTime + 0.03;
  }

  /** Un toque corto del instrumento, para cuando se pulsa a un músico. */
  async muestra(s: Seccion) {
    const t = await this.listo();
    const sal = this.maestro;
    if (s === 'redoblante') [0, 1, 2, 2.5, 3].forEach((c, i) => this.tocar(s, t + c * CORCHEA, 0.1, i === 4 ? 1.2 : 0.8, undefined, 0, sal));
    else if (s === 'bombo') [0, 2, 3].forEach((c) => this.tocar(s, t + c * CORCHEA, 0.1, 1, undefined, 0, sal));
    else if (s === 'platillos') this.tocar(s, t, 2, 1.2, undefined, 0, sal);
    else {
      const base: Record<string, string[]> = {
        clarinete: ['A4', 'C5', 'E5', 'A5'], saxofon: ['A3', 'C4', 'E4', 'A4'], trompeta: ['A4', 'A4', 'C5', 'E5'],
        trombon: ['A2', 'E3', 'A3', 'C4'], sousafon: ['A2', 'E2', 'G2', 'A2'],
      };
      base[s].forEach((n, i) => this.tocar(s, t + i * CORCHEA * 1.1, i === 3 ? 0.55 : CORCHEA, 1.1, n, 0, sal));
    }
  }

  /** Golpe de bombo afinado; se usa al recorrer el palmarés. */
  async golpe(suave = false) {
    if (suave && !this.ctx) return;
    this.tocar('bombo', await this.listo(), 0.1, suave ? 0.5 : 1, undefined, 0, this.maestro);
  }

  /** Estallido de pólvora, solo si el sonido ya está encendido. */
  polvora() {
    if (!this.ctx || !this.sonando) return;
    const t = this.ctx.currentTime + 1.1;
    this.soplo(t, 0.9, 420, 'lowpass', 0.5, this.maestro);
    for (let i = 0; i < 9; i++) this.soplo(t + 0.25 + Math.random() * 0.8, 0.03, 3000, 'highpass', 0.05, this.maestro);
  }
}
