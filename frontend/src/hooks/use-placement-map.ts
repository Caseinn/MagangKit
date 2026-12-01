import L from 'leaflet'
import { useEffect, useRef } from 'react'
import 'leaflet/dist/leaflet.css'

import type { MapPoint } from '@/lib/map'

/** Mounts an OpenStreetMap view with a single labelled pin into the returned ref. */
export function usePlacementMap(label: string, point: MapPoint) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) {
      return
    }

    const map = L.map(container, {
      attributionControl: true,
      scrollWheelZoom: false,
      zoomControl: false,
    }).setView([point.latitude, point.longitude], 16)

    L.control.zoom({ position: 'bottomright' }).addTo(map)

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map)

    const popup = document.createElement('span')
    popup.className = 'font-medium'
    popup.textContent = label

    L.marker([point.latitude, point.longitude], { icon: createPinIcon(), title: label })
      .addTo(map)
      .bindPopup(popup)

    return () => {
      map.remove()
    }
  }, [label, point.latitude, point.longitude])

  return containerRef
}

function createPinIcon(): L.DivIcon {
  const pin = document.createElement('span')
  pin.className =
    'block size-3 rounded-full border-2 border-white bg-primary shadow-md ring-2 ring-primary/30'
  return L.divIcon({ className: '', html: pin, iconAnchor: [6, 6], iconSize: [12, 12] })
}
