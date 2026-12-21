import type { ColorGroup, TileConfig, TokenId } from './gameTypes.ts';

export const MAX_PLAYERS = 6;

export const COLOR_GROUP_META: Record<
  ColorGroup,
  { label: string; hex: string; textHex: string; groupSize: number }
> = {
  brown: { label: 'Colombia', hex: '#8C5230', textHex: '#FFFFFF', groupSize: 3 },
  lightblue: { label: 'Indonesia', hex: '#3B9ED8', textHex: '#0F172A', groupSize: 3 },
  pink: { label: 'Venezuela', hex: '#C23B7D', textHex: '#FFFFFF', groupSize: 3 },
  orange: { label: 'Japón', hex: '#D97724', textHex: '#FFFFFF', groupSize: 3 },
  red: { label: 'Francia', hex: '#C42B2B', textHex: '#FFFFFF', groupSize: 3 },
  yellow: { label: 'Internacional', hex: '#D9A520', textHex: '#0F172A', groupSize: 0 },
  green: { label: 'USA', hex: '#1F7A4D', textHex: '#FFFFFF', groupSize: 2 },
  darkblue: { label: 'España', hex: '#1E3A8A', textHex: '#FFFFFF', groupSize: 2 },
  railroad: { label: 'Aeropuerto', hex: '#27323A', textHex: '#FFFFFF', groupSize: 4 },
  utility: { label: 'Servicio', hex: '#475569', textHex: '#FFFFFF', groupSize: 2 },
};

export const TOKENS: Array<{ id: TokenId; name: string; subtitle: string }> = [
  { id: 'hat', name: 'Sombrero de Copa', subtitle: 'Clásico de gala' },
  { id: 'car', name: 'Automóvil Clásico', subtitle: 'Gran turismo 1928' },
  { id: 'ship', name: 'Barco de Vapor', subtitle: 'Travesía imperial' },
  { id: 'dog', name: 'Perro Terrier', subtitle: 'Compañero leal' },
  { id: 'thimble', name: 'Dedal Dorado', subtitle: 'Sastrería fina' },
  { id: 'crown', name: 'Corona Imperial', subtitle: 'Emblema real' },
];

export const PLAYER_COLORS = [
  '#D4AF37', // Dorado imperial
  '#E05252', // Rubí
  '#38BDF8', // Zafiro claro
  '#34D399', // Jade
  '#F59E0B', // Ámbar
  '#C084FC', // Amatista
];

export const BOT_NAMES = [
  'Duque Álvaro',
  'Condesa Sofía',
  'Barón Mateo',
  'Marquesa Clara',
  'Lord Víctor',
];

export const BOARD_TILES: TileConfig[] = [
  { id: 0, name: 'Salida', shortName: 'SALIDA', type: 'go' },

  // BARATOS — COLOMBIA (Marrón)
  {
    id: 1,
    name: 'Bogotá',
    shortName: 'Bogotá',
    country: 'Colombia',
    type: 'property',
    colorGroup: 'brown',
    price: 60,
    rent: [4, 20, 60, 180, 320, 450],
    houseCost: 50,
    mortgageValue: 30,
  },
  { id: 2, name: 'Caja de Comunidad', shortName: 'Comunidad', type: 'chest' },
  {
    id: 3,
    name: 'Medellín',
    shortName: 'Medellín',
    country: 'Colombia',
    type: 'property',
    colorGroup: 'brown',
    price: 60,
    rent: [4, 20, 60, 180, 320, 450],
    houseCost: 50,
    mortgageValue: 30,
  },
  {
    id: 4,
    name: 'Barranquilla',
    shortName: 'Barranquilla',
    country: 'Colombia',
    type: 'property',
    colorGroup: 'brown',
    price: 80,
    rent: [6, 30, 80, 220, 360, 500],
    houseCost: 50,
    mortgageValue: 40,
  },
  {
    id: 5,
    name: 'Aeropuerto El Dorado',
    shortName: 'Aerop. Dorado',
    country: 'Colombia',
    type: 'railroad',
    colorGroup: 'railroad',
    price: 200,
    rent: [25, 50, 100, 200],
    mortgageValue: 100,
  },

  // BARATOS — INDONESIA (Celeste)
  {
    id: 6,
    name: 'Jakarta',
    shortName: 'Jakarta',
    country: 'Indonesia',
    type: 'property',
    colorGroup: 'lightblue',
    price: 100,
    rent: [6, 30, 90, 270, 400, 550],
    houseCost: 50,
    mortgageValue: 50,
  },
  { id: 7, name: 'Suerte', shortName: 'Suerte', type: 'chance' },
  {
    id: 8,
    name: 'Semarang',
    shortName: 'Semarang',
    country: 'Indonesia',
    type: 'property',
    colorGroup: 'lightblue',
    price: 100,
    rent: [6, 30, 90, 270, 400, 550],
    houseCost: 50,
    mortgageValue: 50,
  },
  {
    id: 9,
    name: 'Bali',
    shortName: 'Bali',
    country: 'Indonesia',
    type: 'property',
    colorGroup: 'lightblue',
    price: 120,
    rent: [8, 40, 100, 300, 450, 600],
    houseCost: 50,
    mortgageValue: 60,
  },

  { id: 10, name: 'Cárcel / De Visita', shortName: 'CÁRCEL', type: 'jail' },

  // BARATOS — VENEZUELA (Magenta)
  {
    id: 11,
    name: 'Caracas',
    shortName: 'Caracas',
    country: 'Venezuela',
    type: 'property',
    colorGroup: 'pink',
    price: 140,
    rent: [10, 50, 150, 450, 625, 750],
    houseCost: 100,
    mortgageValue: 70,
  },
  {
    id: 12,
    name: 'Compañía de Electricidad',
    shortName: 'Electricidad',
    type: 'utility',
    colorGroup: 'utility',
    price: 150,
    mortgageValue: 75,
  },
  {
    id: 13,
    name: 'Mérida',
    shortName: 'Mérida',
    country: 'Venezuela',
    type: 'property',
    colorGroup: 'pink',
    price: 140,
    rent: [10, 50, 150, 450, 625, 750],
    houseCost: 100,
    mortgageValue: 70,
  },
  {
    id: 14,
    name: 'Margarita',
    shortName: 'Margarita',
    country: 'Venezuela',
    type: 'property',
    colorGroup: 'pink',
    price: 160,
    rent: [12, 60, 180, 500, 700, 900],
    houseCost: 100,
    mortgageValue: 80,
  },
  {
    id: 15,
    name: 'Aeropuerto Haneda',
    shortName: 'Aerop. Haneda',
    country: 'Japón',
    type: 'railroad',
    colorGroup: 'railroad',
    price: 200,
    rent: [25, 50, 100, 200],
    mortgageValue: 100,
  },

  // MEDIOS — JAPÓN (Naranja)
  {
    id: 16,
    name: 'Tokyo',
    shortName: 'Tokyo',
    country: 'Japón',
    type: 'property',
    colorGroup: 'orange',
    price: 180,
    rent: [14, 70, 200, 550, 750, 950],
    houseCost: 100,
    mortgageValue: 90,
  },
  { id: 17, name: 'Caja de Comunidad', shortName: 'Comunidad', type: 'chest' },
  {
    id: 18,
    name: 'Shibuya',
    shortName: 'Shibuya',
    country: 'Japón',
    type: 'property',
    colorGroup: 'orange',
    price: 180,
    rent: [14, 70, 200, 550, 750, 950],
    houseCost: 100,
    mortgageValue: 90,
  },
  {
    id: 19,
    name: 'Kyoto',
    shortName: 'Kyoto',
    country: 'Japón',
    type: 'property',
    colorGroup: 'orange',
    price: 200,
    rent: [16, 80, 220, 600, 800, 1000],
    houseCost: 100,
    mortgageValue: 100,
  },

  { id: 20, name: 'Parking Gratuito', shortName: 'PARKING', type: 'parking' },

  // MEDIOS — FRANCIA (Rojo)
  {
    id: 21,
    name: 'París',
    shortName: 'París',
    country: 'Francia',
    type: 'property',
    colorGroup: 'red',
    price: 220,
    rent: [18, 90, 250, 700, 875, 1050],
    houseCost: 150,
    mortgageValue: 110,
  },
  { id: 22, name: 'Suerte', shortName: 'Suerte', type: 'chance' },
  {
    id: 23,
    name: 'Marsella',
    shortName: 'Marsella',
    country: 'Francia',
    type: 'property',
    colorGroup: 'red',
    price: 220,
    rent: [18, 90, 250, 700, 875, 1050],
    houseCost: 150,
    mortgageValue: 110,
  },
  {
    id: 24,
    name: 'Lyon',
    shortName: 'Lyon',
    country: 'Francia',
    type: 'property',
    colorGroup: 'red',
    price: 240,
    rent: [20, 100, 300, 750, 925, 1100],
    houseCost: 150,
    mortgageValue: 120,
  },
  {
    id: 25,
    name: 'Aeropuerto Charles de Gaulle',
    shortName: 'Aerop. París',
    country: 'Francia',
    type: 'railroad',
    colorGroup: 'railroad',
    price: 200,
    rent: [25, 50, 100, 200],
    mortgageValue: 100,
  },
  { id: 26, name: 'Impuesto sobre la Renta', shortName: 'Imp. Renta', type: 'tax', taxAmount: 200 },
  { id: 27, name: 'Caja de Comunidad', shortName: 'Comunidad', type: 'chest' },
  {
    id: 28,
    name: 'Compañía de Aguas',
    shortName: 'Aguas',
    type: 'utility',
    colorGroup: 'utility',
    price: 150,
    mortgageValue: 75,
  },
  { id: 29, name: 'Suerte', shortName: 'Suerte', type: 'chance' },

  { id: 30, name: 'Ve a la Cárcel', shortName: 'A LA CÁRCEL', type: 'go_to_jail' },

  // CAROS — USA (Verde Esmeralda)
  {
    id: 31,
    name: 'Washington',
    shortName: 'Washington',
    country: 'USA',
    type: 'property',
    colorGroup: 'green',
    price: 300,
    rent: [26, 130, 390, 900, 1100, 1275],
    houseCost: 200,
    mortgageValue: 150,
  },
  { id: 32, name: 'Caja de Comunidad', shortName: 'Comunidad', type: 'chest' },
  {
    id: 33,
    name: 'Miami',
    shortName: 'Miami',
    country: 'USA',
    type: 'property',
    colorGroup: 'green',
    price: 320,
    rent: [28, 150, 450, 1000, 1200, 1400],
    houseCost: 200,
    mortgageValue: 160,
  },
  { id: 34, name: 'Impuesto Aduanero', shortName: 'Aduanas', type: 'tax', taxAmount: 150 },
  {
    id: 35,
    name: 'Aeropuerto Barajas',
    shortName: 'Aerop. Barajas',
    country: 'España',
    type: 'railroad',
    colorGroup: 'railroad',
    price: 200,
    rent: [25, 50, 100, 200],
    mortgageValue: 100,
  },
  { id: 36, name: 'Suerte', shortName: 'Suerte', type: 'chance' },

  // CAROS — ESPAÑA (Azul Real)
  {
    id: 37,
    name: 'Madrid',
    shortName: 'Madrid',
    country: 'España',
    type: 'property',
    colorGroup: 'darkblue',
    price: 350,
    rent: [35, 175, 500, 1100, 1300, 1500],
    houseCost: 200,
    mortgageValue: 175,
  },
  { id: 38, name: 'Impuesto de Lujo', shortName: 'Imp. Lujo', type: 'tax', taxAmount: 100 },
  {
    id: 39,
    name: 'Barcelona',
    shortName: 'Barcelona',
    country: 'España',
    type: 'property',
    colorGroup: 'darkblue',
    price: 400,
    rent: [50, 200, 600, 1400, 1700, 2000],
    houseCost: 200,
    mortgageValue: 200,
  },
];

export interface CardDefinition {
  id: string;
  deck: 'chance' | 'chest';
  title: string;
  description: string;
  action:
    | { type: 'money'; amount: number }
    | { type: 'move'; targetTile: number; passGo?: boolean }
    | { type: 'move_relative'; delta: number }
    | { type: 'nearest_railroad' }
    | { type: 'go_to_jail' }
    | { type: 'jail_card' }
    | { type: 'repairs'; perHouse: number; perHotel: number }
    | { type: 'collect_each'; amount: number }
    | { type: 'pay_each'; amount: number };
}

export const CHANCE_CARDS: CardDefinition[] = [
  {
    id: 'ch_1',
    deck: 'chance',
    title: 'Avanza hasta la Salida',
    description: 'Coloca tu ficha en la casilla Salida y cobra $200 de la banca.',
    action: { type: 'move', targetTile: 0, passGo: true },
  },
  {
    id: 'ch_2',
    deck: 'chance',
    title: 'Viaje de Gala a Barcelona',
    description: 'Vuela directamente hasta Barcelona, España.',
    action: { type: 'move', targetTile: 39, passGo: true },
  },
  {
    id: 'ch_3',
    deck: 'chance',
    title: 'Cumbre Gastronómica en Lyon',
    description: 'Avanza hasta Lyon, Francia. Si pasas por la Salida, cobra $200.',
    action: { type: 'move', targetTile: 24, passGo: true },
  },
  {
    id: 'ch_4',
    deck: 'chance',
    title: 'Escala en Caracas',
    description: 'Avanza hasta Caracas, Venezuela. Si pasas por la Salida, cobra $200.',
    action: { type: 'move', targetTile: 11, passGo: true },
  },
  {
    id: 'ch_5',
    deck: 'chance',
    title: 'Vuelo Internacional Expreso',
    description: 'Avanza hasta el aeropuerto más cercano en la ruta.',
    action: { type: 'nearest_railroad' },
  },
  {
    id: 'ch_6',
    deck: 'chance',
    title: 'Dividendo Bancario',
    description: 'El banco te abona un dividendo extraordinario de $50.',
    action: { type: 'money', amount: 50 },
  },
  {
    id: 'ch_7',
    deck: 'chance',
    title: 'Salvoconducto Real',
    description: 'Quedas libre de la cárcel. Guarda esta carta hasta que la necesites.',
    action: { type: 'jail_card' },
  },
  {
    id: 'ch_8',
    deck: 'chance',
    title: 'Desvío Inesperado',
    description: 'Retrocede 3 casillas por retrasos en la ruta.',
    action: { type: 'move_relative', delta: -3 },
  },
  {
    id: 'ch_9',
    deck: 'chance',
    title: 'Orden de Detención',
    description: 'Ve directamente a la cárcel sin pasar por la Salida ni cobrar $200.',
    action: { type: 'go_to_jail' },
  },
  {
    id: 'ch_10',
    deck: 'chance',
    title: 'Reforma de Fachadas',
    description: 'Haz reparaciones generales: paga $25 por cada casa y $100 por cada hotel.',
    action: { type: 'repairs', perHouse: 25, perHotel: 100 },
  },
  {
    id: 'ch_11',
    deck: 'chance',
    title: 'Multa de Circulación',
    description: 'Exceso de velocidad en el bulevar. Paga $15.',
    action: { type: 'money', amount: -15 },
  },
  {
    id: 'ch_12',
    deck: 'chance',
    title: 'Vuelo a Aeropuerto El Dorado',
    description: 'Viaja hasta Aeropuerto El Dorado. Si pasas por la Salida, cobra $200.',
    action: { type: 'move', targetTile: 5, passGo: true },
  },
  {
    id: 'ch_13',
    deck: 'chance',
    title: 'Presidente del Consejo',
    description: 'Has sido elegido presidente de la junta. Paga $50 a cada jugador.',
    action: { type: 'pay_each', amount: 50 },
  },
  {
    id: 'ch_14',
    deck: 'chance',
    title: 'Vencimiento de Bonos',
    description: 'Tus bonos inmobiliarios han madurado. Cobra $150.',
    action: { type: 'money', amount: 150 },
  },
];

export const CHEST_CARDS: CardDefinition[] = [
  {
    id: 'cc_1',
    deck: 'chest',
    title: 'Avanza hasta la Salida',
    description: 'Regresa a la Salida y cobra $200.',
    action: { type: 'move', targetTile: 0, passGo: true },
  },
  {
    id: 'cc_2',
    deck: 'chest',
    title: 'Error Bancario a tu Favor',
    description: 'Auditoría favorable en la cámara de comercio. Cobra $200.',
    action: { type: 'money', amount: 200 },
  },
  {
    id: 'cc_3',
    deck: 'chest',
    title: 'Honorarios Médicos',
    description: 'Abona $50 en concepto de consulta privada.',
    action: { type: 'money', amount: -50 },
  },
  {
    id: 'cc_4',
    deck: 'chest',
    title: 'Venta de Acciones',
    description: 'Liquidas una cartera bursátil con beneficios. Cobra $50.',
    action: { type: 'money', amount: 50 },
  },
  {
    id: 'cc_5',
    deck: 'chest',
    title: 'Indulto Municipal',
    description: 'Quedas libre de la cárcel. Guarda esta carta para usarla o negociarla.',
    action: { type: 'jail_card' },
  },
  {
    id: 'cc_6',
    deck: 'chest',
    title: 'Detención Preventiva',
    description: 'Ve directamente a la cárcel. No pases por la Salida ni cobres $200.',
    action: { type: 'go_to_jail' },
  },
  {
    id: 'cc_7',
    deck: 'chest',
    title: 'Fondo Navideño',
    description: 'Vence tu fondo de inversión anual. Cobra $100.',
    action: { type: 'money', amount: 100 },
  },
  {
    id: 'cc_8',
    deck: 'chest',
    title: 'Devolución Fiscal',
    description: 'Hacienda te reembolsa $20 de tus declaraciones.',
    action: { type: 'money', amount: 20 },
  },
  {
    id: 'cc_9',
    deck: 'chest',
    title: 'Celebración de Aniversario',
    description: '¡Es tu aniversario empresarial! Recibe $10 de cada jugador.',
    action: { type: 'collect_each', amount: 10 },
  },
  {
    id: 'cc_10',
    deck: 'chest',
    title: 'Vencimiento de Póliza',
    description: 'Tu seguro patrimonial rinde intereses. Cobra $100.',
    action: { type: 'money', amount: 100 },
  },
  {
    id: 'cc_11',
    deck: 'chest',
    title: 'Tasa Hospitalaria',
    description: 'Contribución benéfica al hospital central. Paga $100.',
    action: { type: 'money', amount: -100 },
  },
  {
    id: 'cc_12',
    deck: 'chest',
    title: 'Matrícula de Academia',
    description: 'Paga $50 por tasas de formación ejecutiva.',
    action: { type: 'money', amount: -50 },
  },
  {
    id: 'cc_13',
    deck: 'chest',
    title: 'Honorarios de Consultoría',
    description: 'Recibes $25 por asesoría urbanística.',
    action: { type: 'money', amount: 25 },
  },
  {
    id: 'cc_14',
    deck: 'chest',
    title: 'Contribución de Alumbrado',
    description: 'Paga $40 por cada casa y $115 por cada hotel en tus propiedades.',
    action: { type: 'repairs', perHouse: 40, perHotel: 115 },
  },
  {
    id: 'cc_15',
    deck: 'chest',
    title: 'Premio de Arquitectura',
    description: 'Segundo puesto en el certamen de diseño urbano. Cobra $10.',
    action: { type: 'money', amount: 10 },
  },
  {
    id: 'cc_16',
    deck: 'chest',
    title: 'Herencia Familiar',
    description: 'Recibes una herencia inesperada de $100.',
    action: { type: 'money', amount: 100 },
  },
];

export function getGroupTileIds(group: ColorGroup): number[] {
  return BOARD_TILES.filter((t) => t.colorGroup === group).map((t) => t.id);
}

export function isOwnableTile(tile: TileConfig): boolean {
  return tile.type === 'property' || tile.type === 'railroad' || tile.type === 'utility';
}
