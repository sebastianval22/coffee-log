import { ArrowLeft, ExternalLink, Pencil } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDeleteButton } from '@/components/ConfirmDeleteButton'
import { RatingStars } from '@/components/RatingInput'
import { StoredPhoto } from '@/components/StoredPhoto'
import { Button } from '@/components/ui/button'
import { useRoasterBags, type BagSummary } from '@/features/bags/api'
import { countryNames, useCountryIndex } from '@/features/countries/api'
import { errorMessage } from '@/lib/errors'
import { formatDate, roundToHalf } from '@/lib/text'
import { useDeleteRoaster, useRoaster, type RoasterSummary } from './api'

export function BrandDetailPage() {
  const { id = '' } = useParams()
  const { data: brand, isPending, isError } = useRoaster(id)

  if (isPending) return <div className="mx-auto h-96 max-w-2xl animate-pulse rounded-2xl bg-muted" />
  if (isError || !brand) {
    return (
      <p className="text-muted-foreground">
        No encontramos esta marca.{' '}
        <Link to="/bags/brands" className="underline">
          Ver todas
        </Link>
      </p>
    )
  }
  return <BrandDetail brand={brand} />
}

function BrandDetail({ brand }: { brand: RoasterSummary }) {
  const { data: bags, isPending } = useRoasterBags(brand.id!)
  const place = brand.country

  // One entry per coffee: its bags, latest first.
  const coffees = useMemo(() => {
    const groups = new Map<string, BagSummary[]>()
    for (const bag of bags ?? []) {
      const group = groups.get(bag.coffee_id!) ?? []
      group.push(bag)
      groups.set(bag.coffee_id!, group)
    }
    return [...groups.values()]
  }, [bags])

  return (
    <article className="mx-auto flex max-w-2xl flex-col gap-6">
      <Link to="/bags/brands" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Marcas
      </Link>

      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold">{brand.name}</h1>
        {place && <p className="text-lg text-muted-foreground">{place}</p>}
        {brand.website && (
          <a
            href={websiteUrl(brand.website)}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 self-start text-sm underline underline-offset-4"
          >
            {brand.website} <ExternalLink className="size-3.5" />
          </a>
        )}
      </header>

      <dl className="grid grid-cols-3 gap-2 text-center">
        <Stat label={brand.coffee_count === 1 ? 'café' : 'cafés'} value={brand.coffee_count ?? 0} />
        <Stat label={brand.bag_count === 1 ? 'bolsa' : 'bolsas'} value={brand.bag_count ?? 0} />
        <Stat
          label="promedio"
          value={brand.avg_rating === null ? '—' : <RatingStars value={roundToHalf(brand.avg_rating)} />}
        />
      </dl>

      <section className="flex flex-col gap-2">
        <h2 className="font-semibold">Sus cafés</h2>
        {isPending ? (
          <div className="h-24 animate-pulse rounded-2xl bg-muted" />
        ) : coffees.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no tienes bolsas de esta marca.</p>
        ) : (
          <ul className="flex flex-col divide-y rounded-2xl border bg-card">
            {coffees.map((group) => (
              <li key={group[0].coffee_id}>
                <CoffeeRow bags={group} />
              </li>
            ))}
          </ul>
        )}
        {brand.visit_count! > 0 && (
          <p className="text-sm text-muted-foreground">
            También la tomaste en {brand.visit_count === 1 ? '1 visita' : `${brand.visit_count} visitas`} a cafeterías.
          </p>
        )}
      </section>

      <div className="flex gap-2">
        <Button asChild variant="outline" className="flex-1">
          <Link to={`/bags/brands/${brand.id}/edit`}>
            <Pencil /> Editar
          </Link>
        </Button>
        <DeleteBrandButton brand={brand} />
      </div>
    </article>
  )
}

/** "cafecaribe.cl" → https://cafecaribe.cl; "@marca" → its Instagram. */
function websiteUrl(value: string) {
  const v = value.trim()
  if (v.startsWith('@')) return `https://instagram.com/${v.slice(1)}`
  return /^https?:\/\//.test(v) ? v : `https://${v}`
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col-reverse items-center gap-1 rounded-xl border bg-card p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="flex h-6 items-center text-xl font-semibold tabular-nums">{value}</dd>
    </div>
  )
}

function CoffeeRow({ bags }: { bags: BagSummary[] }) {
  const latest = bags[0]
  const rated = bags.filter((b) => b.rating !== null)
  const rating = rated.length ? rated.reduce((sum, b) => sum + b.rating!, 0) / rated.length : null
  const countries = useCountryIndex()
  const origin = [latest.origin_region, countryNames(latest.origin_countries, countries)].filter(Boolean).join(', ')

  return (
    <Link to={`/bags/${latest.id}`} className="flex items-center gap-3 p-3 active:bg-secondary">
      <StoredPhoto path={latest.photo_path} variant="thumb" alt="" className="size-14 shrink-0 rounded-lg" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">{latest.name}</span>
        {origin && <span className="truncate text-sm text-muted-foreground">{origin}</span>}
        <span className="text-xs text-muted-foreground">
          {bags.length === 1 ? '1 bolsa' : `${bags.length} bolsas`} · última el {formatDate(latest.opened_at!)}
          {!latest.finished_at && ' · abierta'}
        </span>
      </span>
      {rating !== null && <RatingStars value={roundToHalf(rating)} />}
    </Link>
  )
}

function DeleteBrandButton({ brand }: { brand: RoasterSummary }) {
  const navigate = useNavigate()
  const deleteRoaster = useDeleteRoaster()
  const used = (brand.bag_count ?? 0) + (brand.visit_count ?? 0)

  async function confirm() {
    try {
      await deleteRoaster.mutateAsync(brand.id!)
      toast.success('Marca borrada')
      navigate('/bags/brands', { replace: true })
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <ConfirmDeleteButton
      title={`¿Borrar la marca “${brand.name}”?`}
      description={
        used
          ? 'Tus bolsas y visitas de esta marca no se borran: quedan sin marca. No se puede deshacer.'
          : 'No tiene bolsas ni visitas. No se puede deshacer.'
      }
      onConfirm={confirm}
      disabled={deleteRoaster.isPending}
    />
  )
}
