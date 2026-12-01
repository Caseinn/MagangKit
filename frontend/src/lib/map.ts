export interface MapPoint {
  latitude: number
  longitude: number
}

/** Returns a Google Maps deep link that centres on the placement coordinate. */
export function googleMapsSearchUrl(point: MapPoint): string {
  return `https://www.google.com/maps/search/?api=1&query=${point.latitude},${point.longitude}`
}

/** Parses the API's string latitude and longitude, or returns null when either is unusable. */
export function toMapPoint(latitude: null | string, longitude: null | string): MapPoint | null {
  if (!latitude || !longitude) {
    return null
  }

  const lat = Number(latitude)
  const lng = Number(longitude)

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null
  }

  return { latitude: lat, longitude: lng }
}
