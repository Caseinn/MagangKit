import { ArrowSquareOutIcon } from '@phosphor-icons/react'

import type { MapPoint } from '@/lib/map'

import { Button } from '@/components/ui/button'
import { usePlacementMap } from '@/hooks/use-placement-map'
import { googleMapsSearchUrl } from '@/lib/map'

interface PlacementMapProps {
  label: string
  point: MapPoint
}

/** Renders the placement coordinate on an OpenStreetMap tile layer with a single labelled pin. */
export function PlacementMap({ label, point }: PlacementMapProps) {
  const containerRef = usePlacementMap(label, point)

  return (
    <div className="relative isolate">
      <div className="h-56 w-full" ref={containerRef} />
      <Button
        asChild
        className="absolute top-2.5 right-2.5 z-[500] shadow-sm"
        size="xs"
        variant="secondary"
      >
        <a href={googleMapsSearchUrl(point)} rel="noreferrer" target="_blank">
          Google Maps
          <ArrowSquareOutIcon weight="bold" />
        </a>
      </Button>
    </div>
  )
}
