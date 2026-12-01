import { BookOpenIcon } from '@phosphor-icons/react'

import type { CurriculumMaterial } from '@/types/curriculum'

import { EmptyNotice } from '@/components/shared/empty-notice'
import { Badge } from '@/components/ui/badge'
import { formatDuration, materialTypeTone } from '@/lib/curriculum'
import { cn } from '@/lib/utils'

interface CurriculumMaterialsProps {
  materials: CurriculumMaterial[]
}

export function CurriculumMaterials({ materials }: CurriculumMaterialsProps) {
  if (materials.length === 0) {
    return (
      <EmptyNotice
        description="Periode Ini Belum Memiliki Materi"
        icon={BookOpenIcon}
        title="Belum Ada Materi"
      />
    )
  }

  return (
    <ul className="flex flex-col divide-y">
      {materials.map((material) => {
        const tone = materialTypeTone(material.type)
        const duration = formatDuration(material.duration_days_min, material.duration_days_max)
        return (
          <li className="flex flex-col gap-1.5 px-4 py-4" key={material.id || material.subject}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold">{material.subject}</span>
              <Badge className={cn('border-transparent', tone.className)}>{tone.label}</Badge>
              {duration && <span className="text-xs text-muted-foreground">{duration}</span>}
            </div>
            {material.description && (
              <p className="text-sm leading-relaxed text-muted-foreground">
                {material.description}
              </p>
            )}
          </li>
        )
      })}
    </ul>
  )
}
