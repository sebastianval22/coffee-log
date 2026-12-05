import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { RatingStars } from '@/components/RatingInput'
import { StoredPhoto } from '@/components/StoredPhoto'
import { Input } from '@/components/ui/input'
import { formatDate, normalizeName } from '@/lib/text'
import { countryNames, useCountryIndex } from '@/features/countries/api'
import { useAllBags } from './api'

/** "Otra bolsa de un café que ya tomé": find the coffee, then open a pre-filled bag of it. */
export function PickCoffeeAgainPage() {
  const { data: bags, isPending, isError } = useAllBags()
  const [q, setQ] = useState('')
  const countries = useCountryIndex()

  // One row per coffee: its latest bag (bags come latest first).
  const coffees = useMemo(() => {
    const seen = new Set<string>()
    const words = normalizeName(q).split(' ').filter(Boolean)
    return (bags ?? []).filter((bag) => {
      if (seen.has(bag.coffee_id!)) return false
      seen.add(bag.coffee_id!)
      const text = normalizeName([bag.name, bag.roaster_name, countryNames(bag.origin_countries, countries), bag.origin_region, bag.farm].join(' '))
      return words.every((w) => text.includes(w))
    })
  }, [bags, q, countries])

  return (
    <section className="mx-auto flex max-w-md flex-col gap-4">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">¿Qué café abriste otra vez?</h1>
        <p className="text-sm text-muted-foreground">Elígelo y la bolsa nueva se llena con los datos de la anterior.</p>
      </header>

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nombre, marca, origen…"
          className="pl-9"
          autoFocus
        />
      </div>

      {isPending ? (
        <div className="h-40 animate-pulse rounded-2xl bg-muted" />
      ) : isError ? (
        <p className="text-muted-foreground">No se pudieron cargar tus bolsas.</p>
      ) : coffees.length === 0 ? (
        <p className="text-muted-foreground">
          {q ? 'Ningún café coincide.' : 'Todavía no registras ninguna bolsa.'}{' '}
          <Link to="/new/bag" className="underline">
            Registrar una bolsa nueva
          </Link>
        </p>
      ) : (
        <ul className="flex flex-col divide-y rounded-2xl border bg-card">
          {coffees.map((bag) => (
            <li key={bag.coffee_id}>
              <Link to={`/new/bag?again=${bag.id}`} className="flex items-center gap-3 p-3 active:bg-secondary">
                <StoredPhoto path={bag.photo_path} variant="thumb" alt="" className="size-14 shrink-0 rounded-lg" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium">{bag.name}</span>
                  {bag.roaster_name && <span className="truncate text-sm text-muted-foreground">{bag.roaster_name}</span>}
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    {bag.coffee_bag_count! > 1 ? `${bag.coffee_bag_count} bolsas · ` : ''}última el {formatDate(bag.opened_at!)}
                    {bag.rating !== null && <RatingStars value={bag.rating} />}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
