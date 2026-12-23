import palmares from './palmares.json';
import narino from './narino.json';

export interface Puesto {
  puesto: number;
  banda: string;
  municipio: string | null;
  puntaje?: number;
}
export interface Edicion {
  anio: number;
  edicion: number | null;
  romano: string | null;
  fechas?: string | null;
  estado: 'documentada' | 'parcial' | 'sin-datos' | 'no-realizada';
  resultados: { categoria: string; puestos: Puesto[] }[];
  nota?: string;
  fuente?: { titulo: string; url: string };
}
export interface Municipio {
  nombre: string;
  centro: [number, number];
  poligonos: [number, number][][];
}

export const EDICIONES = palmares as unknown as Edicion[];
export const MUNICIPIOS = narino.municipios as unknown as Municipio[];

export interface Historial {
  /** Primeros puestos documentados, sumando todas las categorías. */
  primeros: number;
  podios: number;
  /** Bandas del municipio con los años en que ganaron. */
  bandas: { nombre: string; anios: number[] }[];
}

export const HISTORIAL: Map<string, Historial> = (() => {
  const m = new Map<string, Historial>();
  for (const e of EDICIONES)
    for (const r of e.resultados)
      for (const p of r.puestos) {
        if (!p.municipio) continue;
        const h = m.get(p.municipio) ?? { primeros: 0, podios: 0, bandas: [] };
        h.podios++;
        let b = h.bandas.find((x) => x.nombre === p.banda);
        if (!b) h.bandas.push((b = { nombre: p.banda, anios: [] }));
        if (p.puesto === 1) {
          h.primeros++;
          if (!b.anios.includes(e.anio)) b.anios.push(e.anio);
        }
        m.set(p.municipio, h);
      }
  for (const h of m.values()) h.bandas.sort((a, b) => b.anios.length - a.anios.length);
  return m;
})();

/** Ganador que representa a la edición en el bombo: la categoría principal. */
export function ganador(e: Edicion): Puesto | undefined {
  const orden = ['General', 'A', 'Mayores', 'Básica', 'Juvenil', 'Infantil'];
  for (const c of orden) {
    const p = e.resultados.find((r) => r.categoria === c)?.puestos.find((x) => x.puesto === 1 && x.municipio);
    if (p) return p;
  }
  return undefined;
}
