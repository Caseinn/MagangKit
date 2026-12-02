import type { z } from 'zod'

import type { MagangHubProfile as MagangHubProfileSchema } from '@/schemas/profile'

export type MagangHubProfile = z.infer<typeof MagangHubProfileSchema>
