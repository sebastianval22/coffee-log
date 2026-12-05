export type GeoPoint = { latitude: number; longitude: number; accuracy: number | null }

/** Where the phone is now. Rejects with a short Spanish message (permission, no signal, timeout). */
export function getCurrentPosition(): Promise<GeoPoint> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Este dispositivo no comparte su ubicación.'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (p) =>
        resolve({
          latitude: p.coords.latitude,
          longitude: p.coords.longitude,
          accuracy: Number.isFinite(p.coords.accuracy) ? Math.round(p.coords.accuracy) : null,
        }),
      (e) =>
        reject(
          new Error(
            e.code === e.PERMISSION_DENIED
              ? 'Sin permiso de ubicación. Actívalo en Ajustes › Privacidad › Localización.'
              : e.code === e.TIMEOUT
                ? 'Tardó demasiado en encontrar tu ubicación. Intenta de nuevo.'
                : 'No se pudo obtener tu ubicación.',
          ),
        ),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 },
    )
  })
}

/** Apple Maps on the iPhone (Google Maps elsewhere), with directions to a point. */
export function directionsUrl(latitude: number, longitude: number, name: string) {
  const isApple = /iPhone|iPad|Macintosh/.test(navigator.userAgent)
  return isApple
    ? `https://maps.apple.com/?daddr=${latitude},${longitude}&q=${encodeURIComponent(name)}`
    : `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`
}
