import { normalizeName } from '@/lib/text'

/** The fields that identify a coffee (not your opinion of it, not the dates). */
export type CoffeeIdentity = {
  name: string | null
  roasterId: string | null
  /** ISO codes. */
  originCountries: string[] | null
  originRegion: string | null
  farm: string | null
  process: string | null
  varieties: string[] | null
}

export type PastBag = CoffeeIdentity & { id: string; coffeeId: string; openedAt: string }

// Words that say nothing about which coffee it is.
const FILLER = new Set(['cafe', 'coffee', 'de', 'del', 'la', 'el', 'los', 'las', 'y', 'the', 'of', 'blend', 'grano', 'molido'])

function words(value: string | null) {
  return new Set(
    normalizeName(value ?? '')
      .split(/[^\p{L}\p{N}]+/u)
      .filter((w) => w.length >= 2 && !FILLER.has(w)),
  )
}

/** 0–1: share of the shorter name's words that appear in the other ("Konga" ~ "Yirgacheffe Konga" = 1). */
export function nameSimilarity(a: string | null, b: string | null) {
  const wa = words(a)
  const wb = words(b)
  if (wa.size === 0 || wb.size === 0) return 0
  let shared = 0
  for (const w of wa) if (wb.has(w)) shared++
  return shared / Math.min(wa.size, wb.size)
}

type Compare = 'match' | 'conflict' | 'unknown'

function compareText(a: string | null, b: string | null): Compare {
  const na = normalizeName(a ?? '')
  const nb = normalizeName(b ?? '')
  if (!na || !nb) return 'unknown'
  return na === nb ? 'match' : 'conflict'
}

function compareList(a: string[] | null, b: string[] | null): Compare {
  const na = (a ?? []).map(normalizeName).filter(Boolean)
  const nb = new Set((b ?? []).map(normalizeName).filter(Boolean))
  if (na.length === 0 || nb.size === 0) return 'unknown'
  return na.some((v) => nb.has(v)) ? 'match' : 'conflict'
}

/**
 * How likely the draft is the same coffee as a past bag, or null if it clearly isn't.
 *
 * Any detail filled on both sides that disagrees (another brand, country, region, farm,
 * process or varieties) rules it out, so two coffees of the same brand stay apart. Then it
 * needs either a similar name, or the same brand plus at least two matching origin details
 * (the name on the bag may have been written differently).
 */
export function sameCoffeeScore(draft: CoffeeIdentity, past: CoffeeIdentity): number | null {
  if (draft.roasterId && past.roasterId && draft.roasterId !== past.roasterId) return null

  const details = [
    compareList(draft.originCountries, past.originCountries),
    compareText(draft.originRegion, past.originRegion),
    compareText(draft.farm, past.farm),
    compareText(draft.process, past.process),
    compareList(draft.varieties, past.varieties),
  ]
  if (details.includes('conflict')) return null

  const matches = details.filter((d) => d === 'match').length
  const sameBrand = Boolean(draft.roasterId && draft.roasterId === past.roasterId)
  const name = nameSimilarity(draft.name, past.name)

  const similarName = name >= 0.5
  const sameOrigin = sameBrand && matches >= 2
  if (!similarName && !sameOrigin) return null

  return name * 3 + (sameBrand ? 1 : 0) + matches
}

/**
 * Past coffees that look like the draft, best first: one entry per coffee (its latest bag).
 * `exclude` leaves out a coffee, e.g. the one the bag being edited already belongs to.
 */
export function findSameCoffee(draft: CoffeeIdentity, bags: PastBag[], { exclude, limit = 2 }: { exclude?: string; limit?: number } = {}) {
  const best = new Map<string, { bag: PastBag; score: number }>()
  for (const bag of bags) {
    if (bag.coffeeId === exclude) continue
    const score = sameCoffeeScore(draft, bag)
    if (score === null) continue
    const current = best.get(bag.coffeeId)
    if (!current || score > current.score || (score === current.score && bag.openedAt > current.bag.openedAt)) {
      best.set(bag.coffeeId, { bag, score })
    }
  }
  return [...best.values()]
    .sort((a, b) => b.score - a.score || b.bag.openedAt.localeCompare(a.bag.openedAt))
    .slice(0, limit)
    .map((m) => m.bag)
}
