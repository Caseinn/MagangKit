import { z } from 'zod'

import { IsoDate } from '@/schemas/primitives'

export const MagangHubProfile = z.object({
  active: z.boolean(),
  batch_name: z.string(),
  company: z.string(),
  company_address: z.string(),
  email: z.string(),
  end_date: IsoDate,
  id: z.string(),
  job_role: z.string(),
  latitude: z.string(),
  location: z.string(),
  longitude: z.string(),
  mentor_email: z.string(),
  mentor_name: z.string(),
  name: z.string(),
  off_days: z.array(z.string()),
  photo_url: z.string(),
  province_code: z.string(),
  province_name: z.string(),
  start_date: IsoDate,
})
