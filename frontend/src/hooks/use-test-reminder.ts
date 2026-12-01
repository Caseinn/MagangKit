import { useState } from 'react'
import { toast } from 'sonner'

import type { ReminderChannelId } from '@/types/reminder'

import { useAsyncAction } from '@/hooks/use-async-action'
import { sendTestReminder } from '@/lib/api-client'
import { errorMessage } from '@/lib/error'

interface TestReminderState {
  pendingId: null | ReminderChannelId
  send: (channelId: ReminderChannelId) => Promise<void>
}

/** Sends a test reminder and reports the outcome as a toast. */
export function useTestReminder(): TestReminderState {
  const [pendingId, setPendingId] = useState<null | ReminderChannelId>(null)
  const { run } = useAsyncAction(sendTestReminder, {
    onError: (error) => toast.error(errorMessage(error, 'Pesan Tes Gagal Dikirim')),
    onSuccess: (result) => {
      if (result.sent) {
        toast.success(result.message)
      } else {
        toast.error(result.message)
      }
    },
  })

  const send = async (channelId: ReminderChannelId): Promise<void> => {
    setPendingId(channelId)
    try {
      await run(channelId)
    } finally {
      setPendingId(null)
    }
  }

  return { pendingId, send }
}
