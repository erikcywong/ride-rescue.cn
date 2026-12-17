export type SkuId = 'B01' | 'T01' | 'M01' | 'C01' | 'K01' | 'D01'
export type Role = 'user' | 'tech'

export interface Sku {
  id: SkuId
  name: string
  shortName: string
  blurb: string
  labor: number
  partsMin: number
  partsMax: number
  /** 演示订单里师傅现场选定的配件价；没有单独写时取区间上限。 */
  quotePartsPrice?: number
  partName: string
  inspectionFee: number
  warrantyDays: number
  causes: string[]
}

export const CALLOUT_FEE = 29
export const INSPECTION_FEE = 15
export const URGENT_FEE = 10
export const TECH_URGENT_SHARE = 4
export const PLATFORM_URGENT_SHARE = 6
/** 成熟期技术服务费：只对实收的上门费 + 工时费计费。 */
export const MATURE_TECH_RATE = 0.1
export const PARTS_MARGIN_RATE = 0.1
export const MIN_TECH_FEE = 5
export const DAY = 24 * 60 * 60 * 1000

export const SKUS: Record<SkuId, Sku> = {
  B01: {
    id: 'B01',
    name: '电池充不进电 / 续航骤降',
    shortName: '电池故障',
    blurb: '充不进电、掉电快、仪表不亮',
    labor: 55,
    partsMin: 80,
    partsMax: 200,
    quotePartsPrice: 260,
    partName: '锂电池 48V20Ah',
    inspectionFee: INSPECTION_FEE,
    warrantyDays: 90,
    causes: ['电池老化 / 内阻异常', '充电器或接口接触不良', '保护板（BMS）故障'],
  },
  T01: {
    id: 'T01',
    name: '轮胎没气 / 爆胎',
    shortName: '补胎换胎',
    blurb: '扎钉、慢撒气、真空胎异常',
    labor: 55,
    partsMin: 15,
    partsMax: 40,
    partName: '内胎 / 贴片（按现场）',
    inspectionFee: INSPECTION_FEE,
    warrantyDays: 30,
    causes: ['轮胎被扎 / 气嘴漏气', '内胎老化或修补失效', '胎压不足导致脱圈'],
  },
  M01: {
    id: 'M01',
    name: '电机无力 / 异响',
    shortName: '电机控制器',
    blurb: '加速无反应、抖动、咔哒响',
    labor: 65,
    partsMin: 70,
    partsMax: 180,
    partName: '电机霍尔 / 控制器（按现场）',
    inspectionFee: INSPECTION_FEE,
    warrantyDays: 90,
    causes: ['电机霍尔元件故障', '控制器过热或进水', '接插件松动 / 线路老化'],
  },
  C01: {
    id: 'C01',
    name: '充电器 / 线路故障',
    shortName: '电路充电',
    blurb: '不通电、跳闸、接口发热',
    labor: 45,
    partsMin: 30,
    partsMax: 120,
    partName: '充电器 / 线束（按现场）',
    inspectionFee: INSPECTION_FEE,
    warrantyDays: 30,
    causes: ['充电器输出异常', '充电接口松动 / 氧化', '主线束或保险丝故障'],
  },
  K01: {
    id: 'K01',
    name: '刹车 / 车架异常',
    shortName: '刹车车架',
    blurb: '刹不住、异响、车把松动',
    labor: 45,
    partsMin: 20,
    partsMax: 100,
    partName: '刹车片 / 线芯（按现场）',
    inspectionFee: INSPECTION_FEE,
    warrantyDays: 30,
    causes: ['刹车片磨损到限位', '刹车线松弛 / 卡滞', '车把立管或连接件松动'],
  },
  D01: {
    id: 'D01',
    name: '拖车转运',
    shortName: '拖车转运',
    blurb: '车辆无法骑行，转运至维修点',
    labor: 0,
    partsMin: 80,
    partsMax: 150,
    quotePartsPrice: 150,
    partName: '拖车起步服务（5 公里内）',
    inspectionFee: 0,
    warrantyDays: 0,
    causes: ['车辆无法继续骑行', '需转运至维修点或指定位置'],
  },
}

export const SKU_LIST: Sku[] = (Object.keys(SKUS) as SkuId[]).map((id) => SKUS[id])

export interface AiPreset {
  id: string
  chip: string
  text: string
  skuId: SkuId
  confidence: number
  mediaLabels: string[]
}

export const AI_PRESETS: AiPreset[] = [
  {
    id: 'battery',
    chip: '电池充不进电',
    text: '电池充不进电，仪表盘也不亮，充电器一直是绿灯。',
    skuId: 'B01',
    confidence: 0.82,
    mediaLabels: ['仪表盘', '电池仓', '充电器'],
  },
  {
    id: 'tire',
    chip: '后轮突然没气',
    text: '骑到一半后轮突然没气了，看着像扎了钉子。',
    skuId: 'T01',
    confidence: 0.91,
    mediaLabels: ['后轮外观', '轮胎气嘴'],
  },
  {
    id: 'motor',
    chip: '电机无力、有异响',
    text: '拧电门没力，上坡的时候电机有咔哒咔哒的响声。',
    skuId: 'M01',
    confidence: 0.76,
    mediaLabels: ['后轮电机', '仪表盘'],
  },
]

export interface PriceBreakdown {
  callout: number
  inspection: number
  inspectionWaived: number
  labor: number
  partsMin: number
  partsMax: number
  urgentFee: number
  totalMin: number
  totalMax: number
  noRepairTotal: number
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function formatMoney(value: number, digits = 2): string {
  return value.toLocaleString('zh-CN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
}

export function formatWhole(value: number): string {
  return value.toLocaleString('zh-CN', { maximumFractionDigits: 0 })
}

export function formatWholeMoney(value: number): string {
  return formatMoney(value, Number.isInteger(value) ? 0 : 2)
}

export function buildEstimate(skuId: SkuId, urgent: boolean): PriceBreakdown {
  const sku = SKUS[skuId]
  const inspection = sku.inspectionFee
  const inspectionWaived = -sku.inspectionFee
  const urgentFee = urgent ? URGENT_FEE : 0
  const totalMin = CALLOUT_FEE + inspection + inspectionWaived + sku.labor + sku.partsMin + urgentFee
  const totalMax = CALLOUT_FEE + inspection + inspectionWaived + sku.labor + sku.partsMax + urgentFee
  return {
    callout: CALLOUT_FEE,
    inspection,
    inspectionWaived,
    labor: sku.labor,
    partsMin: sku.partsMin,
    partsMax: sku.partsMax,
    urgentFee,
    totalMin,
    totalMax,
    noRepairTotal: CALLOUT_FEE + inspection,
  }
}

export interface Quote {
  skuId: SkuId
  urgency: boolean
  callout: number
  inspection: number
  inspectionWaived: number
  labor: number
  partsPrice: number
  partsMargin: number
  urgentFee: number
  total: number
  estimateMin: number
  estimateMax: number
  overage: number
  inspectionOnlyTotal: number
  /** 当前演示师傅为成熟期：51 单起 10%，每单最低 ¥5。 */
  platformFee: number
  techUrgentShare: number
  platformUrgentShare: number
  techPayout: number
  platformRevenue: number
  partsCost: number
}

export function buildQuote(skuId: SkuId, urgent: boolean): Quote {
  const sku = SKUS[skuId]
  const partsPrice = sku.quotePartsPrice ?? sku.partsMax
  const urgentFee = urgent ? URGENT_FEE : 0
  const inspection = sku.inspectionFee
  const inspectionWaived = -sku.inspectionFee
  const total = CALLOUT_FEE + inspection + inspectionWaived + sku.labor + partsPrice + urgentFee
  const estimate = buildEstimate(skuId, urgent)
  const partsMargin = roundMoney(partsPrice * PARTS_MARGIN_RATE)
  const serviceBase = CALLOUT_FEE + sku.labor
  const platformFee = roundMoney(Math.max(MIN_TECH_FEE, serviceBase * MATURE_TECH_RATE))
  const techUrgentShare = urgent ? TECH_URGENT_SHARE : 0
  const platformUrgentShare = urgent ? PLATFORM_URGENT_SHARE : 0
  const techPayout = roundMoney(serviceBase - platformFee + techUrgentShare)
  const platformRevenue = roundMoney(platformFee + partsMargin + platformUrgentShare)
  return {
    skuId,
    urgency: urgent,
    callout: CALLOUT_FEE,
    inspection,
    inspectionWaived,
    labor: sku.labor,
    partsPrice,
    partsMargin,
    urgentFee,
    total,
    estimateMin: estimate.totalMin,
    estimateMax: estimate.totalMax,
    overage: Math.max(0, total - estimate.totalMax),
    inspectionOnlyTotal: CALLOUT_FEE + inspection,
    platformFee,
    techUrgentShare,
    platformUrgentShare,
    techPayout,
    platformRevenue,
    partsCost: roundMoney(partsPrice - partsMargin),
  }
}

export type OrderStatus =
  | 'matching'
  | 'accepted'
  | 'inspecting'
  | 'quote_pending'
  | 'repairing'
  | 'awaiting_payment'
  | 'paid'
  | 'completed'

export interface Order {
  id: string
  skuId: SkuId
  urgency: boolean
  status: OrderStatus
  createdAt: number
  acceptedAt?: number
  paidAt?: number
  completedAt?: number
  aiUsed: boolean
  aiConfidence?: number
  aiPresetId?: string
  /** 用户拒绝维修后，订单只收上门 + 检测费。 */
  inspectionOnly: boolean
  paymentMethod?: 'wechat' | 'alipay'
  oldPart?: 'recycle' | 'keep'
  rating?: number
  reviewTags?: string[]
  reviewText?: string
  paidTotal?: number
  /** 用户预约的上门时间；「尽快上门」也存为原值。 */
  appointment?: string
}

export const ACTIVE_STATUSES: OrderStatus[] = [
  'matching',
  'accepted',
  'inspecting',
  'quote_pending',
  'repairing',
  'awaiting_payment',
  'paid',
]

export function isActiveOrder(order: Order): boolean {
  return order.status !== 'completed'
}

export function statusLabel(status: OrderStatus): string {
  switch (status) {
    case 'matching':
      return '正在匹配师傅'
    case 'accepted':
      return '师傅正在赶来'
    case 'inspecting':
      return '现场检测中'
    case 'quote_pending':
      return '报价待确认'
    case 'repairing':
      return '维修中'
    case 'awaiting_payment':
      return '待验收支付'
    case 'paid':
      return '已支付 · 待评价'
    case 'completed':
      return '已完成'
  }
}

export function statusTone(status: OrderStatus): 'green' | 'amber' | 'blue' | 'gray' {
  if (status === 'completed' || status === 'paid') return 'green'
  if (status === 'quote_pending' || status === 'awaiting_payment' || status === 'inspecting') return 'amber'
  if (status === 'matching' || status === 'accepted' || status === 'repairing') return 'blue'
  return 'gray'
}

export function compactDate(ts: number): string {
  const d = new Date(ts)
  return `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
}

export function formatDateTime(ts: number): string {
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(ts))
}

export function formatFullDate(ts: number): string {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(new Date(ts))
    .replaceAll('/', '-')
}

export function newOrder(
  skuId: SkuId,
  urgency: boolean,
  aiUsed: boolean,
  aiConfidence?: number,
  aiPresetId?: string,
  appointment?: string,
): Order {
  const now = Date.now()
  const suffix = String(Math.floor(100 + Math.random() * 900))
  return {
    id: `SM-${compactDate(now)}-${suffix}`,
    skuId,
    urgency,
    status: 'matching',
    createdAt: now,
    aiUsed,
    aiConfidence,
    aiPresetId,
    inspectionOnly: false,
    appointment,
  }
}

export const DEMO_USER = {
  name: '王先生',
  initial: 'W',
  phone: '138****8000',
  address: '科技园南区 A 座北门',
  vehicle: '通勤电自 · 48V20Ah',
  plate: '粤 B·D8***6',
  batteryHealth: 86,
}

export const DEMO_TECH = {
  name: '陈师傅',
  initial: '陈',
  rating: 4.9,
  completed: 67,
  orderCount: 1284,
  score: 96,
  years: 6,
  skills: '电池 / 电机 / 电路',
  distance: 0.8,
  cert: '低压电工证 · 电池维修认证',
  insurance: '责任险有效至 2027-06',
}

/** 可预约的上门时间；第一项为默认的尽快上门。 */
export const APPOINTMENTS = [
  '尽快上门',
  '30 分钟后',
  '1 小时后',
  '今天 18:30',
  '今天 20:00',
  '明天 09:00',
  '明天 11:00',
] as const

export interface NearbyTech {
  id: string
  name: string
  initial: string
  specialty: string
  rating: number
  served: number
  distance: number
  response: string
  credential: string
  insurance: string
  tone: 'green' | 'amber' | 'blue'
}

export const NEARBY_TECHS: NearbyTech[] = [
  {
    id: 'T01',
    name: '陈师傅',
    initial: '陈',
    specialty: '电池 / 电机专长',
    rating: 4.9,
    served: 1284,
    distance: 0.8,
    response: '8–15 分钟',
    credential: '低压电工证',
    insurance: '责任险有效',
    tone: 'green',
  },
  {
    id: 'T02',
    name: '李师傅',
    initial: '李',
    specialty: '轮胎 / 电路专长',
    rating: 4.8,
    served: 936,
    distance: 1.3,
    response: '10–18 分钟',
    credential: '电工证 · 电路认证',
    insurance: '责任险有效',
    tone: 'amber',
  },
  {
    id: 'T03',
    name: '周师傅',
    initial: '周',
    specialty: '控制器 / 刹车专长',
    rating: 4.9,
    served: 1102,
    distance: 1.9,
    response: '12–20 分钟',
    credential: '高级维修工认证',
    insurance: '责任险有效',
    tone: 'blue',
  },
]

export const TECH_LADDER = [
  { label: '前 10 单', rate: '0%', note: '新手免佣' },
  { label: '第 11–50 单', rate: '6%', note: '每单最低 ¥5' },
  { label: '第 51 单起', rate: '10%', note: '成熟期费率' },
]

export const BASE_TECH_STATS = {
  todayCount: 6,
  todayIncome: 368.4,
  available: 1240,
  pending: 680,
  withheld: 45,
  monthSettled: 2180,
}

export function warrantyDaysLeft(order: Order): number {
  if (order.inspectionOnly) return 0
  if (order.status !== 'completed') return 0
  const start = order.paidAt ?? order.createdAt
  const end = start + SKUS[order.skuId].warrantyDays * DAY
  return Math.max(0, Math.ceil((end - Date.now()) / DAY))
}

export function getOrderTotal(order: Order): number {
  if (order.paidTotal !== undefined) return order.paidTotal
  const quote = buildQuote(order.skuId, order.urgency)
  return order.inspectionOnly ? quote.inspectionOnlyTotal : quote.total
}

export interface TechSettlement {
  serviceBase: number
  platformFee: number
  urgentShare: number
  payout: number
  partsMargin: number
  platformUrgentShare: number
  platformRevenue: number
}

/** 用于演示当前已验收订单的师傅结算与平台收入。 */
export function techSettlement(order: Order): TechSettlement {
  const sku = SKUS[order.skuId]
  const urgentFee = order.urgency ? URGENT_FEE : 0
  if (order.inspectionOnly) {
    const serviceBase = CALLOUT_FEE + sku.inspectionFee
    const platformFee = roundMoney(Math.max(MIN_TECH_FEE, serviceBase * MATURE_TECH_RATE))
    return {
      serviceBase,
      platformFee,
      urgentShare: 0,
      payout: roundMoney(serviceBase - platformFee),
      partsMargin: 0,
      platformUrgentShare: 0,
      platformRevenue: platformFee,
    }
  }
  const partsPrice = sku.quotePartsPrice ?? sku.partsMax
  return {
    serviceBase: CALLOUT_FEE + sku.labor,
    platformFee: roundMoney(Math.max(MIN_TECH_FEE, (CALLOUT_FEE + sku.labor) * MATURE_TECH_RATE)),
    urgentShare: order.urgency ? TECH_URGENT_SHARE : 0,
    payout: roundMoney(CALLOUT_FEE + sku.labor - Math.max(MIN_TECH_FEE, (CALLOUT_FEE + sku.labor) * MATURE_TECH_RATE) + (order.urgency ? TECH_URGENT_SHARE : 0)),
    partsMargin: roundMoney(partsPrice * PARTS_MARGIN_RATE),
    platformUrgentShare: urgentFee ? PLATFORM_URGENT_SHARE : 0,
    platformRevenue: roundMoney(Math.max(MIN_TECH_FEE, (CALLOUT_FEE + sku.labor) * MATURE_TECH_RATE) + partsPrice * PARTS_MARGIN_RATE + (urgentFee ? PLATFORM_URGENT_SHARE : 0)),
  }
}

export interface Store {
  id: string
  name: string
  branch: string
  rating: number
  reviews: number
  distance: number
  tags: string[]
  from: string
  open: boolean
  tone: 'green' | 'amber' | 'blue'
}

export const STORES: Store[] = [
  {
    id: 'S01',
    name: '老张电动车维修中心',
    branch: '科技园店',
    rating: 4.9,
    reviews: 326,
    distance: 1.2,
    tags: ['补胎 ¥35 起', '电池换新', '免费胎压检测'],
    from: '补胎 + 胎压检测 ¥35 起',
    open: true,
    tone: 'green',
  },
  {
    id: 'S02',
    name: '科苑两轮养护站',
    branch: '深大店',
    rating: 4.8,
    reviews: 214,
    distance: 2.0,
    tags: ['电机专修', '控制器更换', '正品配件'],
    from: '电机检测 ¥40 起',
    open: true,
    tone: 'amber',
  },
  {
    id: 'S03',
    name: '南山一路修车铺',
    branch: '南头店',
    rating: 4.7,
    reviews: 158,
    distance: 3.4,
    tags: ['24 小时', '拖车转运', '刹车保养'],
    from: '刹车保养 ¥49 起',
    open: false,
    tone: 'blue',
  },
]

export const REVIEW_TAGS = ['准时到达', '专业负责', '价格透明', '配件正品', '沟通顺畅']

export function seedOrders(): Order[] {
  const now = Date.now()
  const firstTs = now - 6 * DAY
  const secondTs = now - 20 * DAY
  const tireQuote = buildQuote('T01', false)
  const circuitQuote = buildQuote('C01', false)
  return [
    {
      id: `SM-${compactDate(firstTs)}-108`,
      skuId: 'T01',
      urgency: false,
      status: 'completed',
      createdAt: firstTs,
      acceptedAt: firstTs + 3 * 60 * 1000,
      paidAt: firstTs + 70 * 60 * 1000,
      completedAt: firstTs + 80 * 60 * 1000,
      aiUsed: false,
      inspectionOnly: false,
      paymentMethod: 'wechat',
      oldPart: 'keep',
      rating: 5,
      reviewTags: ['准时到达', '价格透明'],
      reviewText: '师傅带了两种内胎，先报价再动手，十分钟弄好。',
      paidTotal: tireQuote.total,
    },
    {
      id: `SM-${compactDate(secondTs)}-073`,
      skuId: 'C01',
      urgency: false,
      status: 'completed',
      createdAt: secondTs,
      acceptedAt: secondTs + 4 * 60 * 1000,
      paidAt: secondTs + 55 * 60 * 1000,
      completedAt: secondTs + 65 * 60 * 1000,
      aiUsed: true,
      aiConfidence: 0.79,
      aiPresetId: 'circuit',
      inspectionOnly: false,
      paymentMethod: 'alipay',
      oldPart: 'recycle',
      rating: 4,
      reviewTags: ['专业负责', '价格透明'],
      reviewText: '',
      paidTotal: circuitQuote.total,
    },
  ]
}

export function loadOrders(): Order[] {
  try {
    const raw = localStorage.getItem('miaodaoxiu-orders-v1')
    if (!raw) return seedOrders()
    const parsed: unknown = JSON.parse(raw)
    if (Array.isArray(parsed)) return parsed as Order[]
  } catch {
    // 本地存储不可用时退回演示种子数据。
  }
  return seedOrders()
}
