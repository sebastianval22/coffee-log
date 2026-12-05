import type { FeatureCollection, Point } from 'geojson'

/** A visit as the map needs it. */
export type MapVisit = {
  id: string
  cafeId: string
  cafeName: string
  cafeCity: string | null
  drink: string | null
  photoPath: string
  visitedAt: string
  rating: number | null
  latitude: number
  longitude: number
}

/** One glowing point per café: where you last had a coffee there, and every visit. */
export type CafePoint = {
  cafeId: string
  name: string
  city: string | null
  latitude: number
  longitude: number
  /** Latest first. */
  visits: MapVisit[]
  avgRating: number | null
}

export function groupByCafe(visits: MapVisit[]): CafePoint[] {
  const byCafe = new Map<string, MapVisit[]>()
  for (const v of visits) byCafe.set(v.cafeId, [...(byCafe.get(v.cafeId) ?? []), v])

  return [...byCafe.values()].map((list) => {
    const sorted = [...list].sort((a, b) => b.visitedAt.localeCompare(a.visitedAt))
    const latest = sorted[0]
    const rated = sorted.filter((v) => v.rating !== null)
    return {
      cafeId: latest.cafeId,
      name: latest.cafeName,
      city: latest.cafeCity,
      latitude: latest.latitude,
      longitude: latest.longitude,
      visits: sorted,
      avgRating: rated.length ? rated.reduce((sum, v) => sum + v.rating!, 0) / rated.length : null,
    }
  })
}

/** The cities you've had coffee in (by the café's city, ignoring case and accents). */
export function countCities(points: CafePoint[]) {
  const key = (c: string) => c.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase()
  return new Set(points.map((p) => p.city).filter((c): c is string => Boolean(c?.trim())).map(key)).size
}

/** GeoJSON for the map source. */
export function toGeoJson(points: CafePoint[]): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: points.map((p) => ({
      type: 'Feature',
      id: p.cafeId,
      geometry: { type: 'Point', coordinates: [p.longitude, p.latitude] },
      properties: { cafeId: p.cafeId, name: p.name, visits: p.visits.length },
    })),
  }
}

/** [[west, south], [east, north]] around every point, or null without points. */
export function bounds(points: CafePoint[]): [[number, number], [number, number]] | null {
  if (points.length === 0) return null
  const lngs = points.map((p) => p.longitude)
  const lats = points.map((p) => p.latitude)
  return [
    [Math.min(...lngs), Math.min(...lats)],
    [Math.max(...lngs), Math.max(...lats)],
  ]
}
