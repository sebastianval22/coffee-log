import { Loader2, LocateFixed, MapPin, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { getCurrentPosition, type GeoPoint } from '@/lib/geo'

// The map library is big: only load it when a map is on screen.
const LocationPicker = lazy(() => import('./LocationPicker'))

// Where "mark it on the map" starts when there's no reading: Santiago.
const FALLBACK = { latitude: -33.4372, longitude: -70.6506 }

type Props = {
  value: GeoPoint | null
  onChange: (value: GeoPoint | null) => void
  /** Ask for the location as soon as the form opens (new visits: you're at the café now). */
  autoLocate?: boolean
}

/** "Ubicación": save where you are, check it on a small map, drag the pin to fix it. */
export function LocationField({ value, onChange, autoLocate = false }: Props) {
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const asked = useRef(false)

  async function locate() {
    setLocating(true)
    setError(null)
    try {
      onChange(await getCurrentPosition())
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLocating(false)
    }
  }

  useEffect(() => {
    if (autoLocate && !value && !asked.current) {
      asked.current = true
      void locate()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoLocate])

  if (value) {
    return (
      <div className="flex flex-col gap-2">
        <div className="relative h-44 overflow-hidden rounded-xl border bg-muted">
          <Suspense fallback={<div className="size-full animate-pulse bg-muted" />}>
            <LocationPicker
              latitude={value.latitude}
              longitude={value.longitude}
              onChange={(latitude, longitude) => onChange({ latitude, longitude, accuracy: null })}
            />
          </Suspense>
          {locating && (
            <div className="absolute inset-0 flex items-center justify-center bg-background/60">
              <Loader2 className="size-5 animate-spin" />
            </div>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          {value.accuracy !== null ? `Precisión ± ${value.accuracy} m. ` : ''}Si no está justo, arrastra el pin o toca el mapa.
        </p>
        <div className="flex gap-2">
          <Button type="button" variant="outline" size="sm" className="flex-1" onClick={locate} disabled={locating}>
            <LocateFixed /> Usar dónde estoy
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
            <X /> Quitar
          </Button>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <Button type="button" variant="outline" className="h-11" onClick={locate} disabled={locating}>
        {locating ? <Loader2 className="animate-spin" /> : <MapPin />}
        {locating ? 'Buscando dónde estás…' : 'Guardar dónde estoy'}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {!locating && (
        <button
          type="button"
          className="self-start text-sm text-muted-foreground underline underline-offset-4"
          onClick={() => onChange({ ...FALLBACK, accuracy: null })}
        >
          O márcalo en el mapa
        </button>
      )}
    </div>
  )
}
