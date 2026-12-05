import { collapseAttribution, Map as MapLibreMap, Marker, type MapMouseEvent } from './maplibre'
import { useEffect, useRef } from 'react'
import { LIGHT_STYLE } from './mapTheme'

type Props = {
  latitude: number
  longitude: number
  /** Called after dragging the pin, or tapping elsewhere on the map. */
  onChange: (latitude: number, longitude: number) => void
}

/** A small street map with a draggable pin, to check (or fix) where a visit was. */
export default function LocationPicker({ latitude, longitude, onChange }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<MapLibreMap | null>(null)
  const marker = useRef<Marker | null>(null)
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  useEffect(() => {
    const m = new MapLibreMap({
      container: container.current!,
      style: LIGHT_STYLE,
      center: [longitude, latitude],
      zoom: 16,
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false,
      // One finger scrolls the page; two fingers move the map.
      cooperativeGestures: true,
    })
    m.touchZoomRotate.disableRotation()
    collapseAttribution(m)

    const pin = document.createElement('div')
    pin.className = 'location-pin'
    marker.current = new Marker({ element: pin, draggable: true, anchor: 'bottom' })
      .setLngLat([longitude, latitude])
      .addTo(m)
    marker.current.on('dragend', () => {
      const { lat, lng } = marker.current!.getLngLat()
      onChangeRef.current(lat, lng)
    })
    m.on('click', (e: MapMouseEvent) => {
      marker.current!.setLngLat(e.lngLat)
      onChangeRef.current(e.lngLat.lat, e.lngLat.lng)
    })
    map.current = m
    return () => {
      m.remove()
      map.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // A new reading from the GPS moves the pin and the map.
  useEffect(() => {
    const current = marker.current?.getLngLat()
    if (!current || (Math.abs(current.lat - latitude) < 1e-7 && Math.abs(current.lng - longitude) < 1e-7)) return
    marker.current!.setLngLat([longitude, latitude])
    map.current?.easeTo({ center: [longitude, latitude], duration: 600 })
  }, [latitude, longitude])

  return <div ref={container} className="size-full" />
}
