import type { Seccion } from '../audio/banda';

export const REPO = 'https://github.com/danilokosam/bandas-musicales-samaniego';

/** A dónde escribir para aportar datos. */
export const CONTACTO = 'https://www.facebook.com/share/1QkcJGUkYH/';

export const CAPITULOS = [
  { id: 'inicio', nombre: 'Inicio' },
  { id: 'origen', nombre: '1983' },
  { id: 'desfile', nombre: 'Desfile' },
  { id: 'banda', nombre: 'La banda' },
  { id: 'danzas', nombre: 'Danzas' },
  { id: 'municipios', nombre: 'Nariño' },
  { id: 'palmares', nombre: 'Palmarés' },
  { id: 'noche', nombre: 'Noche' },
] as const;

export const INSTRUMENTOS: { id: Seccion; nombre: string; corto: string; papel: string }[] = [
  { id: 'clarinete', nombre: 'Flautas y clarinetes', corto: 'Clarinetes', papel: 'Llevan la melodía' },
  { id: 'saxofon', nombre: 'Saxofones', corto: 'Saxofones', papel: 'Responden con el contracanto' },
  { id: 'trompeta', nombre: 'Trompetas', corto: 'Trompetas', papel: 'Dan el brillo, a dos voces' },
  { id: 'trombon', nombre: 'Trombones', corto: 'Trombones', papel: 'Marcan el contratiempo' },
  { id: 'sousafon', nombre: 'Sousafones', corto: 'Sousafones', papel: 'Sostienen el bajo' },
  { id: 'redoblante', nombre: 'Redoblante', corto: 'Redoblante', papel: 'Empuja la marcha' },
  { id: 'bombo', nombre: 'Bombo', corto: 'Bombo', papel: 'Es el paso de la banda' },
  { id: 'platillos', nombre: 'Platillos', corto: 'Platillos', papel: 'Abren cada frase' },
];

/** Primeros puestos de 2026, con puntaje, premio y a dónde van (Radio Viva Fénix, 19 de agosto de 2026). */
export const CATEGORIAS = [
  { nombre: 'Infantil', banda: 'Banda Escuela Colombia', municipio: 'Gualmatán', puntos: '86,8', premio: '$6 millones', sigue: 'Paipa' },
  { nombre: 'Básica', banda: 'Banda Sinfónica 20 de Septiembre', municipio: 'Puerres', puntos: '83,29', premio: '$6 millones', sigue: 'Paipa' },
  { nombre: 'Juvenil', banda: 'Red de Escuelas', municipio: 'Pasto', puntos: '88', premio: '$6 millones', sigue: 'Paipa' },
  { nombre: 'Fiestera Académica', banda: 'A Son de Qué', municipio: 'Pasto', puntos: '96,45', premio: '$3 millones', sigue: 'Paipa' },
  { nombre: 'Fiestera Tradicional', banda: 'Banda Fiestera de Guaitarilla', municipio: 'Guaitarilla', puntos: '90,41', premio: '$2,5 millones', sigue: 'Vianí' },
];

export const FUENTES: { titulo: string; autor: string; url: string }[] = [
  { titulo: 'Parques y monumentos de Samaniego', autor: 'Samaniego Ciudad Cultural', url: 'https://samaniego-ciudadcultural.blogspot.com/2017/03/parques-y-monumentos-de-samaniego-fue.html' },
  { titulo: 'Historia del Concurso de Bandas Musicales en Samaniego', autor: 'L. A. Romero, Á. G. Santacruz y C. O. Vallejo, Universidad de Nariño, 2012', url: 'https://sired.udenar.edu.co/5042/1/85501.pdf' },
  { titulo: 'Historia del concurso', autor: 'Blog Concurso de Bandas de Samaniego', url: 'http://bandassamaniego.blogspot.com/p/historia.html' },
  { titulo: 'El sur de Colombia es el norte de la paz', autor: 'Gaceta, 2025', url: 'https://gaceta.co/contenidos/paz-bandas-samaniego-narino/' },
  { titulo: 'Programación del XLI Concurso', autor: 'Radio Nacional de Colombia, 2025', url: 'https://www.radionacional.co/cultura/tradiciones/concurso-departamental-de-bandas-musicales-en-samaniego-programacion' },
  { titulo: 'Melodías hasta el amanecer', autor: 'Radio Nacional de Colombia, 2025', url: 'https://radionacional.co/cultura/tradiciones/concurso-bandas-de-samaniego-2025-melodias-hasta-el-amanecer' },
  { titulo: 'Ganadores del XLI Concurso', autor: 'Radio Nacional de Colombia, 2025', url: 'https://www.radionacional.co/cultura/xli-concurso-departamental-de-bandas-musicales-en-samaniego-musica-para-transformar' },
  { titulo: 'Balance del XLII Concurso', autor: 'Gobernación de Nariño, 2026', url: 'https://narino.gov.co/noticias/narino-proyecta-sus-bandas-musicales-a-escenarios-nacionales-luego-del-xlii-concurso-departamental-de-samaniego/' },
  { titulo: 'Ganadores del XLII Concurso', autor: 'Informativo del Guaico, 2026', url: 'https://informativodelguaico.com/estos-fueron-los-ganadores-del-xlii-concurso-departamental-de-bandas-musicales-de-samaniego/' },
  { titulo: 'Categorías, puntajes y premios de 2026', autor: 'Radio Viva Fénix, 2026', url: 'https://www.radiovivafenix.com/1220/noticia/regionales/samaniego-acogio-el-xlii-concurso-departamental-de-bandas-musicales-de-narino' },
  { titulo: 'Samaniego: población, altitud y distancias', autor: 'Wikipedia, con datos del DANE y la Alcaldía', url: 'https://es.wikipedia.org/wiki/Samaniego_(Nari%C3%B1o)' },
  { titulo: 'Clima de Samaniego, 1981–2010', autor: 'IDEAM, vía Wikipedia', url: 'https://en.wikipedia.org/wiki/Samaniego,_Nari%C3%B1o' },
  { titulo: 'La Guaneña: origen e historia', autor: 'Wikipedia', url: 'https://es.wikipedia.org/wiki/La_Guane%C3%B1a' },
  { titulo: 'La Guaneña: melodía tradicional', autor: 'Consultada en la partitura de Alejandro Ruiz Rojas, Toca Partituras', url: 'https://www.tocapartituras.com/2018/06/3-partituras-de-bambuco-la-guanena-mi.html' },
  { titulo: 'Gualmatán gana en Paipa', autor: 'Informativo del Guaico, 2026', url: 'https://informativodelguaico.com/banda-escuela-colombia-de-gualmatan-gano-el-concurso-nacional-de-bandas-de-paipa-en-categoria-infantil/' },
  { titulo: 'Proyecto de ley de patrimonio cultural inmaterial', autor: 'Gaceta del Congreso 1489 de 2025', url: 'https://normograma.com/legibus/legibus/gacetas/2025/GC_1489_2025.pdf' },
];
