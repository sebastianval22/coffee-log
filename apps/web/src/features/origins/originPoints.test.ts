import { describe, expect, it } from 'vitest'
import { countryAnchor, groupByCountry, intensity, unwrapAntimeridian, weightedLongitude, type OriginBag } from './originPoints'

const bag = (id: string, countries: string[]): OriginBag => ({
  id, name: id, roasterName: null, photoPath: 'p', openedAt: '2026-01-01', rating: null, countries,
})
const names: Record<string, string> = { BR: 'Brasil', CO: 'Colombia', ET: 'Etiopía' }

describe('groupByCountry', () => {
  it('counts a blend for each of its countries, most bags first', () => {
    const groups = groupByCountry([bag('a', ['CO']), bag('b', ['BR', 'CO']), bag('c', ['ET'])], (c) => names[c])
    expect(groups.map((g) => [g.code, g.bags.map((b) => b.id)])).toEqual([
      ['CO', ['a', 'b']],
      ['BR', ['b']],
      ['ET', ['c']],
    ])
  })

  it('leaves out bags without a country', () => {
    expect(groupByCountry([bag('a', [])], (c) => c)).toEqual([])
  })
})

describe('countryAnchor', () => {
  it('uses the biggest piece of land', () => {
    const square = (x: number, y: number, size: number) => [[[x, y], [x + size, y], [x + size, y + size], [x, y + size], [x, y]]]
    const [x, y] = countryAnchor({ type: 'MultiPolygon', coordinates: [square(100, 0, 1), square(0, 0, 10)] })
    expect(x).toBeCloseTo(5)
    expect(y).toBeCloseTo(5)
  })
})

describe('unwrapAntimeridian', () => {
  it('moves the western half of a ring that crosses 180° past +180', () => {
    const fiji = unwrapAntimeridian({ type: 'Polygon', coordinates: [[[179, -16], [-179.5, -16], [-179.5, -17], [179, -17], [179, -16]]] })
    expect(fiji.coordinates[0].map(([x]) => x)).toEqual([179, 180.5, 180.5, 179, 179])
  })

  it('leaves ordinary rings alone', () => {
    const ring = [[-75, 4], [-74, 4], [-74, 5], [-75, 4]]
    expect(unwrapAntimeridian({ type: 'Polygon', coordinates: [ring] }).coordinates[0]).toEqual(ring)
  })
})

describe('weightedLongitude', () => {
  it('leans towards the countries with more bags', () => {
    expect(weightedLongitude([{ lng: -74, weight: 3 }, { lng: 38, weight: 1 }])).toBe(-46)
  })
})

describe('intensity', () => {
  it('goes from dim to full with the number of bags', () => {
    expect(intensity(1, 1)).toBe(1)
    expect(intensity(1, 5)).toBeCloseTo(0.35)
    expect(intensity(5, 5)).toBe(1)
  })
})
