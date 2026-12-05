import type { Map as MapLibreMap } from 'maplibre-gl'

// Free vector tiles, no API key: https://openfreemap.org (OpenStreetMap data).
export const DARK_STYLE = 'https://tiles.openfreemap.org/styles/dark'
export const LIGHT_STYLE = 'https://tiles.openfreemap.org/styles/positron'

/** Coffee-and-ember palette for the glow. */
export const GLOW = {
  ember: '#ff9f43',
  gold: '#ffd28a',
  core: '#fff4e0',
  crema: '#c8813a',
}

/**
 * Darkens the base map so the cafés glow: near-black land, deep blue water, faint borders,
 * dimmer labels, and a warm atmosphere around the globe.
 */
export function applyNightTheme(map: MapLibreMap) {
  const set = (layer: string, prop: Parameters<MapLibreMap['setPaintProperty']>[1], value: string) => {
    if (map.getLayer(layer)) map.setPaintProperty(layer, prop, value)
  }
  set('background', 'background-color', '#06070b')
  set('water', 'fill-color', '#0a1224')
  set('landuse_residential', 'fill-color', '#0d0e13')
  set('landcover_wood', 'fill-color', '#0b0d10')
  set('landuse_park', 'fill-color', '#0b0f0d')
  set('building', 'fill-color', '#121319')
  for (const id of ['boundary_country_z0-4', 'boundary_country_z5-']) {
    set(id, 'line-color', 'rgba(255, 190, 120, 0.18)')
  }
  for (const layer of map.getStyle().layers) {
    if (layer.type === 'symbol') {
      set(layer.id, 'text-color', 'rgba(235, 225, 210, 0.55)')
      set(layer.id, 'text-halo-color', 'rgba(6, 7, 11, 0.9)')
    }
  }
  map.setSky({
    'sky-color': '#05060a',
    'horizon-color': '#3a2412',
    'fog-color': '#05060a',
    'sky-horizon-blend': 0.6,
    'horizon-fog-blend': 0.6,
    'fog-ground-blend': 0.9,
    // Full warm halo around the globe, fading as you zoom into a city.
    'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 0.6, 8, 0],
  })
}
