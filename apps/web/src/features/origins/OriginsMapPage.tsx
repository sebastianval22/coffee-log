import { ArrowLeft, Earth, MapPin, Plus, Smartphone, X } from 'lucide-react'
import { useCallback, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { RatingStars } from '@/components/RatingInput'
import { StoredPhoto } from '@/components/StoredPhoto'
import { useAllBags } from '@/features/bags/api'
import { flag, useCountries, useCountryIndex } from '@/features/countries/api'
import { formatDate } from '@/lib/text'
import { cn } from '@/lib/utils'
import { groupByCountry, type OriginBag, type OriginCountry } from './originPoints'
import OriginsMap, { type OriginsMapHandle } from './OriginsMap'

/** "De dónde viene mi café": the countries of every bag, glowing on a flat night map. ?country=BR opens on one. */
export default function OriginsMapPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const bagsQuery = useAllBags()
  const countriesQuery = useCountries()
  const index = useCountryIndex()
  const map = useRef<OriginsMapHandle>(null)
  const [fitsAll, setFitsAll] = useState(true)
  const sideCard = useMediaQuery(SIDE_CARD)

  const bags = useMemo<OriginBag[]>(
    () =>
      (bagsQuery.data ?? []).map((b) => ({
        id: b.id!,
        name: b.name ?? '',
        roasterName: b.roaster_name,
        photoPath: b.photo_path!,
        openedAt: b.opened_at!,
        rating: b.rating,
        countries: b.origin_countries ?? [],
      })),
    [bagsQuery.data],
  )
  const origins = useMemo(() => groupByCountry(bags, (c) => index.get(c)?.name ?? c), [bags, index])
  const numericOf = useCallback((code: string) => index.get(code)?.numeric, [index])

  const selectedCode = params.get('country')
  const selected = origins.find((o) => o.code === selectedCode) ?? null
  const select = (code: string | null) => {
    setParams(code ? { country: code } : {}, { replace: true })
    if (code) map.current?.focus(code)
  }

  const isPending = bagsQuery.isPending || countriesQuery.isPending
  const isError = bagsQuery.isError || countriesQuery.isError
  const withCountry = bags.filter((b) => b.countries.length > 0)
  const without = bags.length - withCountry.length
  const blends = withCountry.filter((b) => b.countries.length > 1).length

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#06070b] text-[#f5ece0]">
      {!isPending && !isError && (
        <OriginsMap
          ref={map}
          origins={origins}
          numericOf={numericOf}
          selected={selected?.code ?? null}
          onSelect={select}
          onFitChange={setFitsAll}
          padding={
            sideCard
              ? { top: 110, bottom: 70, left: 24, right: selected ? 400 : 24 }
              : { top: 120, bottom: selected ? 260 : 130, left: 24, right: 24 }
          }
        />
      )}

      {/* Top: back, title and the numbers. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-[#06070b] via-[#06070b]/70 to-transparent px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-8 landscape:pr-[max(1rem,env(safe-area-inset-right))] landscape:pl-[max(1rem,env(safe-area-inset-left))]">
        <div className="pointer-events-auto flex items-center gap-3">
          <GlassButton label="Volver" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/bags'))}>
            <ArrowLeft className="size-5" />
          </GlassButton>
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="text-lg leading-tight font-semibold">De dónde viene mi café</h1>
            <p className="text-xs text-[#f5ece0]/60">Los países de origen de tus bolsas</p>
          </div>
          {origins.length > 0 && (
            <GlassButton label="Ver todos los orígenes" onClick={() => map.current?.showAll()}>
              <Earth className="size-5" />
            </GlassButton>
          )}
        </div>
        {origins.length > 0 && (
          <div className="pointer-events-auto mt-3 flex flex-wrap gap-2">
            <Stat value={origins.length} label={origins.length === 1 ? 'país' : 'países'} />
            <Stat value={withCountry.length} label={withCountry.length === 1 ? 'bolsa' : 'bolsas'} />
            {blends > 0 && <Stat value={blends} label={blends === 1 ? 'mezcla' : 'mezclas'} />}
          </div>
        )}
        {!fitsAll && !selected && (
          <p className="mt-2 flex w-fit items-center gap-1.5 rounded-full bg-black/40 px-3 py-1 text-[11px] text-[#f5ece0]/70 backdrop-blur-md landscape:hidden">
            <Smartphone className="size-3.5 rotate-90" /> Gira el teléfono para ver todo el mapa
          </p>
        )}
      </div>

      {isPending && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="size-40 animate-pulse rounded-full bg-[radial-gradient(circle,rgba(255,159,67,0.25),transparent_70%)]" />
        </div>
      )}
      {isError && <CenterCard>No se pudo cargar el mapa. Revisa tu conexión.</CenterCard>}
      {!isPending && !isError && origins.length === 0 && (
        <CenterCard>
          <MapPin className="mx-auto size-8 text-[#ff9f43]" />
          <p className="font-semibold">Tu mapa está por encenderse</p>
          <p className="text-sm text-[#f5ece0]/70">
            Elige el país de origen al registrar una bolsa y se iluminará aquí.
            {without > 0 && ` Tus ${without} bolsas no tienen país todavía: agrégalo desde Editar.`}
          </p>
          <Link
            to="/new/bag"
            className="mt-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#ff9f43] px-4 py-2 text-sm font-semibold text-[#2a1708]"
          >
            <Plus className="size-4" /> Registrar una bolsa
          </Link>
        </CenterCard>
      )}

      {/* Bottom (or right side, in landscape): the selected country, or the ranking. */}
      <div className="absolute inset-x-0 bottom-0 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] landscape:max-lg:inset-x-auto landscape:max-lg:right-0 landscape:max-lg:w-96 landscape:max-lg:pr-[max(0.75rem,env(safe-area-inset-right))]">
        {selected ? (
          <CountryCard key={selected.code} origin={selected} onClose={() => select(null)} />
        ) : (
          origins.length > 0 && (
            <div className="flex flex-col items-center gap-1.5">
              <ul className="-mx-3 flex max-w-full snap-x gap-2 overflow-x-auto px-3 pb-1">
                {origins.map((o) => (
                  <li key={o.code} className="snap-start">
                    <button
                      type="button"
                      onClick={() => select(o.code)}
                      className="flex items-center gap-2 rounded-full border border-white/10 bg-black/50 py-1.5 pr-3 pl-2 text-sm whitespace-nowrap backdrop-blur-md active:scale-95"
                    >
                      <span className="text-lg leading-none">{flag(o.code)}</span>
                      {o.name}
                      <span className="font-semibold tabular-nums text-[#ffd28a]">{o.bags.length}</span>
                    </button>
                  </li>
                ))}
              </ul>
              {without > 0 && (
                <p className="text-[11px] text-[#f5ece0]/50">
                  {without === 1 ? '1 bolsa sin país' : `${without} bolsas sin país`} · agrégalo desde Editar
                </p>
              )}
            </div>
          )
        )}
      </div>
    </div>
  )
}

// Phones held sideways: the country card sits on the right instead of the bottom (matches landscape:max-lg).
const SIDE_CARD = '(orientation: landscape) and (max-width: 1023px)'

function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (notify) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', notify)
      return () => list.removeEventListener('change', notify)
    },
    () => window.matchMedia(query).matches,
  )
}

function CountryCard({ origin, onClose }: { origin: OriginCountry; onClose: () => void }) {
  const roasters = new Set(origin.bags.map((b) => b.roasterName).filter(Boolean)).size
  return (
    <div className="mx-auto flex max-w-md animate-in flex-col gap-3 rounded-3xl border border-white/10 bg-[#0d0e14]/80 p-4 shadow-[0_0_40px_rgba(255,159,67,0.15)] backdrop-blur-xl duration-300 fade-in-0 slide-in-from-bottom-6">
      <div className="flex items-start gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/5 text-3xl shadow-[0_0_18px_rgba(255,159,67,0.35)]">
          {flag(origin.code)}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="truncate text-lg leading-tight font-semibold">{origin.name}</h2>
          <p className="text-xs text-[#f5ece0]/65">
            {origin.bags.length === 1 ? '1 bolsa' : `${origin.bags.length} bolsas`}
            {roasters > 0 && ` · ${roasters === 1 ? '1 marca' : `${roasters} marcas`}`}
          </p>
        </div>
        <button
          type="button"
          aria-label="Cerrar"
          onClick={onClose}
          className="-mt-1 -mr-1 flex size-8 items-center justify-center rounded-full text-[#f5ece0]/60 hover:bg-white/10"
        >
          <X className="size-4" />
        </button>
      </div>

      <ul className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1">
        {origin.bags.map((b) => (
          <li key={b.id} className="snap-start">
            <Link
              to={`/bags/${b.id}`}
              className="flex w-32 flex-col gap-1 rounded-2xl border border-white/10 bg-white/5 p-1.5 active:bg-white/10"
            >
              <div className="relative">
                <StoredPhoto path={b.photoPath} variant="thumb" alt="" className="aspect-square w-full rounded-xl" />
                {b.countries.length > 1 && (
                  <span className="absolute top-1 left-1 rounded-full bg-black/60 px-1.5 py-0.5 text-[10px] backdrop-blur">
                    Mezcla {b.countries.map(flag).join('')}
                  </span>
                )}
              </div>
              <span className="truncate px-0.5 text-xs font-medium">{b.name}</span>
              <span className={cn('truncate px-0.5 text-[11px] text-[#f5ece0]/55')}>
                {b.roasterName ?? formatDate(b.openedAt)}
              </span>
              {b.rating !== null && <RatingStars value={b.rating} className="origin-left scale-75" />}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

function GlassButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex size-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-black/40 text-[#f5ece0] backdrop-blur-md transition active:scale-95"
    >
      {children}
    </button>
  )
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <span className="flex items-baseline gap-1 rounded-full border border-white/10 bg-black/40 px-3 py-1.5 text-xs backdrop-blur-md">
      <span className="text-base font-semibold tabular-nums text-[#ffd28a] [text-shadow:0_0_12px_rgba(255,159,67,0.8)]">
        {value}
      </span>
      <span className="text-[#f5ece0]/70">{label}</span>
    </span>
  )
}

function CenterCard({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-x-6 top-1/2 mx-auto flex max-w-sm -translate-y-1/2 flex-col gap-2 rounded-3xl border border-white/10 bg-[#0d0e14]/80 p-6 text-center backdrop-blur-xl">
      {children}
    </div>
  )
}
