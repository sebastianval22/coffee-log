import { describe, expect, it } from 'vitest'
import { findSameCoffee, nameSimilarity, sameCoffeeScore, type CoffeeIdentity, type PastBag } from './sameCoffee'

const blank: CoffeeIdentity = {
  name: null,
  roasterId: null,
  originCountry: null,
  originRegion: null,
  farm: null,
  process: null,
  varieties: null,
}

function bag(id: string, fields: Partial<PastBag>): PastBag {
  return { ...blank, id, coffeeId: id, openedAt: '2026-10-01T00:00:00Z', ...fields }
}

describe('nameSimilarity', () => {
  it('ignores case, accents and filler words', () => {
    expect(nameSimilarity('Café Etiopía Konga', 'etiopia konga')).toBe(1)
  })
  it('matches a shorter name inside a longer one', () => {
    expect(nameSimilarity('Konga', 'Yirgacheffe Konga')).toBe(1)
  })
  it('is 0 for unrelated names', () => {
    expect(nameSimilarity('Huila', 'Konga')).toBe(0)
  })
})

describe('sameCoffeeScore', () => {
  it('finds the same coffee by a similar name', () => {
    expect(sameCoffeeScore({ ...blank, name: 'Konga' }, { ...blank, name: 'Yirgacheffe Konga' })).not.toBeNull()
  })

  it('finds the same coffee written differently, by brand and origin', () => {
    const past = { ...blank, name: 'Etiopía lavado', roasterId: 'r1', originCountry: 'Etiopía', originRegion: 'Yirgacheffe' }
    const draft = { ...blank, name: 'Konga', roasterId: 'r1', originCountry: 'etiopia', originRegion: 'yirgacheffe' }
    expect(sameCoffeeScore(draft, past)).not.toBeNull()
  })

  it('keeps two coffees of the same brand apart', () => {
    const past = { ...blank, name: 'Colombia Huila', roasterId: 'r1', originCountry: 'Colombia' }
    const draft = { ...blank, name: 'Etiopía Guji', roasterId: 'r1', originCountry: 'Etiopía' }
    expect(sameCoffeeScore(draft, past)).toBeNull()
  })

  it('a brand alone is not enough', () => {
    expect(sameCoffeeScore({ ...blank, name: 'Guji', roasterId: 'r1' }, { ...blank, name: 'Huila', roasterId: 'r1' })).toBeNull()
  })

  it('a similar name from another brand is another coffee', () => {
    expect(sameCoffeeScore({ ...blank, name: 'Konga', roasterId: 'r1' }, { ...blank, name: 'Konga', roasterId: 'r2' })).toBeNull()
  })

  it('a similar name with a different process is another coffee', () => {
    const past = { ...blank, name: 'Konga', process: 'washed' }
    expect(sameCoffeeScore({ ...blank, name: 'Konga', process: 'natural' }, past)).toBeNull()
  })

  it('details missing on one side do not rule it out', () => {
    expect(sameCoffeeScore({ ...blank, name: 'Konga' }, { ...blank, name: 'Konga', process: 'washed', roasterId: 'r1' })).not.toBeNull()
  })
})

describe('findSameCoffee', () => {
  const bags = [
    bag('a', { name: 'Konga', roasterId: 'r1', openedAt: '2026-01-01T00:00:00Z' }),
    bag('a2', { name: 'Konga', roasterId: 'r1', coffeeId: 'a', openedAt: '2026-06-01T00:00:00Z' }),
    bag('b', { name: 'Konga natural', roasterId: 'r1', process: 'natural', openedAt: '2025-01-01T00:00:00Z' }),
    bag('c', { name: 'Huila', roasterId: 'r1' }),
  ]

  it('returns one bag per coffee, the latest one', () => {
    const found = findSameCoffee({ ...blank, name: 'Konga', roasterId: 'r1' }, bags)
    expect(found.map((b) => b.id)).toEqual(['a2', 'b'])
  })

  it('skips the excluded coffee', () => {
    const found = findSameCoffee({ ...blank, name: 'Konga', roasterId: 'r1' }, bags, { exclude: 'a' })
    expect(found.map((b) => b.id)).toEqual(['b'])
  })

  it('finds nothing for an empty draft', () => {
    expect(findSameCoffee(blank, bags)).toEqual([])
  })
})
