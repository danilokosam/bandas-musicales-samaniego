import type { Seccion } from '../audio/banda';

export const REPO = 'https://github.com/danilokosam/bandas-musicales-samaniego';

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

export const INSTRUMENTOS: { id: Seccion; nombre: string; papel: string }[] = [
  { id: 'clarinete', nombre: 'Flautas y clarinetes', papel: 'Llevan la melodía' },
  { id: 'saxofon', nombre: 'Saxofones', papel: 'Responden con el contracanto' },
  { id: 'trompeta', nombre: 'Trompetas', papel: 'Dan el brillo, a dos voces' },
  { id: 'trombon', nombre: 'Trombones', papel: 'Marcan el contratiempo' },
  { id: 'sousafon', nombre: 'Sousafones', papel: 'Sostienen el bajo' },
  { id: 'redoblante', nombre: 'Redoblante', papel: 'Empuja la marcha' },
  { id: 'bombo', nombre: 'Bombo', papel: 'Es el paso de la banda' },
  { id: 'platillos', nombre: 'Platillos', papel: 'Abren cada frase' },
];

export const FUENTES: { titulo: string; autor: string; url: string }[] = [
  { titulo: 'Historia del Concurso de Bandas Musicales en Samaniego', autor: 'L. A. Romero, Á. G. Santacruz y C. O. Vallejo, Universidad de Nariño, 2012', url: 'https://sired.udenar.edu.co/5042/1/85501.pdf' },
  { titulo: 'Historia del concurso', autor: 'Blog Concurso de Bandas de Samaniego', url: 'http://bandassamaniego.blogspot.com/p/historia.html' },
  { titulo: 'El sur de Colombia es el norte de la paz', autor: 'Gaceta, 2025', url: 'https://gaceta.co/contenidos/paz-bandas-samaniego-narino/' },
  { titulo: 'Programación del XLI Concurso', autor: 'Radio Nacional de Colombia, 2025', url: 'https://www.radionacional.co/cultura/tradiciones/concurso-departamental-de-bandas-musicales-en-samaniego-programacion' },
  { titulo: 'Melodías hasta el amanecer', autor: 'Radio Nacional de Colombia, 2025', url: 'https://radionacional.co/cultura/tradiciones/concurso-bandas-de-samaniego-2025-melodias-hasta-el-amanecer' },
  { titulo: 'Ganadores del XLI Concurso', autor: 'Radio Nacional de Colombia, 2025', url: 'https://www.radionacional.co/cultura/xli-concurso-departamental-de-bandas-musicales-en-samaniego-musica-para-transformar' },
  { titulo: 'Balance del XLII Concurso', autor: 'Gobernación de Nariño, 2026', url: 'https://narino.gov.co/noticias/narino-proyecta-sus-bandas-musicales-a-escenarios-nacionales-luego-del-xlii-concurso-departamental-de-samaniego/' },
  { titulo: 'Ganadores del XLII Concurso', autor: 'Informativo del Guaico, 2026', url: 'https://informativodelguaico.com/estos-fueron-los-ganadores-del-xlii-concurso-departamental-de-bandas-musicales-de-samaniego/' },
  { titulo: 'Gualmatán gana en Paipa', autor: 'Informativo del Guaico, 2026', url: 'https://informativodelguaico.com/banda-escuela-colombia-de-gualmatan-gano-el-concurso-nacional-de-bandas-de-paipa-en-categoria-infantil/' },
  { titulo: 'Proyecto de ley de patrimonio cultural inmaterial', autor: 'Gaceta del Congreso 1489 de 2025', url: 'https://normograma.com/legibus/legibus/gacetas/2025/GC_1489_2025.pdf' },
];
