import type { ExpressionSpecification, GeoJSONSource, StyleSpecification } from 'maplibre-gl'
import type { FeatureCollection } from 'geojson'
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import world from 'world-atlas/countries-110m.json'
import { collapseAttribution, LngLatBounds, Map as MapLibreMap } from '@/features/map/maplibre'
import { GLOW } from '@/features/map/mapTheme'
import { countryAnchor, intensity, originPoints, unwrapAntimeridian, weightedLongitude, type CountryShape, type OriginCountry } from './originPoints'

// Natural Earth 1:110m country shapes (public domain), bundled: the map needs no tiles at all.
const topology = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>
const SHAPES = feature(topology, topology.objects.countries) as unknown as FeatureCollection
const WORLD: FeatureCollection = {
  type: 'FeatureCollection',
  features: SHAPES.features
    .filter((f) => f.id !== undefined && f.properties?.name !== 'Antarctica')
    .map((f) => ({ ...f, geometry: unwrapAntimeridian(f.geometry as CountryShape['geometry']), properties: { numeric: String(f.id) } })),
}
const SHAPE_BY_NUMERIC = new Map(WORLD.features.map((f) => [String(f.properties!.numeric), f as CountryShape]))

const STYLE: StyleSpecification = {
  version: 8,
  // Free fonts for the labels (OpenFreeMap, no key).
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {},
  layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#06070b' } }],
}

// Whole world, without Antarctica and the far north: what fits on a phone.
const WORLD_BOUNDS: [[number, number], [number, number]] = [[-168, -56], [180, 78]]

export type OriginsMapHandle = { showAll: () => void; focus: (code: string) => void }

type Props = {
  origins: OriginCountry[]
  /** ISO alpha-2 → numeric (the shapes' ids). */
  numericOf: (code: string) => string | undefined
  selected: string | null
  onSelect: (code: string | null) => void
  padding: { top: number; bottom: number; left: number; right: number }
  /** Whether every origin fits on screen at once (false: a tall phone can't show the whole world). */
  onFitChange?: (allVisible: boolean) => void
}

/** A flat night map of the world where the countries your coffee came from glow. */
const OriginsMap = forwardRef<OriginsMapHandle, Props>(function OriginsMap(
  { origins, numericOf, selected, onSelect, padding, onFitChange },
  ref,
) {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<MapLibreMap | null>(null)
  const ready = useRef(false)
  /** Work waiting for the map's layers (data arriving before 'load'). */
  const onReady = useRef<(() => void) | null>(null)
  const latest = useRef({ origins, numericOf, onSelect, padding, onFitChange })
  latest.current = { origins, numericOf, onSelect, padding, onFitChange }

  // Origin countries' shape ids → their intensity, for the fill colour.
  const counts = useMemo(() => {
    const max = Math.max(1, ...origins.map((o) => o.bags.length))
    return origins.flatMap((o) => {
      const numeric = numericOf(o.code)
      return numeric ? [{ numeric, code: o.code, value: intensity(o.bags.length, max) }] : []
    })
  }, [origins, numericOf])
  const points = useMemo(() => originPoints(origins, SHAPE_BY_NUMERIC, numericOf), [origins, numericOf])

  function frame(animate = true) {
    const m = map.current
    if (!m) return
    const { origins: o, numericOf: n, padding: p } = latest.current
    const bounds = new LngLatBounds()
    const anchors: { lng: number; weight: number }[] = []
    for (const origin of o) {
      const shape = SHAPE_BY_NUMERIC.get(n(origin.code) ?? '')
      if (!shape) continue
      const polys = shape.geometry.type === 'Polygon' ? [shape.geometry.coordinates] : shape.geometry.coordinates
      for (const poly of polys) for (const [x, y] of poly[0]) bounds.extend([x, y])
      anchors.push({ lng: countryAnchor(shape.geometry)[0], weight: origin.bags.length })
    }
    // Always show a good part of the world around them: it's a map of "where", not a zoom into one country.
    const target = bounds.isEmpty() ? new LngLatBounds(WORLD_BOUNDS) : bounds
    const span = Math.max(target.getEast() - target.getWest(), (target.getNorth() - target.getSouth()) * 1.6)
    if (span < 90) {
      const c = target.getCenter()
      target.extend([c.lng - 45, Math.max(-56, c.lat - 28)]).extend([c.lng + 45, Math.min(78, c.lat + 28)])
    }
    const camera = m.cameraForBounds(target, { padding: p, maxZoom: 3.2 })
    if (!camera?.center) return
    // A flat world can't shrink below the screen's height, so on a tall phone the camera can stay
    // wider than the origins. Then centre it on where most of the coffee comes from.
    const minZoom = Math.log2(m.getContainer().clientHeight / 512)
    const fits = (camera.zoom ?? 0) >= minZoom
    const center = fits ? camera.center : { lng: weightedLongitude(anchors), lat: target.getCenter().lat }
    const zoom = Math.max(camera.zoom ?? 0, minZoom)
    if (animate) m.easeTo({ center, zoom, duration: 900 })
    else m.jumpTo({ center, zoom })
    latest.current.onFitChange?.(fits)
  }

  function focus(code: string, animate = true) {
    const m = map.current
    const point = points.features.find((f) => f.properties?.code === code)
    if (!m || !point || point.geometry.type !== 'Point') return
    const [lng, lat] = point.geometry.coordinates
    const camera = { center: [lng, lat] as [number, number], zoom: Math.max(m.getZoom(), 2.2), padding: latest.current.padding }
    if (animate) m.easeTo({ ...camera, duration: 800 })
    else m.jumpTo(camera)
  }

  useImperativeHandle(ref, () => ({ showAll: () => frame(), focus: (code) => focus(code) }))

  useEffect(() => {
    const m = new MapLibreMap({
      container: container.current!,
      style: STYLE,
      bounds: WORLD_BOUNDS,
      renderWorldCopies: false,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      minZoom: 0,
      maxZoom: 5,
      attributionControl: { compact: true, customAttribution: 'Natural Earth' },
    })
    m.touchZoomRotate.disableRotation()
    map.current = m
    collapseAttribution(m)

    m.on('load', () => {
      m.addSource('world', { type: 'geojson', data: WORLD, promoteId: 'numeric' })
      m.addSource('origins', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })

      const strength: ExpressionSpecification = ['coalesce', ['feature-state', 'strength'], 0]
      const isOrigin: ExpressionSpecification = ['>', strength, 0]
      const isSelected: ExpressionSpecification = ['boolean', ['feature-state', 'selected'], false]

      m.addLayer({
        id: 'land',
        type: 'fill',
        source: 'world',
        paint: {
          'fill-color': [
            'case',
            isOrigin,
            ['interpolate', ['linear'], strength, 0.35, '#6b3410', 0.7, '#c8641c', 1, GLOW.ember],
            '#14151c',
          ],
          'fill-opacity': ['case', isSelected, 1, isOrigin, 0.88, 1],
        },
      })
      m.addLayer({
        id: 'borders',
        type: 'line',
        source: 'world',
        paint: { 'line-color': 'rgba(255, 210, 160, 0.10)', 'line-width': 0.6 },
      })
      // The glow: a wide blurred line around each origin country, brighter with more bags.
      m.addLayer({
        id: 'origin-glow',
        type: 'line',
        source: 'world',
        paint: {
          'line-color': GLOW.ember,
          'line-width': ['interpolate', ['linear'], ['zoom'], 0, 6, 4, 14],
          'line-blur': ['interpolate', ['linear'], ['zoom'], 0, 6, 4, 12],
          'line-opacity': ['case', isOrigin, ['*', 0.55, strength], 0],
        },
      })
      m.addLayer({
        id: 'origin-edge',
        type: 'line',
        source: 'world',
        paint: {
          'line-color': ['case', isSelected, GLOW.core, GLOW.gold],
          'line-width': ['case', isSelected, 2, 0.8],
          'line-opacity': ['case', isSelected, 1, isOrigin, 0.7, 0],
        },
      })
      m.addLayer({
        id: 'origin-halo',
        type: 'circle',
        source: 'origins',
        paint: {
          'circle-color': GLOW.ember,
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 0, ['*', 16, ['get', 'intensity']], 4, ['*', 34, ['get', 'intensity']]],
          'circle-blur': 1,
          'circle-opacity': 0.75,
        },
      })
      m.addLayer({
        id: 'origin-core',
        type: 'circle',
        source: 'origins',
        paint: {
          'circle-color': GLOW.core,
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 0, 2.5, 4, 4.5],
          'circle-stroke-color': GLOW.gold,
          'circle-stroke-width': 1,
        },
      })
      m.addLayer({
        id: 'origin-label',
        type: 'symbol',
        source: 'origins',
        layout: {
          'text-field': ['format', ['get', 'name'], {}, '\n', {}, ['to-string', ['get', 'count']], { 'font-scale': 0.85 }],
          'text-font': ['Noto Sans Regular'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 0, 10, 4, 14],
          'text-offset': [0, 1.3],
          'text-anchor': 'top',
          'text-allow-overlap': false,
        },
        paint: {
          'text-color': GLOW.core,
          'text-halo-color': 'rgba(6, 7, 11, 0.9)',
          'text-halo-width': 1.4,
        },
      })

      const pick = (e: { point: { x: number; y: number } }) => {
        const hit = m.queryRenderedFeatures([e.point.x, e.point.y], { layers: ['origin-halo', 'origin-core', 'land'] })
        for (const f of hit) {
          if (f.layer.id !== 'land') return f.properties?.code as string
          const numeric = String(f.properties?.numeric)
          const origin = latest.current.origins.find((o) => latest.current.numericOf(o.code) === numeric)
          if (origin) return origin.code
        }
        return null
      }
      m.on('click', (e) => latest.current.onSelect(pick(e)))
      m.on('mousemove', (e) => {
        m.getCanvas().style.cursor = pick(e) ? 'pointer' : ''
      })

      ready.current = true
      onReady.current?.()
      onReady.current = null
    })
    return () => {
      ready.current = false
      m.remove()
      map.current = null
    }
  }, [])

  // Data → map: the fill strength per country, the points and labels, then frame them.
  const framed = useRef(false)
  useEffect(() => {
    const m = map.current
    if (!m) return
    const apply = () => {
      m.removeFeatureState({ source: 'world' })
      for (const c of counts) m.setFeatureState({ source: 'world', id: c.numeric }, { strength: c.value })
      m.getSource<GeoJSONSource>('origins')?.setData(points)
      if (selected) {
        const numeric = numericOf(selected)
        if (numeric) m.setFeatureState({ source: 'world', id: numeric }, { selected: true })
      }
      if (!framed.current) {
        framed.current = true
        if (selected) focus(selected, false)
        else frame(false)
      }
    }
    if (ready.current) apply()
    else onReady.current = apply
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [counts, points, selected])

  return (
    <div className="glow-map absolute inset-0">
      <div ref={container} className="size-full" />
    </div>
  )
})

export default OriginsMap
