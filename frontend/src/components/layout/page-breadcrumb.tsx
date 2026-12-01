import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'

interface PageBreadcrumbProps {
  groupLabel?: string
  title: string
}

export function PageBreadcrumb({ groupLabel, title }: PageBreadcrumbProps) {
  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        {groupLabel ? (
          <>
            <BreadcrumbItem className="hidden shrink-0 md:block">{groupLabel}</BreadcrumbItem>
            <BreadcrumbSeparator className="hidden shrink-0 md:block" />
          </>
        ) : null}
        <BreadcrumbItem className="min-w-0">
          <BreadcrumbPage className="truncate">{title}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  )
}
