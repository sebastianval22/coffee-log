import type { Feature, FeatureCollection, MultiPolygon, Polygon, Position } from 'geojson'

/** What the origins map needs from a bag. */
export type OriginBag = {
  id: string
  name: string
  roasterName: string | null
  photoPath: string
  openedAt: string
  rating: number | null
  /** ISO codes; more than one = a blend. */
  countries: string[]
}

export type OriginCountry = {
  code: string
  name: string
  bags: OriginBag[]
}

/** Bags per origin country (a blend counts for each of its countries), most bags first. */
export function groupByCountry(bags: OriginBag[], nameOf: (code: string) => string): OriginCountry[] {
  const byCode = new Map<string, OriginBag[]>()
  for (const bag of bags) {
    for (const code of new Set(bag.countries)) {
      const list = byCode.get(code) ?? []
      list.push(bag)
      byCode.set(code, list)
    }
  }
  return [...byCode]
    .map(([code, list]) => ({ code, name: nameOf(code), bags: list }))
    .sort((a, b) => b.bags.length - a.bags.length || a.name.localeCompare(b.name, 'es'))
}

/** Signed area and centroid of a ring (shoelace formula, in degrees — fine for placing a label). */
function ringCentroid(ring: Position[]): { area: number; x: number; y: number } {
  let area = 0
  let x = 0
  let y = 0
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const cross = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1]
    area += cross
    x += (ring[j][0] + ring[i][0]) * cross
    y += (ring[j][1] + ring[i][1]) * cross
  }
  area /= 2
  return area === 0 ? { area: 0, x: ring[0][0], y: ring[0][1] } : { area, x: x / (6 * area), y: y / (6 * area) }
}

/**
 * Where to put a country's glowing point: the centre of its biggest piece of land
 * (mainland France, not French Guiana; the contiguous US, not Alaska).
 */
export function countryAnchor(geometry: Polygon | MultiPolygon): [number, number] {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  let best = { area: -1, x: 0, y: 0 }
  for (const polygon of polygons) {
    const c = ringCentroid(polygon[0])
    if (Math.abs(c.area) > best.area) best = { ...c, area: Math.abs(c.area) }
  }
  return [best.x, best.y]
}

/** The share of bags from a country (0..1 of the top country), for colour and size. */
export function intensity(count: number, max: number) {
  return max <= 1 ? 1 : 0.35 + (0.65 * (count - 1)) / (max - 1)
}

/**
 * Rings that cross the 180° meridian (Russia's far east, Fiji) jump from +180 to -180 and,
 * on a flat map, smear a band across the whole world. Move their western half past +180 instead.
 */
export function unwrapAntimeridian<G extends Polygon | MultiPolygon>(geometry: G): G {
  const fix = (ring: Position[]) =>
    ring.some(([x]) => x > 150) && ring.some(([x]) => x < -150) ? ring.map(([x, y]) => [x < 0 ? x + 360 : x, y]) : ring
  if (geometry.type === 'Polygon') return { ...geometry, coordinates: geometry.coordinates.map(fix) }
  return { ...geometry, coordinates: (geometry as MultiPolygon).coordinates.map((p) => p.map(fix)) }
}

/** The bag-weighted centre of the origins' longitudes: where most of your coffee comes from. */
export function weightedLongitude(points: { lng: number; weight: number }[]) {
  const total = points.reduce((sum, p) => sum + p.weight, 0)
  return total === 0 ? 0 : points.reduce((sum, p) => sum + p.lng * p.weight, 0) / total
}

export type CountryShape = Feature<Polygon | MultiPolygon, { numeric: string }>

/** Points for the origin countries we have a shape for. */
export function originPoints(
  origins: OriginCountry[],
  shapes: Map<string, CountryShape>,
  numericOf: (code: string) => string | undefined,
): FeatureCollection {
  const max = Math.max(1, ...origins.map((o) => o.bags.length))
  return {
    type: 'FeatureCollection',
    features: origins.flatMap((o) => {
      const shape = shapes.get(numericOf(o.code) ?? '')
      if (!shape) return []
      return [{
        type: 'Feature' as const,
        properties: { code: o.code, name: o.name, count: o.bags.length, intensity: intensity(o.bags.length, max) },
        geometry: { type: 'Point' as const, coordinates: countryAnchor(shape.geometry) },
      }]
    }),
  }
}
