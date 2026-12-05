import { describe, expect, it } from 'vitest'
import { bounds, countCities, groupByCafe, toGeoJson, type MapVisit } from './cafePoints'

function visit(id: string, fields: Partial<MapVisit>): MapVisit {
  return {
    id,
    cafeId: 'c1',
    cafeName: 'La Ciudad',
    cafeCity: 'Santiago',
    drink: 'v60',
    photoPath: 'p',
    visitedAt: '2026-10-01T10:00:00Z',
    rating: null,
    latitude: -33.4,
    longitude: -70.6,
    ...fields,
  }
}

describe('groupByCafe', () => {
  const points = groupByCafe([
    visit('a', { rating: 4, latitude: -33.41 }),
    visit('b', { rating: 5, visitedAt: '2026-11-01T10:00:00Z', latitude: -33.42 }),
    visit('c', { cafeId: 'c2', cafeName: 'Café Lima', cafeCity: 'Lima', latitude: -12, longitude: -77 }),
  ])

  it('makes one point per café', () => {
    expect(points.map((p) => p.cafeId).sort()).toEqual(['c1', 'c2'])
  })

  it('uses the latest visit for the position and lists visits latest first', () => {
    const santiago = points.find((p) => p.cafeId === 'c1')!
    expect(santiago.latitude).toBe(-33.42)
    expect(santiago.visits.map((v) => v.id)).toEqual(['b', 'a'])
  })

  it('averages only rated visits', () => {
    expect(points.find((p) => p.cafeId === 'c1')!.avgRating).toBe(4.5)
    expect(points.find((p) => p.cafeId === 'c2')!.avgRating).toBeNull()
  })

  it('builds GeoJSON in [lng, lat] order with the visit count', () => {
    const feature = toGeoJson(points).features.find((f: { id?: string | number }) => f.id === 'c2')!
    expect(feature.geometry.coordinates).toEqual([-77, -12])
    expect(feature.properties!.visits).toBe(1)
  })

  it('computes the bounds', () => {
    expect(bounds(points)).toEqual([
      [-77, -33.42],
      [-70.6, -12],
    ])
    expect(bounds([])).toBeNull()
  })
})

describe('countCities', () => {
  it('ignores case, accents and missing cities', () => {
    const points = groupByCafe([
      visit('a', { cafeId: '1', cafeCity: 'Bogotá' }),
      visit('b', { cafeId: '2', cafeCity: 'bogota' }),
      visit('c', { cafeId: '3', cafeCity: null }),
      visit('d', { cafeId: '4', cafeCity: 'Lima' }),
    ])
    expect(countCities(points)).toBe(2)
  })
})
