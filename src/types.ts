import type { SkuId } from './data'

export type UserScreen =
  | 'home'
  | 'triage'
  | 'ai-result'
  | 'create'
  | 'orders'
  | 'order'
  | 'stores'
  | 'profile'

export type TechScreen = 'tech-home' | 'tech-job' | 'tech-me'
export type ScreenId = UserScreen | TechScreen

export interface MotionPoint {
  x: number
  y: number
}

export function pointFromEvent(event: { clientX: number; clientY: number }): MotionPoint {
  return { x: event.clientX, y: event.clientY }
}

export interface Draft {
  skuId: SkuId
  aiUsed: boolean
  aiConfidence?: number
  aiPresetId?: string
  /** 上门时间，例如「尽快上门」「今天 18:30」。 */
  appointment?: string
}

export type Sheet =
  | { type: 'sku' }
  | { type: 'policy'; kind: 'service' | 'cancel' | 'privacy' }
  | { type: 'tech-rules' }
  | { type: 'merchant' }
  | { type: 'vehicle' }
  | { type: 'warranty' }
  | { type: 'invoices' }
  | { type: 'support' }
  | { type: 'privacy-settings' }
  | { type: 'ai-media'; orderId: string }
  | { type: 'dispute'; orderId?: string }
  | { type: 'time' }
  | { type: 'interactions' }
