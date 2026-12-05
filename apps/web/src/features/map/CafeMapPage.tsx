import { ArrowLeft, Coffee, Globe2, Loader2, LocateFixed, MapPin, Navigation, Plus, X } from 'lucide-react'
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { RatingStars } from '@/components/RatingInput'
import { StoredPhoto } from '@/components/StoredPhoto'
import { directionsUrl, getCurrentPosition } from '@/lib/geo'
import { METHOD_LABELS } from '@/lib/labels'
import { formatDate, roundToHalf } from '@/lib/text'
import { cn } from '@/lib/utils'
import { useMapVisits } from './api'
import { countCities, groupByCafe, type CafePoint } from './cafePoints'
import GlowMap, { type GlowMapHandle } from './GlowMap'

/** "Mi mapa del café": every café you've been to, glowing on a night globe. ?cafe=<id> opens on one. */
export default function CafeMapPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { data, isPending, isError } = useMapVisits()
  const points = useMemo(() => groupByCafe(data?.visits ?? []), [data])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [me, setMe] = useState<{ latitude: number; longitude: number } | null>(null)
  const [locating, setLocating] = useState(false)
  const map = useRef<GlowMapHandle>(null)
  const selected = points.find((p) => p.cafeId === selectedId) ?? null

  async function locateMe() {
    setLocating(true)
    try {
      const here = await getCurrentPosition()
      setMe(here)
      map.current?.flyTo(here.latitude, here.longitude)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e))
    } finally {
      setLocating(false)
    }
  }

  function select(cafeId: string | null) {
    setSelectedId(cafeId)
    if (cafeId) map.current?.flyToCafe(cafeId)
  }

  const visitCount = data?.visits.length ?? 0
  const cities = countCities(points)

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#06070b] text-[#f5ece0]">
      {!isPending && !isError && (
        <GlowMap
          ref={map}
          points={points}
          selectedId={selectedId}
          onSelect={select}
          initialCafeId={params.get('cafe')}
          userLocation={me}
          padding={{ top: 150, bottom: selected ? 300 : 110, left: 40, right: 40 }}
        />
      )}

      {/* Top: back, title and the numbers. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-[#06070b] via-[#06070b]/70 to-transparent px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-10">
        <div className="pointer-events-auto flex items-center gap-3">
          <GlassButton label="Volver" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/visits'))}>
            <ArrowLeft className="size-5" />
          </GlassButton>
          <div className="flex min-w-0 flex-col">
            <h1 className="text-lg leading-tight font-semibold">Mi mapa del café</h1>
            <p className="text-xs text-[#f5ece0]/60">Donde has tomado café, en el mundo</p>
          </div>
        </div>
        {visitCount > 0 && (
          <div className="pointer-events-auto mt-3 flex gap-2">
            <Stat value={visitCount} label={visitCount === 1 ? 'visita' : 'visitas'} />
            <Stat value={points.length} label={points.length === 1 ? 'cafetería' : 'cafeterías'} />
            {cities > 0 && <Stat value={cities} label={cities === 1 ? 'ciudad' : 'ciudades'} />}
          </div>
        )}
      </div>

      {/* Right: frame everything, find me. */}
      {visitCount > 0 && (
        <div className="absolute right-4 top-[calc(env(safe-area-inset-top)+8.5rem)] flex flex-col gap-2">
          <GlassButton label="Ver todo el mapa" onClick={() => map.current?.showAll()}>
            <Globe2 className="size-5" />
          </GlassButton>
          <GlassButton label="Dónde estoy" onClick={locateMe}>
            {locating ? <Loader2 className="size-5 animate-spin" /> : <LocateFixed className="size-5" />}
          </GlassButton>
        </div>
      )}

      {/* Loading / error / empty. */}
      {isPending && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="size-40 animate-pulse rounded-full bg-[radial-gradient(circle,rgba(255,159,67,0.25),transparent_70%)]" />
        </div>
      )}
      {isError && <CenterCard>No se pudo cargar el mapa. Revisa tu conexión.</CenterCard>}
      {!isPending && !isError && visitCount === 0 && (
        <CenterCard>
          <MapPin className="mx-auto size-8 text-[#ff9f43]" />
          <p className="font-semibold">Tu mapa está por encenderse</p>
          <p className="text-sm text-[#f5ece0]/70">
            Al registrar una visita guardamos dónde estás, y cada cafetería aparece aquí como un punto de luz.
            {data && data.withoutLocation > 0 &&
              ` También puedes agregar la ubicación a tus ${data.withoutLocation} visitas anteriores desde Editar.`}
          </p>
          <Link
            to="/new/visit"
            className="mt-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#ff9f43] px-4 py-2 text-sm font-semibold text-[#2a1708]"
          >
            <Plus className="size-4" /> Registrar una visita
          </Link>
        </CenterCard>
      )}

      {/* Bottom: the selected café, or a hint. */}
      <div className="absolute inset-x-0 bottom-0 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
        {selected ? (
          <CafeCard key={selected.cafeId} cafe={selected} onClose={() => setSelectedId(null)} />
        ) : (
          visitCount > 0 && (
            <div className="mx-auto flex w-fit flex-col items-center gap-1 text-center">
              <p className="rounded-full border border-white/10 bg-black/40 px-4 py-2 text-xs text-[#f5ece0]/80 backdrop-blur-md">
                Toca un punto de luz para ver la cafetería
              </p>
              {data && data.withoutLocation > 0 && (
                <p className="text-[11px] text-[#f5ece0]/50">
                  {data.withoutLocation === 1 ? '1 visita sin ubicación' : `${data.withoutLocation} visitas sin ubicación`} · agrégala desde Editar
                </p>
              )}
            </div>
          )
        )}
      </div>
    </div>
  )
}

function CafeCard({ cafe, onClose }: { cafe: CafePoint; onClose: () => void }) {
  return (
    <div className="mx-auto flex max-w-md animate-in flex-col gap-3 rounded-3xl border border-white/10 bg-[#0d0e14]/80 p-4 shadow-[0_0_40px_rgba(255,159,67,0.15)] backdrop-blur-xl duration-300 fade-in-0 slide-in-from-bottom-6">
      <div className="flex items-start gap-3">
        <div className="relative shrink-0">
          <StoredPhoto path={cafe.visits[0].photoPath} variant="thumb" alt="" className="size-16 rounded-2xl" />
          <span className="absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full bg-[#ff9f43] text-[#2a1708] shadow-[0_0_12px_#ff9f43]">
            <Coffee className="size-3.5" />
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="truncate text-lg leading-tight font-semibold">{cafe.name}</h2>
          {cafe.city && <p className="truncate text-sm text-[#f5ece0]/60">{cafe.city}</p>}
          <div className="mt-1 flex items-center gap-2 text-xs text-[#f5ece0]/70">
            <span>{cafe.visits.length === 1 ? '1 visita' : `${cafe.visits.length} visitas`}</span>
            {cafe.avgRating !== null && <RatingStars value={roundToHalf(cafe.avgRating)} />}
          </div>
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
        {cafe.visits.map((v) => (
          <li key={v.id} className="snap-start">
            <Link
              to={`/visits/${v.id}`}
              className="flex w-28 flex-col gap-1 rounded-2xl border border-white/10 bg-white/5 p-1.5 active:bg-white/10"
            >
              <StoredPhoto path={v.photoPath} variant="thumb" alt="" className="aspect-square w-full rounded-xl" />
              <span className="truncate px-0.5 text-xs font-medium">{v.drink ? METHOD_LABELS[v.drink as keyof typeof METHOD_LABELS] : 'Visita'}</span>
              <span className="px-0.5 text-[11px] text-[#f5ece0]/55">{formatDate(v.visitedAt)}</span>
              {v.rating !== null && <RatingStars value={v.rating} className="origin-left scale-75" />}
            </Link>
          </li>
        ))}
      </ul>

      <a
        href={directionsUrl(cafe.latitude, cafe.longitude, cafe.name)}
        target="_blank"
        rel="noreferrer"
        className="flex h-11 items-center justify-center gap-2 rounded-full bg-[#ff9f43] text-sm font-semibold text-[#2a1708] shadow-[0_0_24px_rgba(255,159,67,0.45)] active:scale-[0.98]"
      >
        <Navigation className="size-4" /> Cómo llegar
      </a>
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
      <span className={cn('text-base font-semibold tabular-nums text-[#ffd28a] [text-shadow:0_0_12px_rgba(255,159,67,0.8)]')}>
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
