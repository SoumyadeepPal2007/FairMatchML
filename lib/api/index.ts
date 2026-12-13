import { httpService } from '@/lib/api/http-service'
import { mockService } from '@/lib/api/mock-service'
import type { FairMatchService } from '@/lib/api/types'

export const isLiveApi =
  process.env.NEXT_PUBLIC_API_MODE === 'live' && Boolean(process.env.NEXT_PUBLIC_API_BASE_URL)

export const api: FairMatchService = isLiveApi ? httpService : mockService

export type { FairMatchService }
