import type { Enums } from './database.types'

// Spanish UI labels for the database enums, in display order.

export const PROCESS_LABELS: Record<Enums<'process_t'>, string> = {
  washed: 'Lavado',
  natural: 'Natural',
  honey: 'Honey',
  anaerobic: 'Anaeróbico',
  wet_hulled: 'Wet hulled',
  other: 'Otro',
}

export const ROAST_LABELS: Record<Enums<'roast_t'>, string> = {
  light: 'Clara',
  medium_light: 'Media-clara',
  medium: 'Media',
  medium_dark: 'Media-oscura',
  dark: 'Oscura',
}

type Method = Enums<'method_t'>

/** Every drink or method, for showing a saved value anywhere in the app. */
export const METHOD_LABELS: Record<Method, string> = {
  espresso: 'Espresso',
  ristretto: 'Ristretto',
  americano: 'Americano',
  cortado: 'Cortado',
  macchiato: 'Macchiato',
  cappuccino: 'Cappuccino',
  latte: 'Latte',
  flat_white: 'Flat white',
  mocha: 'Mocha',
  pour_over: 'Filtrado',
  v60: 'V60',
  chemex: 'Chemex',
  kalita: 'Kalita',
  clever: 'Clever',
  aeropress: 'AeroPress',
  french_press: 'Prensa francesa',
  moka: 'Moka italiana',
  siphon: 'Sifón',
  filter_machine: 'Cafetera de filtro',
  cold_brew: 'Cold brew',
  other: 'Otro',
}

/** What you'd order at a café: the options for "Qué tomaste" on a visit. */
export const CAFE_DRINK_LABELS: Partial<Record<Method, string>> = {
  espresso: 'Espresso',
  ristretto: 'Ristretto',
  americano: 'Americano',
  cortado: 'Cortado',
  macchiato: 'Macchiato',
  cappuccino: 'Cappuccino',
  latte: 'Latte',
  flat_white: 'Flat white',
  mocha: 'Mocha',
  pour_over: 'Filtrado (V60, Chemex…)',
  cold_brew: 'Cold brew',
  other: 'Otro',
}

/** How you brew a bag at home: the options for "Método" on a cup. */
export const BREW_METHOD_LABELS: Partial<Record<Method, string>> = {
  espresso: 'Máquina espresso',
  v60: 'V60',
  chemex: 'Chemex',
  kalita: 'Kalita',
  clever: 'Clever',
  aeropress: 'AeroPress',
  french_press: 'Prensa francesa',
  moka: 'Moka italiana',
  siphon: 'Sifón',
  filter_machine: 'Cafetera de filtro',
  cold_brew: 'Cold brew',
  other: 'Otro',
}

/** The options plus the value already saved, so editing an older entry never loses it. */
export function withCurrent(options: Partial<Record<Method, string>>, current: string | null | undefined) {
  if (!current || current in options) return options as Record<string, string>
  return { ...options, [current]: METHOD_LABELS[current as Method] ?? current } as Record<string, string>
}

/** Suggestions for origin fields, so the same country is always spelled the same way. */
export const ORIGIN_COUNTRIES = [
  'Bolivia', 'Brasil', 'Burundi', 'China', 'Colombia', 'Costa Rica', 'Ecuador', 'El Salvador',
  'Etiopía', 'Guatemala', 'Honduras', 'India', 'Indonesia', 'Jamaica', 'Kenia', 'México',
  'Nicaragua', 'Panamá', 'Papúa Nueva Guinea', 'Perú', 'Ruanda', 'Tanzania', 'Uganda',
  'Vietnam', 'Yemen',
]
