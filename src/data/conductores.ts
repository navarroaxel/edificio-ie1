/**
 * Fichas de los conductores elegidos, de la Guía Técnica Prysmian 2016 (1BT_1_0). Las páginas son las del PDF.
 * - Circuitos de la UF: Superastic Jet/Flex (H07V-K), IRAM NM 247-3, 450/750 V.
 * - Alimentadores y montantes: Sintenax Valio, IRAM 2178, 0,6/1,1 kV.
 */
export type CableTable = { columns: readonly string[]; rows: readonly { section: number; used?: string; values: readonly (string | number)[] }[] }
export type CableSheet = {
  id: string
  name: string
  norm: string
  voltage: string
  summary: string
  facts: readonly (readonly [string, string])[]
  table: CableTable
  tableTitle: string
  source: string
}

export const SUPERASTIC: CableSheet = {
  id: 'superastic',
  name: 'Prysmian Superastic Jet / Flex (H07V-K)',
  norm: 'IRAM NM 247-3',
  voltage: '450 / 750 V',
  summary: 'Cable flexible para instalaciones de iluminación y distribución de energía en el interior de edificios, en cañerías embutidas o a la vista y en cableado de tableros. Superastic Jet hasta 6 mm² inclusive y Superastic Flex para secciones mayores.',
  facts: [
    ['Conductor', 'Cobre electrolítico recocido, cuerda flexible clase 5 (IRAM NM 280 / IEC 60228)'],
    ['Temperatura máxima en el conductor', '70 °C en servicio continuo, 160 °C en cortocircuito'],
    ['Aislación', 'PVC ecológico; colores marrón, blanco, negro, rojo, celeste y verde/amarillo'],
    ['Ensayos de fuego', 'No propagación de la llama (IRAM NM IEC 60332-1) y del incendio (IEC 60332-3-23, categoría B)'],
    ['Condiciones de empleo', 'Cañerías embutidas, cañerías a la vista y cableado de tableros'],
    ['Certificación', 'Sello IRAM de seguridad eléctrica'],
  ],
  tableTitle: 'Características técnicas (tabla de la guía, cañerías embutidas en mampostería, 40 °C)',
  table: {
    columns: ['Sección (mm²)', 'Ø máx. alambres (mm)', 'Espesor aislación (mm)', 'Ø exterior (mm)', 'Masa (kg/km)', 'Iadm 2 cond. (A)', 'Iadm 3 cond. (A)', 'Caída GDC (V/A·km)', 'R a 20 °C c.c. (Ω/km)'],
    rows: [
      { section: 1.5, used: 'Iluminación (IUG)', values: [0.26, 0.7, 3.0, 20, 15, 14, 26, 13.3] },
      { section: 2.5, used: 'Tomas (TUG y TUE)', values: [0.26, 0.8, 3.6, 31, 21, 18, 15, 7.98] },
      { section: 4, values: [0.31, 0.8, 4.1, 46, 28, 25, 10, 4.95] },
      { section: 6, used: 'ACU (monofásico, fase T)', values: [0.31, 0.8, 4.7, 65, 36, 32, 6.5, 3.3] },
      { section: 10, values: [0.41, 1.0, 6.0, 107, 50, 44, 3.8, 1.91] },
      { section: 16, values: [0.41, 1.0, 7.0, 168, 66, 59, 2.4, 1.21] },
      { section: 25, values: [0.41, 1.2, 9.6, 268, 88, 77, 1.6, 0.78] },
    ],
  },
  source: 'Guía Técnica Prysmian 2016, páginas 6 (descripción) y 7 (tabla).',
}

export const SINTENAX: CableSheet = {
  id: 'sintenax',
  name: 'Prysmian Sintenax Valio (VV-K / VV-R)',
  norm: 'IRAM 2178 (IEC 60502-1)',
  voltage: '0,6 / 1,1 kV',
  summary: 'Cable para distribución de energía en baja tensión en edificios e instalaciones industriales, en tendidos subterráneos o sobre bandejas. Es el cable de los alimentadores y de las montantes (Anexo I).',
  facts: [
    ['Conductor', 'Cobre electrolítico; unipolares con cuerda flexible clase 5 hasta 240 mm²'],
    ['Temperatura máxima en el conductor', '70 °C en servicio continuo, 160 °C en cortocircuito'],
    ['Aislación', 'PVC especial; los unipolares son de color marrón'],
    ['Envoltura', 'PVC tipo ST2, IRAM 2178, con marcación secuencial de longitud'],
    ['Ensayos de fuego', 'No propagación de la llama (IRAM NM IEC 60332-1) y del incendio (IRAM NM IEC 60332-3-24)'],
    ['Condiciones de empleo', 'En bandejas, directamente enterrado, enterrado en canaletas y en cañerías'],
  ],
  tableTitle: 'Cables unipolares con conductores de cobre',
  table: {
    columns: ['Sección (mm²)', 'Ø conductor (mm)', 'Espesor aislación (mm)', 'Espesor envoltura (mm)', 'Ø exterior (mm)', 'Masa (kg/km)', 'R máx. a 70 °C y 50 Hz (Ω/km)', 'X a 50 Hz (Ω/km)'],
    rows: [
      { section: 4, used: 'Alimentador 3 amb. (pisos 1 a 5)', values: [2.4, 1.0, 1.4, 8, 92, 5.92, 0.189] },
      { section: 6, used: 'Alimentador 3 amb. (pisos 6 a 9) y 4 amb. (todos)', values: [3.0, 1.0, 1.4, 9, 115, 3.95, 0.18] },
      { section: 10, used: 'Alimentador 3 amb. (pisos 10 y 11)', values: [3.9, 1.0, 1.4, 10, 165, 2.29, 0.17] },
      { section: 16, values: [4.9, 1.0, 1.4, 11, 230, 1.45, 0.162] },
      { section: 25, values: [7.0, 1.2, 1.4, 13, 346, 0.933, 0.154] },
    ],
  },
  source: 'Guía Técnica Prysmian 2016, páginas 14 y 15 (descripción) y 16 (tabla).',
}
