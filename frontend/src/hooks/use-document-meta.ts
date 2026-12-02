import { useEffect } from 'react'

import { SITE_NAME } from '@/lib/document-meta'

/** Keeps the document title and meta description in sync with the active view. */
export function useDocumentMeta(title: string, description?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE_NAME}` : SITE_NAME

    if (description) {
      document.querySelector('meta[name="description"]')?.setAttribute('content', description)
    }
  }, [description, title])
}
