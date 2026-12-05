// MapLibre, ready to use: its CSS, and its web worker bundled by Vite. MapLibre builds the
// worker's URL at runtime, which Vite can't see, so we hand it the bundled worker instead.
import { setWorkerUrl } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'

setWorkerUrl(workerUrl)

/**
 * Map credits (required by OpenStreetMap) as a small "i" that opens on tap, not a banner.
 * MapLibre opens the compact credits when they load and folds them only on the first drag;
 * fold them the moment they open instead. A later tap on the "i" still opens them.
 */
export function collapseAttribution(map: { getContainer: () => HTMLElement }) {
  const attrib = map.getContainer().querySelector('.maplibregl-ctrl-attrib')
  if (!attrib) return
  const observer = new MutationObserver(() => {
    if (attrib.classList.contains('maplibregl-compact-show')) {
      attrib.classList.remove('maplibregl-compact-show')
      observer.disconnect()
    }
  })
  observer.observe(attrib, { attributes: true, attributeFilter: ['class'] })
}

export * from 'maplibre-gl'
