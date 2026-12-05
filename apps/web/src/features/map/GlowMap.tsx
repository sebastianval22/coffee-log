import type { Point } from 'geojson'
import { collapseAttribution, Map as MapLibreMap, Marker, type ExpressionSpecification, type GeoJSONSource, type MapMouseEvent } from './maplibre'
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import { bounds, toGeoJson, type CafePoint } from './cafePoints'
import { applyNightTheme, DARK_STYLE, GLOW } from './mapTheme'

export type GlowMapHandle = {
  /** Frame every café. */
  showAll: () => void
  flyToCafe: (cafeId: string) => void
  flyTo: (latitude: number, longitude: number) => void
}

type Props = {
  points: CafePoint[]
  selectedId: string | null
  onSelect: (cafeId: string | null) => void
  /** Café to open on (e.g. coming from a visit), instead of framing all. */
  initialCafeId?: string | null
  /** The "you are here" dot. */
  userLocation?: { latitude: number; longitude: number } | null
  /** Room taken by overlays, so framing keeps points visible. */
  padding: { top: number; bottom: number; left: number; right: number }
  ref?: Ref<GlowMapHandle>
}

const SOURCE = 'cafes'

/**
 * The night globe with a glowing point for each café: a heat glow from far away, then a
 * pulsing halo and a bright core up close. Tap a café to select it, a cluster to zoom in.
 */
export default function GlowMap({ points, selectedId, onSelect, initialCafeId, userLocation, padding, ref }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<MapLibreMap | null>(null)
  const ready = useRef(false)
  const latest = useRef({ points, onSelect, padding })
  latest.current = { points, onSelect, padding }
  const userMarker = useRef<Marker | null>(null)

  const frame = (animate: boolean) => {
    const m = map.current
    const { points, padding } = latest.current
    const box = bounds(points)
    if (!m || !box) return
    if (points.length === 1 || (box[0][0] === box[1][0] && box[0][1] === box[1][1])) {
      m.flyTo({ center: box[0], zoom: 14, padding, duration: animate ? 3200 : 0, essential: true })
    } else {
      m.fitBounds(box, { padding, maxZoom: 14, duration: animate ? 3200 : 0, essential: true })
    }
  }

  useImperativeHandle(ref, () => ({
    showAll: () => frame(true),
    flyToCafe: (cafeId) => {
      const p = latest.current.points.find((x) => x.cafeId === cafeId)
      if (p) map.current?.flyTo({ center: [p.longitude, p.latitude], zoom: Math.max(map.current.getZoom(), 14.5), padding: latest.current.padding, duration: 1800, essential: true })
    },
    flyTo: (latitude, longitude) =>
      map.current?.flyTo({ center: [longitude, latitude], zoom: 14, padding: latest.current.padding, duration: 1800, essential: true }),
  }))

  // Create the map once.
  useEffect(() => {
    const box = bounds(latest.current.points)
    const center: [number, number] = box ? [(box[0][0] + box[1][0]) / 2, (box[0][1] + box[1][1]) / 2] : [-70.6, -20]
    const m = new MapLibreMap({
      container: container.current!,
      style: DARK_STYLE,
      center,
      zoom: 1.1,
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false,
      fadeDuration: 0,
    })
    m.touchZoomRotate.disableRotation()
    collapseAttribution(m)
    map.current = m

    let frameId = 0
    m.on('style.load', () => {
      m.setProjection({ type: 'globe' })
      applyNightTheme(m)

      m.addSource(SOURCE, {
        type: 'geojson',
        data: toGeoJson(latest.current.points),
        cluster: true,
        clusterRadius: 42,
        clusterMaxZoom: 12,
        clusterProperties: { visits: ['+', ['get', 'visits']] },
        promoteId: 'cafeId',
      })

      const visits: ExpressionSpecification = ['coalesce', ['get', 'visits'], 1]
      // Far away: a soft heat glow wherever you've had coffee.
      m.addLayer({
        id: 'cafes-heat',
        type: 'heatmap',
        source: SOURCE,
        maxzoom: 10,
        paint: {
          'heatmap-weight': ['interpolate', ['linear'], visits, 1, 0.6, 10, 1],
          'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 1.2, 9, 2.5],
          'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 18, 6, 40, 10, 60],
          'heatmap-color': [
            'interpolate', ['linear'], ['heatmap-density'],
            0, 'rgba(0,0,0,0)',
            0.15, 'rgba(200,90,20,0.25)',
            0.4, 'rgba(255,140,50,0.55)',
            0.7, GLOW.gold,
            1, GLOW.core,
          ],
          'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 0, 0.9, 8, 0.7, 10, 0],
        },
      })
      // Outer breathing halo (animated below).
      m.addLayer({
        id: 'cafes-pulse',
        type: 'circle',
        source: SOURCE,
        paint: {
          'circle-color': GLOW.ember,
          'circle-radius': 18,
          'circle-blur': 1,
          'circle-opacity': 0.4,
          'circle-pitch-alignment': 'map',
        },
      })
      // Steady glow, bigger for cafés (and clusters) with more visits.
      m.addLayer({
        id: 'cafes-halo',
        type: 'circle',
        source: SOURCE,
        paint: {
          'circle-color': GLOW.ember,
          'circle-radius': ['interpolate', ['linear'], visits, 1, 12, 5, 18, 20, 26],
          'circle-blur': 0.9,
          'circle-opacity': 0.55,
          'circle-pitch-alignment': 'map',
        },
      })
      m.addLayer({
        id: 'cafes-core',
        type: 'circle',
        source: SOURCE,
        paint: {
          'circle-color': GLOW.core,
          'circle-radius': ['case', ['has', 'point_count'], 11, ['boolean', ['feature-state', 'selected'], false], 7, 4.5],
          'circle-stroke-color': GLOW.gold,
          'circle-stroke-width': ['case', ['boolean', ['feature-state', 'selected'], false], 3, 1.5],
          'circle-stroke-opacity': 0.9,
          'circle-pitch-alignment': 'map',
        },
      })
      m.addLayer({
        id: 'cafes-count',
        type: 'symbol',
        source: SOURCE,
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['to-string', ['get', 'point_count']],
          'text-font': ['Noto Sans Regular'],
          'text-size': 12,
          'text-allow-overlap': true,
        },
        paint: { 'text-color': '#3a2412' },
      })
      // The café's name once you're close.
      m.addLayer({
        id: 'cafes-label',
        type: 'symbol',
        source: SOURCE,
        minzoom: 12.5,
        filter: ['!', ['has', 'point_count']],
        layout: {
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Regular'],
          'text-size': 13,
          'text-offset': [0, 1.4],
          'text-anchor': 'top',
          'text-max-width': 10,
        },
        paint: { 'text-color': GLOW.gold, 'text-halo-color': 'rgba(6,7,11,0.95)', 'text-halo-width': 1.6 },
      })

      // Breathing: the outer halo grows and fades on a loop.
      const pulse = (t: number) => {
        const phase = (t % 2400) / 2400
        if (m.getLayer('cafes-pulse')) {
          m.setPaintProperty('cafes-pulse', 'circle-radius', 14 + phase * 26)
          m.setPaintProperty('cafes-pulse', 'circle-opacity', 0.45 * (1 - phase))
        }
        frameId = requestAnimationFrame(pulse)
      }
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) frameId = requestAnimationFrame(pulse)

      ready.current = true
      const start = initialCafeId && latest.current.points.find((p) => p.cafeId === initialCafeId)
      // A beat on the globe, then the flight in.
      setTimeout(() => {
        if (start) {
          m.flyTo({ center: [start.longitude, start.latitude], zoom: 15, padding: latest.current.padding, duration: 3200, essential: true })
          m.once('moveend', () => latest.current.onSelect(start.cafeId))
        } else {
          frame(true)
        }
      }, 500)
    })

    const pick = (e: MapMouseEvent) => {
      const hit = m.queryRenderedFeatures(e.point, { layers: ['cafes-core', 'cafes-halo'] })[0]
      if (!hit) {
        latest.current.onSelect(null)
        return
      }
      const props = hit.properties ?? {}
      if (props.cluster_id !== undefined) {
        void (m.getSource(SOURCE) as GeoJSONSource).getClusterExpansionZoom(props.cluster_id).then((zoom) =>
          m.easeTo({ center: (hit.geometry as Point).coordinates as [number, number], zoom: zoom + 0.5, duration: 900 }),
        )
        return
      }
      latest.current.onSelect(props.cafeId)
    }
    m.on('click', pick)
    m.on('mousemove', (e: MapMouseEvent) => {
      const over = m.queryRenderedFeatures(e.point, { layers: ['cafes-core', 'cafes-halo'] }).length > 0
      m.getCanvas().style.cursor = over ? 'pointer' : ''
    })

    return () => {
      cancelAnimationFrame(frameId)
      ready.current = false
      m.remove()
      map.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // New data.
  useEffect(() => {
    if (!ready.current) return
    ;(map.current?.getSource(SOURCE) as GeoJSONSource | undefined)?.setData(toGeoJson(points))
  }, [points])

  // Highlight the selected café.
  useEffect(() => {
    const m = map.current
    if (!m || !selectedId) return
    const set = () => m.setFeatureState({ source: SOURCE, id: selectedId }, { selected: true })
    if (ready.current) set()
    else m.once('idle', set)
    return () => {
      if (map.current?.getSource(SOURCE)) map.current.setFeatureState({ source: SOURCE, id: selectedId }, { selected: false })
    }
  }, [selectedId])

  // "You are here".
  useEffect(() => {
    const m = map.current
    userMarker.current?.remove()
    userMarker.current = null
    if (!m || !userLocation) return
    const dot = document.createElement('div')
    dot.className = 'glow-user-dot'
    userMarker.current = new Marker({ element: dot }).setLngLat([userLocation.longitude, userLocation.latitude]).addTo(m)
  }, [userLocation])

  // MapLibre makes its container position: relative, so the full-bleed box is the wrapper.
  return (
    <div className="glow-map absolute inset-0">
      <div ref={container} className="size-full" />
    </div>
  )
}
