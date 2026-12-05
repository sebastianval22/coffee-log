import { ChevronRight, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { RatingStars } from '@/components/RatingInput'
import { Input } from '@/components/ui/input'
import { CafesTabs } from '@/features/bags/CafesTabs'
import { normalizeName, roundToHalf } from '@/lib/text'
import { useRoasterSummaries, type RoasterSummary } from './api'

/** "Marcas": every brand you've had, with how much of it and how you liked it. */
export function BrandsPage() {
  const { data: brands, isPending, isError } = useRoasterSummaries()
  const [q, setQ] = useState('')

  const shown = useMemo(() => {
    const words = normalizeName(q).split(' ').filter(Boolean)
    return (brands ?? []).filter((b) => {
      const text = normalizeName([b.name, b.city, b.country].join(' '))
      return words.every((w) => text.includes(w))
    })
  }, [brands, q])

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Cafés</h1>
        <CafesTabs value="brands" />
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar marca…"
          className="pl-9"
        />
      </div>

      {isPending ? (
        <div className="h-40 animate-pulse rounded-2xl bg-muted" />
      ) : isError ? (
        <p className="text-muted-foreground">No se pudieron cargar tus marcas.</p>
      ) : shown.length === 0 ? (
        <p className="text-muted-foreground">
          {q
            ? 'Ninguna marca coincide.'
            : 'Todavía no tienes marcas. Se crean al elegir la marca de una bolsa o visita.'}
        </p>
      ) : (
        <ul className="flex flex-col divide-y rounded-2xl border bg-card">
          {shown.map((brand) => (
            <li key={brand.id}>
              <BrandRow brand={brand} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function BrandRow({ brand }: { brand: RoasterSummary }) {
  const place = [brand.city, brand.country].filter(Boolean).join(', ')
  const counts = [
    brand.coffee_count === 1 ? '1 café' : `${brand.coffee_count} cafés`,
    brand.bag_count === 1 ? '1 bolsa' : `${brand.bag_count} bolsas`,
    brand.visit_count ? (brand.visit_count === 1 ? '1 visita' : `${brand.visit_count} visitas`) : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <Link to={`/bags/brands/${brand.id}`} className="flex items-center gap-3 p-4 active:bg-secondary">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary font-semibold">
        {brand.name?.trim().charAt(0).toUpperCase()}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">{brand.name}</span>
        <span className="truncate text-sm text-muted-foreground">
          {counts}
          {place && ` · ${place}`}
        </span>
      </span>
      {brand.avg_rating !== null && <RatingStars value={roundToHalf(brand.avg_rating)} />}
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  )
}
