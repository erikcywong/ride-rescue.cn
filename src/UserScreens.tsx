import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  ArrowRight,
  BadgeCheck,
  BatteryCharging,
  Bell,
  Bike,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleDot,
  Clock3,
  Cog,
  CreditCard,
  Disc3,
  FileText,
  Gauge,
  Image as ImageIcon,
  Info,
  Loader2,
  LockKeyhole,
  MapPin,
  MessageCircle,
  Mic,
  Navigation,
  Phone,
  PlugZap,
  ReceiptText,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Timer,
  TriangleAlert,
  Truck,
  UserRound,
  WalletCards,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import {
  AI_PRESETS,
  APPOINTMENTS,
  CALLOUT_FEE,
  DAY,
  DEMO_TECH,
  DEMO_USER,
  INSPECTION_FEE,
  NEARBY_TECHS,
  SKUS,
  SKU_LIST,
  STORES,
  URGENT_FEE,
  buildEstimate,
  buildQuote,
  formatDateTime,
  formatFullDate,
  formatMoney,
  formatWholeMoney,
  getOrderTotal,
  isActiveOrder,
  roundMoney,
  statusLabel,
  statusTone,
  warrantyDaysLeft,
  type AiPreset,
  type Order,
  type Quote,
  type SkuId,
} from './data'
import { pointFromEvent, type Draft, type MotionPoint, type Sheet, type UserScreen } from './types'
import { BrandMark, MiniMap, ProgressSteps, Sheet as BottomSheet, TopBar } from './ui'
import { FeedbackButton } from './Interactions'

const SKU_ICONS: Record<SkuId, LucideIcon> = {
  B01: BatteryCharging,
  T01: CircleDot,
  M01: Cog,
  C01: PlugZap,
  K01: Disc3,
  D01: Truck,
}

const SKU_TONES: Record<SkuId, string> = {
  B01: 'lime',
  T01: 'orange',
  M01: 'mint',
  C01: 'blue',
  K01: 'lavender',
  D01: 'sand',
}

export function SkuGlyph({ skuId, size = 22 }: { skuId: SkuId; size?: number }) {
  const Icon = SKU_ICONS[skuId]
  return (
    <span className={`sku-glyph tone-${SKU_TONES[skuId]}`}>
      <Icon size={size} strokeWidth={2.1} />
    </span>
  )
}

function mediaIcon(label: string): LucideIcon {
  if (label.includes('仪表')) return Gauge
  if (label.includes('电池')) return BatteryCharging
  if (label.includes('充电')) return PlugZap
  if (label.includes('电机') || label.includes('后轮')) return Cog
  if (label.includes('轮胎') || label.includes('气嘴')) return CircleDot
  return ImageIcon
}

export function MediaThumb({ label, index = 0 }: { label: string; index?: number }) {
  const Icon = mediaIcon(label)
  return (
    <div className={`media-thumb media-tone-${index % 4}`} role="img" aria-label={`示例素材：${label}`}>
      <div className="media-art" aria-hidden="true">
        <span className="media-line l1" />
        <span className="media-line l2" />
        <Icon size={25} strokeWidth={1.8} />
      </div>
      <span className="media-label">{label}</span>
    </div>
  )
}

export function QuoteBreakdown({
  quote,
  inspectionOnly = false,
  totalLabel,
}: {
  quote: Quote
  inspectionOnly?: boolean
  totalLabel?: string
}) {
  const sku = SKUS[quote.skuId]
  const total = inspectionOnly ? quote.inspectionOnlyTotal : quote.total
  if (inspectionOnly) {
    return (
      <div className="price-lines">
        <div className="price-row">
          <span>上门服务费</span>
          <b>¥{formatMoney(quote.callout)}</b>
        </div>
        {quote.inspection > 0 ? (
          <div className="price-row">
            <span>检测费</span>
            <b>¥{formatMoney(quote.inspection)}</b>
          </div>
        ) : null}
        <div className="price-total">
          <span>{totalLabel ?? '本次应付'}</span>
          <strong>
            <small>¥</small>
            {formatWholeMoney(total)}
          </strong>
        </div>
      </div>
    )
  }
  return (
    <div className="price-lines">
      <div className="price-row">
        <span>上门服务费</span>
        <b>¥{formatMoney(quote.callout)}</b>
      </div>
      {quote.inspection > 0 ? (
        <>
          <div className="price-row">
            <span>检测费</span>
            <b>¥{formatMoney(quote.inspection)}</b>
          </div>
          <div className="price-row is-discount">
            <span>检测费减免（确认维修）</span>
            <b>−¥{formatMoney(Math.abs(quote.inspectionWaived))}</b>
          </div>
        </>
      ) : null}
      {quote.labor > 0 ? (
        <div className="price-row">
          <span>维修工时费</span>
          <b>¥{formatMoney(quote.labor)}</b>
        </div>
      ) : null}
      <div className="price-row">
        <span>配件 · {sku.partName}</span>
        <b>¥{formatMoney(quote.partsPrice)}</b>
      </div>
      {quote.urgentFee > 0 ? (
        <div className="price-row">
          <span>加急调度费</span>
          <b>¥{formatMoney(quote.urgentFee)}</b>
        </div>
      ) : null}
      <div className="price-total">
        <span>{totalLabel ?? '合计'}</span>
        <strong>
          <small>¥</small>
          {formatWholeMoney(total)}
        </strong>
      </div>
    </div>
  )
}

function PageHeader({
  eyebrow,
  title,
  right,
}: {
  eyebrow: string
  title: string
  right?: ReactNode
}) {
  return (
    <header className="page-header">
      <div>
        <span className="page-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
      </div>
      {right}
    </header>
  )
}

function SectionTitle({
  title,
  hint,
  action,
}: {
  title: string
  hint?: string
  action?: ReactNode
}) {
  return (
    <div className="section-title">
      <div>
        <h2>{title}</h2>
        {hint ? <p>{hint}</p> : null}
      </div>
      {action}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 首页                                                                        */
/* -------------------------------------------------------------------------- */

const PRICE_PROMISES = [
  {
    id: '01',
    title: '先报价',
    short: '先看区间，再决定要不要修',
    detail: '说清故障后，先看到「确认维修」的参考区间；检测费 ¥15 在确认维修后全免，不维修才收 ¥44。',
    meta: '不先报价，不派单',
    icon: ReceiptText,
    tone: 'lime',
  },
  {
    id: '02',
    title: '不修只付 ¥44',
    short: '不维修，不收工时和配件费',
    detail: '师傅到场检测后，你可以选择只检测、不维修：只付上门 ¥29 + 检测 ¥15，配件不出库，不收工时费。',
    meta: '只检测不维修也明码标价',
    icon: ShieldCheck,
    tone: 'orange',
  },
  {
    id: '03',
    title: '超预估再确认',
    short: '超出上限，必须你点同意',
    detail: '现场报价高于预估上限时，师傅不能直接维修或出库，必须等你确认新报价。未确认的部分，不产生费用。',
    meta: '确认后才维修、才出库',
    icon: CheckCircle2,
    tone: 'mint',
  },
] as const

function PromiseDeck() {
  const [active, setActive] = useState(0)
  const openHeight = 170
  const closedHeight = 44
  const stackTop = 176
  const step = 49

  return (
    <div className="promise-deck" style={{ height: stackTop + step + closedHeight + 2 }}>
      {PRICE_PROMISES.map((item, index) => {
        const open = index === active
        const otherIndex = index < active ? index : index - 1
        const Icon = item.icon
        return (
          <button
            type="button"
            key={item.id}
            className={`promise-card tone-${item.tone} ${open ? 'is-open' : ''}`}
            style={{
              top: open ? 0 : stackTop + otherIndex * step,
              height: open ? openHeight : closedHeight,
              zIndex: open ? 5 : 4 - otherIndex,
            }}
            aria-expanded={open}
            onClick={() => setActive(index)}
          >
            <span className="promise-card-head">
              <span className="promise-card-index">{item.id}</span>
              <span className="promise-card-icon">
                <Icon size={16} strokeWidth={2.1} />
              </span>
              <span className="promise-card-title">{item.title}</span>
              {open ? (
                <span className="promise-open-chip">展开中</span>
              ) : (
                <span className="promise-card-open">
                  点开
                  <ChevronDown size={15} />
                </span>
              )}
            </span>
            <span className="promise-card-body" aria-hidden={!open}>
              <span className="promise-card-short">{item.short}</span>
              <span className="promise-card-detail">{item.detail}</span>
              <span className="promise-card-meta">
                <ShieldCheck size={13} /> {item.meta}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

function SnapTechRail({ notify }: { notify: (message: string) => void }) {
  const railRef = useRef<HTMLDivElement | null>(null)
  const [active, setActive] = useState(0)
  const rafRef = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current)
    },
    [],
  )

  const readActive = () => {
    const rail = railRef.current
    if (!rail) return
    const center = rail.scrollLeft + rail.clientWidth / 2
    let best = 0
    let bestDistance = Number.POSITIVE_INFINITY
    Array.from(rail.children).forEach((child, index) => {
      const el = child as HTMLElement
      const childCenter = el.offsetLeft + el.offsetWidth / 2
      const distance = Math.abs(childCenter - center)
      if (distance < bestDistance) {
        best = index
        bestDistance = distance
      }
    })
    setActive((previous) => (previous === best ? previous : best))
  }

  const handleScroll = () => {
    if (rafRef.current) return
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null
      readActive()
    })
  }

  const scrollToTech = (index: number) => {
    const rail = railRef.current
    const card = rail?.children.item(index) as HTMLElement | null
    if (!rail || !card) return
    rail.scrollTo({
      left: card.offsetLeft - (rail.clientWidth - card.offsetWidth) / 2,
      behavior: 'smooth',
    })
  }

  return (
    <>
      <SectionTitle
        title="附近认证师傅"
        hint="左右滑动，卡片自动吸附居中"
        action={
          <span className="snap-position">
            {String(active + 1).padStart(2, '0')} / {String(NEARBY_TECHS.length).padStart(2, '0')}
          </span>
        }
      />
      <div
        className="snap-rail"
        ref={railRef}
        onScroll={handleScroll}
        aria-label="附近认证师傅，横向滑动并自动吸附"
      >
        {NEARBY_TECHS.map((tech, index) => {
          const isActive = index === active
          return (
            <article
              key={tech.id}
              className={`snap-tech-card tone-${tech.tone} ${isActive ? 'is-active' : ''}`}
              aria-current={isActive ? 'true' : undefined}
            >
              <div className="snap-tech-top">
                <span className={`snap-tech-avatar tone-${tech.tone}`}>{tech.initial}</span>
                <div className="snap-tech-name">
                  <h3>{tech.name}</h3>
                  <p>{tech.specialty}</p>
                </div>
                <div className="snap-tech-rating">
                  <span>
                    <Star size={11} fill="currentColor" /> {tech.rating.toFixed(1)}
                  </span>
                  <small>{tech.served} 单</small>
                </div>
              </div>
              <div className="snap-tech-meta">
                <span>距你 {tech.distance} km</span>
                <span>响应约 {tech.response}</span>
                <span className="snap-online">
                  <span className="live-dot small" /> 可接单
                </span>
              </div>
              <div className="snap-proof">
                <svg className="snap-proof-line" viewBox="0 0 204 30" preserveAspectRatio="none" aria-hidden="true">
                  <path
                    className="snap-draw-line"
                    pathLength="1"
                    d="M12 10 C 46 1, 104 30, 162 17"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                  <path
                    className="snap-draw-arrow"
                    pathLength="1"
                    d="M153 11 L163 17 L152 22"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="snap-proof-side">
                  <BadgeCheck size={12} /> {tech.credential}
                </span>
                <span className="snap-proof-side right">
                  <ShieldCheck size={12} /> {tech.insurance}
                </span>
              </div>
              <button
                type="button"
                className="snap-tech-foot"
                onClick={() => notify(`${tech.name}：${tech.specialty}，${tech.credential}，${tech.insurance}。演示不改变派单。`)}
              >
                查看资质与保险 <ChevronRight size={14} />
              </button>
            </article>
          )
        })}
      </div>
      <div className="snap-dots" role="tablist" aria-label="切换附近认证师傅">
        {NEARBY_TECHS.map((tech, index) => (
          <button
            type="button"
            key={tech.id}
            role="tab"
            aria-selected={active === index}
            aria-label={`查看${tech.name}`}
            className={active === index ? 'is-active' : ''}
            onClick={() => scrollToTech(index)}
          >
            <span />
          </button>
        ))}
      </div>
    </>
  )
}

export function HomeScreen({
  onStartAi,
  onPickSku,
  notify,
}: {
  onStartAi: (origin?: MotionPoint) => void
  onPickSku: (skuId: SkuId, origin?: MotionPoint) => void
  notify: (message: string) => void
}) {
  return (
    <div className="screen home-screen">
      <header className="home-head">
        <button
          type="button"
          className="location-pill"
          onClick={() => notify('当前演示定位：深圳南山区 · 科技园')}
        >
          <MapPin size={15} />
          深圳 · 科技园
          <ChevronDown size={14} />
        </button>
        <button type="button" className="icon-button soft" aria-label="消息" onClick={() => notify('暂无新消息')}>
          <Bell size={19} />
          <span className="notif-dot" />
        </button>
      </header>

      <section className="home-hero">
        <div className="hero-deco" aria-hidden="true">
          <span className="hero-ring ring-one" />
          <span className="hero-ring ring-two" />
          <Wrench size={150} strokeWidth={0.9} />
        </div>
        <div className="hero-status">
          <span className="live-dot" />
          附近 8 位认证师傅在线
        </div>
        <h1>
          坏在路上？
          <br />
          <span>
            先诊断，<em>再报价。</em>
          </span>
        </h1>
        <p className="hero-sub">
          描述故障，师傅带件上门。
          <br />
          确认报价后才维修。
        </p>
        <button
          type="button"
          className="hero-ai-button"
          onClick={(event) => onStartAi(pointFromEvent(event))}
        >
          <span className="hero-ai-icon">
            <Sparkles size={20} />
          </span>
          <span className="hero-ai-copy">
            <strong>AI 智能预诊</strong>
            <small>说一句话，先看可能故障和参考价</small>
          </span>
          <span className="hero-ai-arrow">
            <ArrowRight size={19} />
          </span>
        </button>
        <div className="hero-foot">
          <span>
            <Clock3 size={13} />
            响应参考 12–18 分钟
          </span>
          <span className="hero-dynamic">动态预估</span>
        </div>
      </section>

      <section className="home-section">
        <SectionTitle title="常见故障" hint="不强制用 AI，也可以直接选" />
        <div className="category-grid">
          {SKU_LIST.map((sku) => {
            const estimate = buildEstimate(sku.id, false)
            return (
              <button
                type="button"
                className="category-card"
                key={sku.id}
                onClick={(event) => onPickSku(sku.id, pointFromEvent(event))}
              >
                <SkuGlyph skuId={sku.id} />
                <strong>{sku.shortName}</strong>
                <span>¥{estimate.totalMin} 起</span>
              </button>
            )
          })}
        </div>
      </section>

      <div className="safety-strip">
        <span className="safety-icon">
          <TriangleAlert size={17} />
        </span>
        <p>
          <strong>电池冒烟、发烫或有焦味？</strong>
          立即远离车辆并拨打 119，不要继续充电。
        </p>
      </div>

      <section className="home-section promise-section">
        <div className="promise-deck-head">
          <div>
            <span className="eyebrow-small">PRICE PROMISE</span>
            <h2>先报价，再动手</h2>
          </div>
          <span className="promise-hint">
            <span className="interaction-chip">叠卡</span>
            点一张 · 展开
          </span>
        </div>
        <PromiseDeck />
      </section>

      <section className="home-section snap-tech-section">
        <SnapTechRail notify={notify} />
      </section>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* AI 预诊                                                                      */
/* -------------------------------------------------------------------------- */

export function TriageScreen({
  onBack,
  onAnalyzed,
  onOpenManual,
  openSheet,
  notify,
}: {
  onBack: () => void
  onAnalyzed: (preset: AiPreset, origin?: MotionPoint) => void
  onOpenManual: () => void
  openSheet: (sheet: Sheet) => void
  notify: (message: string) => void
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [consent, setConsent] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const timerRef = useRef<number | null>(null)
  const preset = AI_PRESETS.find((item) => item.id === selectedId) ?? null

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    },
    [],
  )

  const start = (origin: MotionPoint) => {
    if (!preset || !consent || analyzing) return
    setAnalyzing(true)
    timerRef.current = window.setTimeout(() => {
      onAnalyzed(preset, origin)
    }, 1500)
  }

  if (analyzing) {
    return (
      <div className="screen triage-screen">
        <TopBar
          title="AI 智能预诊"
          eyebrow="Beta · 原型演示"
          onBack={onBack}
          right={<span className="beta-tag">分析中</span>}
        />
        <div className="ai-loading-card">
          <div className="ai-orb">
            <span className="orb-core">
              <Sparkles size={27} />
            </span>
            <span className="orb-ring ring-a" />
            <span className="orb-ring ring-b" />
          </div>
          <span className="eyebrow-small">ANALYZING</span>
          <h2>正在读你的描述…</h2>
          <p>{preset?.text}</p>
          <div className="ai-loading-steps">
            <span className="is-done">
              <Check size={13} /> 语音转写
            </span>
            <span>
              <Loader2 size={13} className="spin" /> 图片比对
            </span>
            <span>匹配故障类型</span>
          </div>
          <small>原型演示：结果由预设规则生成，不调用真实模型。</small>
        </div>
      </div>
    )
  }

  return (
    <div className="screen triage-screen">
      <TopBar
        title="AI 智能预诊"
        eyebrow="Beta · 先预诊，再决定"
        onBack={onBack}
        right={<span className="beta-tag">原型演示</span>}
      />
      <div className="screen-pad">
        <div className="triage-intro">
          <div className="triage-icon">
            <Sparkles size={21} />
          </div>
          <div>
            <h2>不确定哪里坏了？</h2>
            <p>选一句最像你现在的情况，AI 会给出可能的故障方向和参考价。</p>
          </div>
        </div>

        <div className="input-mode-row">
          <span>
            <Mic size={15} /> 语音描述
          </span>
          <span>
            <Camera size={15} /> 照片 / 视频
          </span>
          <span className="mode-note">示例输入</span>
        </div>

        <div className="preset-list" role="radiogroup" aria-label="选择最接近的故障描述">
          {AI_PRESETS.map((item) => {
            const active = selectedId === item.id
            return (
              <button
                type="button"
                key={item.id}
                role="radio"
                aria-checked={active}
                className={`preset-card ${active ? 'is-selected' : ''}`}
                onClick={() => setSelectedId(item.id)}
              >
                <span className="preset-radio">{active ? <Check size={12} /> : null}</span>
                <span className="preset-copy">
                  <strong>{item.chip}</strong>
                  <small>“{item.text}”</small>
                </span>
              </button>
            )
          })}
        </div>

        {preset ? (
          <div className="sample-media-card">
            <div className="sample-media-head">
              <span>
                <span className="live-dot small" />
                已载入示例素材
              </span>
              <small>语音 00:06 · {preset.mediaLabels.length} 张照片</small>
            </div>
            <div className="wave-row" aria-hidden="true">
              {Array.from({ length: 24 }).map((_, idx) => (
                <span key={idx} style={{ height: `${10 + ((idx * 7) % 15)}px` }} />
              ))}
              <span className="wave-caption">
                <Mic size={13} /> {preset.text}
              </span>
            </div>
            <div className="media-row">
              {preset.mediaLabels.map((label, index) => (
                <MediaThumb key={label} label={label} index={index} />
              ))}
            </div>
          </div>
        ) : (
          <div className="sample-placeholder">
            <ImageIcon size={19} />
            <span>选择后，这里会载入示例语音和照片素材</span>
          </div>
        )}

        <div className={`link-consent consent-line ${consent ? 'is-checked' : ''}`}>
          <label className="checkline link-consent-main">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
            />
            <span>
              我同意将本次语音、照片用于 AI 预诊，并在订单期间共享给接单师傅与平台复核；原始素材 7 天后删除。知悉 AI 结果仅供参考，以现场检测为准。
            </span>
          </label>
          <div className="link-consent-flow" aria-live="polite">
            <span className={`flow-pill source ${consent ? 'is-on' : ''}`}>
              <LockKeyhole size={12} /> 单独同意
            </span>
            <span className="flow-wire" aria-hidden="true">
              <i />
            </span>
            <span className={`flow-pill target ${consent ? 'is-on' : ''}`}>
              <Zap size={12} />
              {consent ? '已解锁 · 开始 AI 预诊' : '勾选后解锁 · 开始 AI 预诊'}
            </span>
          </div>
        </div>
        <button
          type="button"
          className="inline-info-link"
          onClick={() => openSheet({ type: 'policy', kind: 'privacy' })}
        >
          <LockKeyhole size={13} /> 查看数据授权说明
        </button>

        <div className="notice info-notice">
          <Info size={16} />
          <p>
            <strong>原型说明：</strong>
            这里用预设样例演示预诊流程，不调用真实模型，也不会上传你的素材。
          </p>
        </div>
        {preset?.skuId === 'B01' ? <p className="tiny-warning">若电池已经冒烟、发烫或有焦味，请先远离并拨打 119，不要继续充电。</p> : null}

        <button
          type="button"
          className={`primary-button ${consent && preset ? 'is-linked-ready' : ''}`}
          disabled={!preset || !consent}
          onClick={(event) => start(pointFromEvent(event))}
        >
          <Sparkles size={18} />
          开始 AI 预诊
          <ArrowRight size={18} />
        </button>
        <button type="button" className="text-button center" onClick={onOpenManual}>
          不想用 AI？手动选择故障
        </button>
        <button
          type="button"
          className="text-button center subtle"
          onClick={() => notify('示例：也可以按住麦克风，说出你的故障。')}
        >
          查看语音输入示例
        </button>
      </div>
    </div>
  )
}

export function AiResultScreen({
  preset,
  onBack,
  onContinue,
  onRetake,
  onChangeSku,
}: {
  preset: AiPreset
  onBack: () => void
  onContinue: (origin?: MotionPoint) => void
  onRetake: () => void
  onChangeSku: () => void
}) {
  const sku = SKUS[preset.skuId]
  const estimate = buildEstimate(preset.skuId, false)
  const confidence = Math.round(preset.confidence * 100)
  const ringStyle: CSSProperties = {
    background: `conic-gradient(var(--brand) ${confidence}%, var(--line) 0)`,
  }

  return (
    <div className="screen ai-result-screen">
      <TopBar
        title="AI 预诊结果"
        eyebrow="仅供参考 · 非诊断结论"
        onBack={onBack}
        right={<span className="beta-tag">AI 参考</span>}
      />
      <div className="screen-pad">
        <section className="ai-result-hero">
          <div className="confidence-ring" style={ringStyle} aria-label={`置信度 ${confidence}%`}>
            <div>
              <strong>{confidence}%</strong>
              <span>置信度</span>
            </div>
          </div>
          <div className="ai-result-copy">
            <span className="eyebrow-small">初步判断</span>
            <h2>{sku.name}</h2>
            <p>较可能是{sku.causes[0]}，也不排除其他原因。</p>
          </div>
        </section>

        <div className="result-transcript">
          <span className="result-transcript-icon">
            <Mic size={15} />
          </span>
          <div>
            <small>你的描述 · 语音转写</small>
            <p>“{preset.text}”</p>
          </div>
        </div>

        <SectionTitle title="可能的原因" hint="现场检测后才能确定" />
        <ul className="cause-list">
          {sku.causes.map((cause, index) => (
            <li key={cause}>
              <span>{index + 1}</span>
              {cause}
            </li>
          ))}
        </ul>

        <div className="ai-price-card">
          <div className="ai-price-head">
            <div>
              <span className="eyebrow-small">若确认维修</span>
              <h3>参考费用区间</h3>
            </div>
            <div className="ai-price-range">
              <small>¥</small>
              {estimate.totalMin}–{estimate.totalMax}
            </div>
          </div>
          <div className="ai-price-formula">
            <span>上门 ¥{CALLOUT_FEE}</span>
            <i>+</i>
            <span>工时 ¥{sku.labor}</span>
            <i>+</i>
            <span>
              配件 ¥{sku.partsMin}–{sku.partsMax}
            </span>
            {sku.inspectionFee > 0 ? (
              <>
                <i>+</i>
                <span className="is-free">检测 ¥{sku.inspectionFee}（维修改免）</span>
              </>
            ) : null}
          </div>
          <div className="ai-price-foot">
            <span>
              <ShieldCheck size={14} /> 维修成立才收工时与配件
            </span>
            <span>只检测不修：¥{estimate.noRepairTotal}</span>
          </div>
        </div>

        <div className="notice amber-notice">
          <ShieldCheck size={16} />
          <p>
            <strong>这是参考区间，不是最终价。</strong>
            现场检测后师傅会给出确定报价；高于上限需要你再次确认，未确认不维修。
          </p>
        </div>

        <div className="evidence-row">
          {preset.mediaLabels.map((label, index) => (
            <MediaThumb key={label} label={label} index={index} />
          ))}
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={(event) => onContinue(pointFromEvent(event))}
        >
          按此参考，呼叫附近师傅
          <ArrowRight size={18} />
        </button>
        <div className="two-text-actions">
          <button type="button" className="text-button" onClick={onRetake}>
            重新描述
          </button>
          <button type="button" className="text-button" onClick={onChangeSku}>
            手动更换故障类型
          </button>
        </div>
        <p className="center-footnote">
          <Sparkles size={12} /> AI 预诊免费提供，原始素材 7 天内自动删除。
        </p>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 下单                                                                        */
/* -------------------------------------------------------------------------- */

export function CreateScreen({
  draft,
  onBack,
  onChangeSku,
  onCreate,
  openSheet,
  notify,
}: {
  draft: Draft
  onBack: () => void
  onChangeSku: () => void
  onCreate: (urgent: boolean, appointment: string, origin?: MotionPoint) => void
  openSheet: (sheet: Sheet) => void
  notify: (message: string) => void
}) {
  const sku = SKUS[draft.skuId]
  const [urgent, setUrgent] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const estimate = buildEstimate(draft.skuId, urgent)
  const serviceWord = draft.skuId === 'D01' ? '调度服务费' : '上门服务费'
  const appointment = draft.appointment ?? APPOINTMENTS[0]

  return (
    <div className="screen create-screen">
      <TopBar title="发布维修需求" eyebrow="先预估 · 后确认" onBack={onBack} />
      <div className="screen-pad">
        <div className="selected-sku-card">
          <SkuGlyph skuId={sku.id} size={24} />
          <div className="selected-sku-copy">
            <span className="tiny-label">已选故障</span>
            <h2>{sku.name}</h2>
            <p>{sku.blurb}</p>
          </div>
          <button type="button" className="mini-button" onClick={onChangeSku}>
            更换
          </button>
        </div>
        <div className="draft-note">
          {draft.aiUsed ? (
            <>
              <Sparkles size={13} />
              AI 预诊推荐，置信度 {Math.round((draft.aiConfidence ?? 0) * 100)}% · 可随时更换
            </>
          ) : (
            <>
              <Check size={13} />
              已按你选择的故障类型预填
            </>
          )}
        </div>

        <SectionTitle title="车与位置" />
        <div className="info-card location-card">
          <div className="info-row">
            <span className="info-icon">
              <Bike size={18} />
            </span>
            <div>
              <small>车辆</small>
              <strong>
                {DEMO_USER.vehicle} · {DEMO_USER.plate}
              </strong>
            </div>
          </div>
          <div className="divider" />
          <button
            type="button"
            className="info-row info-row-button"
            onClick={() => notify('原型已预填常用车辆与地址。')}
          >
            <span className="info-icon">
              <MapPin size={18} />
            </span>
            <div>
              <small>上门地址</small>
              <strong>
                {DEMO_USER.address} · {DEMO_USER.name} {DEMO_USER.phone}
              </strong>
            </div>
            <ChevronRight size={16} className="muted-chevron" />
          </button>
          <div className="divider" />
          <button
            type="button"
            className="info-row info-row-button appointment-row"
            onClick={() => openSheet({ type: 'time' })}
          >
            <span className="info-icon">
              <Clock3 size={18} />
            </span>
            <div>
              <small>上门时间 · 点此更改</small>
              <strong>{appointment === '尽快上门' ? '尽快上门 · 约 12–18 分钟' : appointment}</strong>
            </div>
            <span className="appointment-change">更改</span>
            <ChevronRight size={16} className="muted-chevron" />
          </button>
        </div>

        <SectionTitle title="服务类型" />
        <div className="segmented" role="group" aria-label="服务类型">
          <button
            type="button"
            className={!urgent ? 'is-active' : ''}
            aria-pressed={!urgent}
            onClick={() => setUrgent(false)}
          >
            <span>普通调度</span>
            <small>按顺序派单</small>
          </button>
          <button
            type="button"
            className={urgent ? 'is-active' : ''}
            aria-pressed={urgent}
            onClick={() => setUrgent(true)}
          >
            <span>
              加急调度 <b>+¥{URGENT_FEE}</b>
            </span>
            <small>优先匹配附近师傅</small>
          </button>
        </div>
        {urgent ? (
          <p className="segmented-note">
            加急是优先调度，不承诺到达分钟数。加急费 ¥{URGENT_FEE}：师傅 ¥4 / 平台调度 ¥6，不计入技术服务费基数。
          </p>
        ) : null}

        <div className="estimate-card">
          <div className="estimate-head">
            <div>
              <span className="eyebrow-small">确认维修时</span>
              <h3>预估费用</h3>
            </div>
            <span className="estimate-badge">参考区间 · 非最终价</span>
          </div>
          <div className="price-lines">
            <div className="price-row">
              <span>{serviceWord}</span>
              <b>¥{CALLOUT_FEE}</b>
            </div>
            {sku.labor > 0 ? (
              <div className="price-row">
                <span>维修工时费</span>
                <b>¥{sku.labor}</b>
              </div>
            ) : null}
            <div className="price-row">
              <span>
                配件预估 · {sku.partName}
              </span>
              <b>
                ¥{sku.partsMin}–{sku.partsMax}
              </b>
            </div>
            {urgent ? (
              <div className="price-row">
                <span>加急调度费</span>
                <b>¥{URGENT_FEE}</b>
              </div>
            ) : null}
            <div className="price-total range-total">
              <span>确认维修预估合计</span>
              <strong>
                <small>¥</small>
                {estimate.totalMin}–{estimate.totalMax}
              </strong>
            </div>
          </div>
          <div className="estimate-footnotes">
            {sku.inspectionFee > 0 ? (
              <p>
                <Check size={14} /> 检测费 ¥{sku.inspectionFee}，确认维修后全额减免；只检测不修仅付 ¥{estimate.noRepairTotal}。
              </p>
            ) : (
              <p>
                <Check size={14} /> {sku.id === 'D01' ? '拖车按 5 公里内起步价预估，超出里程上车前确认。' : '以现场检测后的确认报价为准。'}
              </p>
            )}
            <p>
              <ShieldCheck size={14} /> 现场报价超过上限的部分，必须经你确认才会维修。
            </p>
          </div>
        </div>

        <div className={`consent-linkage ${agreed ? 'is-checked' : ''}`}>
          <div className="consent-block">
            <input
              id="order-consent"
              type="checkbox"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
            />
            <div>
              <label htmlFor="order-consent">
                我已阅读并同意，并授权为派单与上门服务使用当前位置与联系方式。
              </label>
              <div className="consent-links">
                <button type="button" onClick={() => openSheet({ type: 'policy', kind: 'service' })}>
                  《服务协议》
                </button>
                <button type="button" onClick={() => openSheet({ type: 'policy', kind: 'cancel' })}>
                  《取消规则》
                </button>
                <button type="button" onClick={() => openSheet({ type: 'policy', kind: 'privacy' })}>
                  《隐私政策》
                </button>
              </div>
            </div>
          </div>
          <div className="link-consent-flow consent-flow" aria-live="polite">
            <span className={`flow-pill source ${agreed ? 'is-on' : ''}`}>
              <Check size={12} /> 同意三项规则
            </span>
            <span className="flow-wire" aria-hidden="true">
              <i />
            </span>
            <span className={`flow-pill target ${agreed ? 'is-on' : ''}`}>
              <Zap size={12} />
              {agreed ? '已解锁 · 发布需求' : '勾选后解锁 · 发布需求'}
            </span>
          </div>
        </div>

        <FeedbackButton
          className={`primary-button ${agreed ? 'is-linked-ready' : ''}`}
          disabled={!agreed}
          successLabel="已发布，正在匹配"
          loadingLabel="正在发布…"
          onClick={(origin) => onCreate(urgent, appointment, origin)}
        >
          <Zap size={18} />
          发布需求 · 呼叫附近师傅
        </FeedbackButton>
        <p className="center-footnote">发出后由附近认证师傅接单，演示环境会自动匹配陈师傅。</p>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 订单列表                                                                    */
/* -------------------------------------------------------------------------- */

function orderAmount(order: Order): { text: string; prefix?: string } {
  if (['matching', 'accepted', 'inspecting'].includes(order.status)) {
    const estimate = buildEstimate(order.skuId, order.urgency)
    return { text: `${estimate.totalMin}–${estimate.totalMax}`, prefix: '预估 ¥' }
  }
  return { text: formatWholeMoney(getOrderTotal(order)), prefix: '¥' }
}

function OrderCard({ order, onOpen }: { order: Order; onOpen: (id: string) => void }) {
  const sku = SKUS[order.skuId]
  const amount = orderAmount(order)
  return (
    <button type="button" className="order-list-card" onClick={() => onOpen(order.id)}>
      <div className="order-card-top">
        <span className="order-number">#{order.id}</span>
        <span className={`status-pill tone-${statusTone(order.status)}`}>{statusLabel(order.status)}</span>
      </div>
      <div className="order-card-main">
        <SkuGlyph skuId={order.skuId} size={21} />
        <div className="order-card-copy">
          <strong>{sku.shortName}</strong>
          <small>
            {sku.name} · {formatDateTime(order.createdAt)}
          </small>
        </div>
        <div className={`order-amount ${order.status === 'paid' || order.status === 'completed' ? '' : 'is-estimate'}`}>
          <small>{amount.prefix}</small>
          {amount.text}
        </div>
      </div>
      <div className="order-card-bottom">
        <div className="order-tags">
          {order.urgency ? <span className="micro-tag urgent">加急</span> : null}
          {order.aiUsed ? <span className="micro-tag">AI 预诊</span> : null}
          {order.status === 'completed' && !order.inspectionOnly && warrantyDaysLeft(order) > 0 ? (
            <span className="micro-tag">质保中</span>
          ) : null}
        </div>
        <span className="order-link">
          {order.status === 'completed' ? '查看凭证' : order.status === 'paid' ? '去评价' : '查看进度'}
          <ChevronRight size={15} />
        </span>
      </div>
    </button>
  )
}

export function OrdersScreen({
  orders,
  onOpenOrder,
  onGoHome,
}: {
  orders: Order[]
  onOpenOrder: (id: string) => void
  onGoHome: () => void
}) {
  const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all')
  const active = orders.filter(isActiveOrder)
  const completed = orders.filter((order) => !isActiveOrder(order))
  const shown = filter === 'active' ? active : filter === 'done' ? completed : orders

  return (
    <div className="screen orders-screen">
      <PageHeader
        eyebrow="MY ORDERS"
        title="我的订单"
        right={<span className="header-count">{orders.length} 单</span>}
      />
      <div className="screen-pad no-top-pad">
        <div className="filter-tabs" role="tablist" aria-label="订单筛选">
          {(
            [
              ['all', '全部'],
              ['active', `进行中${active.length ? ` ${active.length}` : ''}`],
              ['done', '已完成'],
            ] as const
          ).map(([id, label]) => (
            <button
              type="button"
              key={id}
              role="tab"
              aria-selected={filter === id}
              className={filter === id ? 'is-active' : ''}
              onClick={() => setFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>

        {filter === 'all' && active.length === 0 ? (
          <div className="mini-empty-banner">
            <ShieldCheck size={18} />
            <p>没有进行中的订单。车辆有状况？先预诊，再决定。</p>
            <button type="button" onClick={onGoHome}>
              去首页
            </button>
          </div>
        ) : null}

        {shown.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">
              <Wrench size={26} />
            </span>
            <h2>{filter === 'active' ? '没有进行中的订单' : '这里还没有订单'}</h2>
            <p>需要上门维修时，从首页描述故障，先看参考价。</p>
            <button type="button" className="secondary-button" onClick={onGoHome}>
              去首页看看
            </button>
          </div>
        ) : (
          <div className="order-list">
            {shown.map((order) => (
              <OrderCard key={order.id} order={order} onOpen={onOpenOrder} />
            ))}
          </div>
        )}

        <div className="list-footnote">
          <ShieldCheck size={14} />
          所有订单均保留报价、支付与质保记录；售后可随时申请平台介入。
        </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 订单流程                                                                    */
/* -------------------------------------------------------------------------- */

function TechContactCard({ notify }: { notify: (message: string) => void }) {
  const actions: { label: string; icon: LucideIcon; message: string }[] = [
    { label: '消息', icon: MessageCircle, message: '演示：已打开与陈师傅的订单会话。' },
    { label: '虚拟号', icon: Phone, message: '演示：将使用虚拟号联系双方，号码不外泄。' },
    { label: '分享进度', icon: Share2, message: '演示：已生成仅查看进度、不含手机号的分享链接。' },
  ]
  return (
    <div className="tech-card">
      <div className="tech-card-main">
        <div className="avatar avatar-green">陈</div>
        <div className="tech-copy">
          <div className="tech-name-row">
            <h3>陈师傅</h3>
            <span className="verified-inline">
              <BadgeCheck size={14} /> 已认证
            </span>
          </div>
          <p>
            <Star size={12} fill="currentColor" /> {DEMO_TECH.rating} · 已服务 {DEMO_TECH.orderCount} 单 · {DEMO_TECH.skills}
          </p>
          <small>{DEMO_TECH.cert} · {DEMO_TECH.insurance}</small>
        </div>
      </div>
      <div className="tech-actions">
        {actions.map((item) => {
          const Icon = item.icon
          return (
            <button type="button" key={item.label} onClick={() => notify(item.message)}>
              <Icon size={17} />
              {item.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function DemoAction({
  label,
  onClick,
  note,
}: {
  label: string
  onClick: (origin: MotionPoint) => void
  note?: string
}) {
  return (
    <div className="demo-action">
      <div className="demo-action-head">
        <span className="demo-flag">原型演示</span>
        {note ? <span>{note}</span> : null}
      </div>
      <button
        type="button"
        className="secondary-button full-width"
        onClick={(event) => onClick(pointFromEvent(event))}
      >
        {label}
        <ArrowRight size={17} />
      </button>
    </div>
  )
}

function OrderProgress({ status }: { status: Order['status'] }) {
  const labels = ['已下单', '已接单', '到达检测', '确认报价', '维修验收']
  const indexByStatus: Record<Order['status'], number> = {
    matching: 0,
    accepted: 1,
    inspecting: 2,
    quote_pending: 3,
    repairing: 4,
    awaiting_payment: 4,
    paid: 4,
    completed: 4,
  }
  return <ProgressSteps labels={labels} current={indexByStatus[status]} />
}

function Stars({
  value,
  onChange,
  size = 28,
}: {
  value: number
  onChange?: (value: number) => void
  size?: number
}) {
  return (
    <div className={`stars ${onChange ? 'is-input' : ''}`} aria-label={`${value} 星`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const Icon = Star
        return onChange ? (
          <button
            type="button"
            key={n}
            className={n <= value ? 'is-on' : ''}
            aria-label={`${n} 星`}
            aria-pressed={value === n}
            onClick={() => onChange(n)}
          >
            <Icon size={size} fill={n <= value ? 'currentColor' : 'none'} />
          </button>
        ) : (
          <span key={n} className={n <= value ? 'is-on' : ''}>
            <Icon size={size} fill={n <= value ? 'currentColor' : 'none'} />
          </span>
        )
      })}
    </div>
  )
}

function partsCode(order: Order): string {
  const sku = SKUS[order.skuId]
  const code = sku.id === 'B01' ? 'LI-4820-2601' : `${sku.id}-${String(order.createdAt).slice(-4)}`
  return code
}

function PaymentView({
  order,
  onBack,
  onUpdate,
  notify,
  openSheet,
}: {
  order: Order
  onBack: () => void
  onUpdate: (patch: Partial<Order>, origin?: MotionPoint) => void
  notify: (message: string) => void
  openSheet: (sheet: Sheet) => void
}) {
  const quote = buildQuote(order.skuId, order.urgency)
  const sku = SKUS[order.skuId]
  const [oldPart, setOldPart] = useState<'recycle' | 'keep'>(order.oldPart ?? 'recycle')
  const [method, setMethod] = useState<'wechat' | 'alipay'>(order.paymentMethod ?? 'wechat')
  const total = order.inspectionOnly ? quote.inspectionOnlyTotal : quote.total
  const repair = !order.inspectionOnly

  const pay = (origin: MotionPoint) => {
    onUpdate(
      {
        status: 'paid',
        paidAt: Date.now(),
        paymentMethod: method,
        oldPart: repair ? oldPart : undefined,
        paidTotal: total,
      },
      origin,
    )
    notify(`支付成功 ¥${formatWholeMoney(total)}（演示），电子质保已生成。`)
  }

  return (
    <>
      <TopBar
        title={repair ? '验收并支付' : '仅检测费用'}
        eyebrow={repair ? '核对明细后再付款' : '未确认维修'}
        onBack={onBack}
        right={<span className="status-pill tone-amber">待验收</span>}
      />
      <div className="screen-pad">
        <div className="payment-success-preview">
          <div className="payment-hero-icon">
            <ShieldCheck size={25} />
          </div>
          <div>
            <h2>{repair ? '维修已完成，请验收' : '本次仅做检测'}</h2>
            <p>
              {repair
                ? '请核对费用、配件与旧件。确认无误后再支付，款项由平台担保。'
                : '未确认维修，不收工时费与配件费。支付后可申请电子凭证。'}
            </p>
          </div>
        </div>

        {repair && quote.overage > 0 ? (
          <div className="notice green-notice compact-notice">
            <CheckCircle2 size={16} />
            <p>
              实付与已确认报价一致：超出预估上限的 ¥{quote.overage} 已由你在确认报价时同意，本次不会重复收费。
            </p>
          </div>
        ) : null}

        <div className="bill-card">
          <div className="bill-head">
            <div>
              <span className="eyebrow-small">本次账单</span>
              <h3>{sku.shortName}</h3>
            </div>
            <span className="bill-order-id">#{order.id}</span>
          </div>
          <QuoteBreakdown quote={quote} inspectionOnly={!repair} totalLabel="应付合计" />
        </div>

        {repair ? (
          <div className="parts-card">
            <div className="parts-card-head">
              <div>
                <span className="eyebrow-small">配件与质保</span>
                <h3>{sku.partName}</h3>
              </div>
              <span className="warranty-chip">{sku.warrantyDays} 天质保</span>
            </div>
            <div className="parts-meta-grid">
              <div>
                <small>新件条码</small>
                <strong>{partsCode(order)}</strong>
              </div>
              <div>
                <small>供货</small>
                <strong>秒到修供应链</strong>
              </div>
              <div>
                <small>电子质保</small>
                <strong>支付后自动生成</strong>
              </div>
            </div>
            <p className="parts-note">配件平台直供，师傅不垫资、不参与配件差价；配件毛利用于覆盖仓储、质保与履约。</p>
          </div>
        ) : null}

        {repair && order.skuId === 'B01' ? (
          <div className="old-part-block">
            <div className="old-part-title">
              <span>旧件处置</span>
              <small>请选择旧电池的归属</small>
            </div>
            <div className="segmented compact">
              <button
                type="button"
                className={oldPart === 'recycle' ? 'is-active' : ''}
                onClick={() => setOldPart('recycle')}
              >
                平台回收
              </button>
              <button
                type="button"
                className={oldPart === 'keep' ? 'is-active' : ''}
                onClick={() => setOldPart('keep')}
              >
                我自己带走
              </button>
            </div>
          </div>
        ) : null}

        <div className="pay-block">
          <div className="old-part-title">
            <span>支付方式</span>
            <small>演示环境，不会真实扣款</small>
          </div>
          <div className="pay-methods" role="radiogroup" aria-label="支付方式">
            <button
              type="button"
              role="radio"
              aria-checked={method === 'wechat'}
              className={method === 'wechat' ? 'is-active' : ''}
              onClick={() => setMethod('wechat')}
            >
              <span className="pay-logo wechat">
                <MessageCircle size={18} />
              </span>
              <span>
                <strong>微信支付</strong>
                <small>推荐</small>
              </span>
              <span className="radio-dot">{method === 'wechat' ? <Check size={12} /> : null}</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={method === 'alipay'}
              className={method === 'alipay' ? 'is-active' : ''}
              onClick={() => setMethod('alipay')}
            >
              <span className="pay-logo alipay">
                <WalletCards size={18} />
              </span>
              <span>
                <strong>支付宝</strong>
                <small>原路退款</small>
              </span>
              <span className="radio-dot">{method === 'alipay' ? <Check size={12} /> : null}</span>
            </button>
          </div>
        </div>

        <div className="payment-notice">
          <LockKeyhole size={14} />
          <span>费用有疑问？先不要支付，可申请平台介入或售后。平台 24 小时内响应。</span>
        </div>
        <FeedbackButton
          className="primary-button pay-button"
          successLabel="支付成功"
          loadingLabel="正在确认支付…"
          onClick={pay}
        >
          <CreditCard size={18} />
          确认并支付 ¥{formatWholeMoney(total)}
        </FeedbackButton>
        <div className="two-text-actions payment-links">
          <button type="button" className="text-button" onClick={() => openSheet({ type: 'dispute', orderId: order.id })}>
            费用异议 / 平台介入
          </button>
          <button type="button" className="text-button" onClick={() => notify('演示：电子发票将在支付后 7 个工作日内开具。')}>
            开发票
          </button>
        </div>
      </div>
    </>
  )
}

function ReviewView({
  order,
  onBack,
  onUpdate,
  notify,
}: {
  order: Order
  onBack: () => void
  onUpdate: (patch: Partial<Order>, origin?: MotionPoint) => void
  notify: (message: string) => void
}) {
  const sku = SKUS[order.skuId]
  const [rating, setRating] = useState(0)
  const [tags, setTags] = useState<string[]>([])
  const [text, setText] = useState('')
  const total = getOrderTotal(order)
  const submit = (origin: MotionPoint) => {
    if (rating === 0) return
    onUpdate(
      { status: 'completed', completedAt: Date.now(), rating, reviewTags: tags, reviewText: text.trim() },
      origin,
    )
    notify('评价已提交，感谢你的反馈。')
  }
  const skip = (origin?: MotionPoint) => {
    onUpdate({ status: 'completed', completedAt: Date.now() }, origin)
    notify('已跳过评价，可继续查看订单凭证。')
  }

  return (
    <>
      <TopBar title="服务评价" eyebrow="支付完成 · 评价独立" onBack={onBack} />
      <div className="screen-pad">
        <section className="review-hero">
          <div className="review-check">
            <Check size={25} />
          </div>
          <div>
            <span className="eyebrow-small">PAYMENT SUCCESS</span>
            <h2>支付成功 ¥{formatWholeMoney(total)}</h2>
            <p>
              {order.inspectionOnly
                ? '本次仅检测、未维修。评价独立于支付，不影响你的售后权利。'
                : `${sku.shortName}已完成。评价独立于支付，不影响质保和售后权利。`}
            </p>
          </div>
        </section>

        <section className="review-card">
          <div className="review-title-row">
            <div>
              <h3>为陈师傅的服务评分</h3>
              <p>你的真实反馈会帮助其他车主。</p>
            </div>
            <span className="required-chip">必选</span>
          </div>
          <div className="review-stars-wrap">
            <Stars value={rating} onChange={setRating} size={32} />
            <span>{rating === 0 ? '请点选星级' : rating === 5 ? '非常满意' : rating >= 4 ? '满意' : rating >= 3 ? '一般' : '有待改进'}</span>
          </div>
          <div className="review-tags">
            {['准时到达', '专业负责', '价格透明', '配件正品', '沟通顺畅'].map((tag) => {
              const on = tags.includes(tag)
              return (
                <button
                  type="button"
                  key={tag}
                  className={on ? 'is-active' : ''}
                  aria-pressed={on}
                  onClick={() => setTags((prev) => (on ? prev.filter((item) => item !== tag) : [...prev, tag]))}
                >
                  {on ? <Check size={13} /> : null}
                  {tag}
                </button>
              )
            })}
          </div>
          <textarea
            className="review-textarea"
            placeholder="说点什么，帮助其他车主做选择（选填）"
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={200}
          />
          <div className="textarea-count">{text.length}/200</div>
        </section>

        <FeedbackButton
          className="primary-button"
          disabled={rating === 0}
          successLabel="评价已提交"
          loadingLabel="正在提交评价…"
          onClick={submit}
        >
          {rating === 0 ? '先选择星级再提交' : '提交评价'}
        </FeedbackButton>
        <button
          type="button"
          className="text-button center"
          onClick={(event) => skip(pointFromEvent(event))}
        >
          跳过评价，直接查看订单凭证
        </button>
        <p className="center-footnote">
          {order.inspectionOnly
            ? '评价不会影响你的售后申请与平台介入权利。'
            : `评价不会影响你的 ${sku.warrantyDays} 天电子质保与售后申请。`}
        </p>
      </div>
    </>
  )
}

function ReceiptView({
  order,
  onBack,
  onHome,
  notify,
  openSheet,
}: {
  order: Order
  onBack: () => void
  onHome: () => void
  notify: (message: string) => void
  openSheet: (sheet: Sheet) => void
}) {
  const sku = SKUS[order.skuId]
  const quote = buildQuote(order.skuId, order.urgency)
  const total = getOrderTotal(order)
  const daysLeft = warrantyDaysLeft(order)
  const repair = !order.inspectionOnly
  const paidAt = order.paidAt ?? order.createdAt
  const warrantyEnd = paidAt + sku.warrantyDays * DAY

  return (
    <>
      <TopBar title="订单凭证" eyebrow="电子凭证 · 可随时查看" onBack={onBack} />
      <div className="screen-pad">
        <section className="receipt-hero">
          <div className="receipt-check">
            <CheckCircle2 size={30} />
          </div>
          <span className="eyebrow-small">{repair ? 'SERVICE COMPLETED' : 'INSPECTION COMPLETED'}</span>
          <h2>{repair ? '维修已完成' : '检测已完成'}</h2>
          <p>实付 ¥{formatWholeMoney(total)} · {formatDateTime(paidAt)}</p>
        </section>

        <div className="bill-card">
          <div className="bill-head">
            <div>
              <span className="eyebrow-small">费用明细</span>
              <h3>{sku.shortName}</h3>
            </div>
            <span className="bill-order-id">#{order.id}</span>
          </div>
          <QuoteBreakdown quote={quote} inspectionOnly={!repair} totalLabel="实付合计" />
        </div>

        {repair && sku.warrantyDays > 0 ? (
          <div className="warranty-card">
            <div className="warranty-card-top">
              <div>
                <span className="eyebrow-small">E-WARRANTY</span>
                <h3>电子质保凭证</h3>
              </div>
              <span className="warranty-days">
                <strong>{daysLeft}</strong>
                <small>天剩余</small>
              </span>
            </div>
            <div className="warranty-card-grid">
              <div>
                <small>质保范围</small>
                <strong>{sku.partName}</strong>
              </div>
              <div>
                <small>有效期至</small>
                <strong>{formatFullDate(warrantyEnd)}</strong>
              </div>
              <div>
                <small>配件条码</small>
                <strong>{partsCode(order)}</strong>
              </div>
            </div>
            <div className="warranty-foot">
              <ShieldCheck size={15} />
              <span>质保期内出现同类配件故障，可申请免费复检或更换。</span>
            </div>
          </div>
        ) : (
          <div className="notice info-notice compact-notice">
            <Info size={16} />
            <p>{repair ? '本次服务不含配件质保，如有疑问可联系平台。' : '本次仅做检测，未更换配件，不含配件质保。'}</p>
          </div>
        )}

        <div className="receipt-options">
          <div className="receipt-option-row">
            <span>支付方式</span>
            <strong>{order.paymentMethod === 'alipay' ? '支付宝' : '微信支付'}</strong>
          </div>
          {repair ? (
            <div className="receipt-option-row">
              <span>旧件处置</span>
              <strong>{order.oldPart === 'keep' ? '车主自行带走' : order.oldPart === 'recycle' ? '平台回收' : '—'}</strong>
            </div>
          ) : null}
          <div className="receipt-option-row">
            <span>服务评价</span>
            <strong>{order.rating ? `${order.rating} 星` : '未评价'}</strong>
          </div>
        </div>

        {order.reviewText ? (
          <div className="review-quote">
            <span>“</span>
            <p>{order.reviewText}</p>
          </div>
        ) : null}

        <div className="receipt-actions">
          <button
            type="button"
            className="secondary-button full-width"
            onClick={() => openSheet({ type: 'dispute', orderId: order.id })}
          >
            <ShieldCheck size={17} />
            申请售后 / 平台介入
          </button>
          <div className="two-text-actions">
            <button type="button" className="text-button" onClick={() => notify('演示：开票申请已记录，电子发票将发送至预留邮箱。')}>
              申请电子发票
            </button>
            <button type="button" className="text-button" onClick={() => notify('已复制订单号，可用于客服查询。')}>
              复制订单号
            </button>
          </div>
        </div>
        <button type="button" className="primary-button" onClick={onHome}>
          返回首页
        </button>
      </div>
    </>
  )
}

export function OrderFlowScreen({
  order,
  onBack,
  onHome,
  onUpdate,
  notify,
  openSheet,
}: {
  order: Order
  onBack: () => void
  onHome: () => void
  onUpdate: (patch: Partial<Order>, origin?: MotionPoint) => void
  notify: (message: string) => void
  openSheet: (sheet: Sheet) => void
}) {
  const sku = SKUS[order.skuId]
  const quote = buildQuote(order.skuId, order.urgency)
  const estimate = buildEstimate(order.skuId, order.urgency)
  const appointment = order.appointment ?? '尽快上门'
  const scheduled = appointment !== '尽快上门'
  const [confirmInspectionOnly, setConfirmInspectionOnly] = useState(false)

  useEffect(() => {
    setConfirmInspectionOnly(false)
  }, [order.id, order.status])

  if (order.status === 'paid') {
    return <ReviewView order={order} onBack={onBack} onUpdate={onUpdate} notify={notify} />
  }
  if (order.status === 'completed') {
    return <ReceiptView order={order} onBack={onBack} onHome={onHome} notify={notify} openSheet={openSheet} />
  }
  if (order.status === 'awaiting_payment') {
    return <PaymentView order={order} onBack={onBack} onUpdate={onUpdate} notify={notify} openSheet={openSheet} />
  }

  const titleByStatus: Record<Exclude<Order['status'], 'paid' | 'completed' | 'awaiting_payment'>, string> = {
    matching: '正在呼叫师傅',
    accepted: '订单进行中',
    inspecting: '现场检测中',
    quote_pending: '确认报价',
    repairing: '维修进行中',
  }
  const title = titleByStatus[order.status as keyof typeof titleByStatus]

  return (
    <div className="screen order-flow-screen">
      <TopBar
        title={title}
        eyebrow={`订单号 ${order.id}`}
        onBack={onBack}
        right={<span className={`status-pill tone-${statusTone(order.status)}`}>{statusLabel(order.status)}</span>}
      />
      <div className="screen-pad">
        <OrderProgress status={order.status} />

        {order.status === 'matching' ? (
          <>
            <section className="matching-card">
              <div className="radar" aria-hidden="true">
                <span className="radar-ring r1" />
                <span className="radar-ring r2" />
                <span className="radar-ring r3" />
                <span className="radar-core">
                  <Wrench size={23} />
                </span>
              </div>
              <span className="eyebrow-small">MATCHING NEARBY</span>
              <h2>正在通知附近师傅…</h2>
              <p>需求已发给科技园周边 8 位认证师傅，通常 1–3 分钟内有响应。</p>
              <span className="matching-spinner">
                <Loader2 size={15} className="spin" /> 正在为你匹配
              </span>
            </section>
            <div className="notice info-notice">
              <ShieldCheck size={16} />
              <p>平台先核验技能、服务记录与责任险，再把你的需求派给最合适的师傅。</p>
            </div>
          </>
        ) : null}

        {order.status === 'accepted' ? (
          <>
            <section className="eta-card">
              <div className="eta-head">
                <div>
                  <span className="eyebrow-small">陈师傅已接单</span>
                  {scheduled ? (
                    <h2 className="is-scheduled">
                      已预约 <strong>{appointment}</strong> 上门
                    </h2>
                  ) : (
                    <h2>
                      预计 <strong>8–15</strong> 分钟到达
                    </h2>
                  )}
                </div>
                <span className="eta-chip">
                  <span className="live-dot small" /> {scheduled ? '按时上门' : '动态预估'}
                </span>
              </div>
              <MiniMap />
              <div className="eta-foot">
                <span>距你约 {DEMO_TECH.distance} km</span>
                <span>{scheduled ? '按预约时间上门 · 演示预约' : '会随路况与师傅位置更新'}</span>
              </div>
            </section>
            <TechContactCard notify={notify} />
            <div className="notice info-notice">
              <ShieldCheck size={16} />
              <p>
                到场后先检测、再报价。<strong>超出预估上限的部分需要你确认</strong>，未确认不维修。只检测不修仅付 ¥
                {estimate.noRepairTotal}。
              </p>
            </div>
            <div className="estimate-inline-card">
              <div>
                <small>你已看到的预估</small>
                <strong>
                  ¥{estimate.totalMin}–{estimate.totalMax}
                </strong>
              </div>
              <span>{quote.urgency ? '含加急调度费' : '确认维修时'}</span>
            </div>
            <DemoAction
              label="模拟师傅到达并开始检测"
              note="真实产品由师傅端触发"
              onClick={(origin) => {
                onUpdate({ status: 'inspecting' }, origin)
                notify('陈师傅已到达，正在检测车辆。')
              }}
            />
          </>
        ) : null}

        {order.status === 'inspecting' ? (
          <>
            <section className="status-spotlight">
              <div className="spotlight-icon">
                <Gauge size={25} />
              </div>
              <span className="eyebrow-small">ON-SITE INSPECTION</span>
              <h2>陈师傅已到达，正在检测</h2>
              <p>检测完成后，师傅会提交明确的费用明细。现场不会先修后报价。</p>
              <div className="spotlight-meta">
                <span>
                  <MapPin size={14} /> {DEMO_USER.address}
                </span>
                <span>
                  <Timer size={14} /> 通常需 5–10 分钟
                </span>
              </div>
            </section>
            <div className="estimate-inline-card">
              <div>
                <small>当前预估上限</small>
                <strong>¥{estimate.totalMax}</strong>
              </div>
              <span>超过需你确认</span>
            </div>
            <DemoAction
              label="模拟师傅提交现场报价"
              note="随后由你确认报价"
              onClick={(origin) => {
                onUpdate({ status: 'quote_pending' }, origin)
                notify('陈师傅已提交报价，请核对后确认。')
              }}
            />
          </>
        ) : null}

        {order.status === 'quote_pending' ? (
          <>
            <section className="quote-callout">
              <div className="quote-callout-icon">
                <ReceiptText size={22} />
              </div>
              <div>
                <span className="eyebrow-small">待你确认</span>
                <h2>师傅已检测，请核对报价</h2>
                <p>
                  你的预估上限 ¥{estimate.totalMax}，现场报价 ¥{quote.total}。
                  {quote.overage > 0 ? '超出部分需要你明确同意后才会生效。' : '报价在预估区间内，请确认明细。'}
                </p>
              </div>
            </section>
            {quote.overage > 0 ? (
              <div className="notice amber-notice">
                <TriangleAlert size={16} />
                <p>
                  <strong>超出预估上限 ¥{quote.overage}。</strong>
                  主要因为配件选型高于指导价上限：¥{sku.partsMax} → ¥{quote.partsPrice}
                  {quote.urgentFee ? `（另含加急调度费 ¥${quote.urgentFee}）` : ''}。该差额已计入下方合计，不是重复收费。
                </p>
              </div>
            ) : (
              <div className="notice green-notice">
                <CheckCircle2 size={16} />
                <p>现场报价没有超过预估上限。请核对明细，确认后再维修。</p>
              </div>
            )}

            <div className="bill-card">
              <div className="bill-head">
                <div>
                  <span className="eyebrow-small">现场报价单</span>
                  <h3>{sku.shortName}</h3>
                </div>
                <span className="bill-order-id">#{order.id}</span>
              </div>
              <QuoteBreakdown quote={quote} totalLabel="待确认合计" />
            </div>

            <div className="parts-card compact-parts">
              <div className="parts-card-head">
                <div>
                  <span className="eyebrow-small">拟更换配件</span>
                  <h3>{sku.partName}</h3>
                </div>
                <span className="warranty-chip">{sku.warrantyDays} 天质保</span>
              </div>
              <div className="parts-meta-grid">
                <div>
                  <small>新件条码</small>
                  <strong>{partsCode(order)}</strong>
                </div>
                <div>
                  <small>供货</small>
                  <strong>秒到修供应链</strong>
                </div>
              </div>
              <p className="parts-note">配件平台直供，师傅不垫资；未确认前不会出库配件。</p>
            </div>

            <div className="notice info-notice">
              <Info size={16} />
              <p>
                选择只检测不维修：仅付上门 ¥{CALLOUT_FEE} + 检测 ¥{quote.inspection} = ¥{quote.inspectionOnlyTotal}
                ，不收工时与配件费。确认维修后检测费已减免。
              </p>
            </div>

            {!confirmInspectionOnly ? (
              <>
                <FeedbackButton
                  className="primary-button"
                  successLabel="已确认，开始维修"
                  loadingLabel="正在确认报价…"
                  onClick={(origin) => {
                    onUpdate({ status: 'repairing' }, origin)
                    notify(`已确认报价 ¥${formatWholeMoney(quote.total)}，陈师傅开始维修。`)
                  }}
                >
                  <Check size={18} />
                  确认维修 · 同意报价 ¥{formatWholeMoney(quote.total)}
                </FeedbackButton>
                <div className="two-text-actions">
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => setConfirmInspectionOnly(true)}
                  >
                    只检测，不维修
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => openSheet({ type: 'dispute', orderId: order.id })}
                  >
                    申请平台介入
                  </button>
                </div>
              </>
            ) : (
              <div className="inline-confirm-card">
                <div className="inline-confirm-head">
                  <span className="inline-confirm-icon">
                    <Info size={17} />
                  </span>
                  <div>
                    <h3>只检测，不维修？</h3>
                    <p>
                      确认后不出库配件、不产生工时费，本次仅付 ¥{quote.inspectionOnlyTotal}。之后仍可重新下单。
                    </p>
                  </div>
                </div>
                <div className="inline-confirm-actions">
                  <button type="button" className="secondary-button" onClick={() => setConfirmInspectionOnly(false)}>
                    再想想
                  </button>
                  <FeedbackButton
                    className="primary-button"
                    successLabel="已选择只检测"
                    loadingLabel="正在确认…"
                    onClick={(origin) => {
                      onUpdate({ status: 'awaiting_payment', inspectionOnly: true }, origin)
                      setConfirmInspectionOnly(false)
                    }}
                  >
                    确认只检测 · 付 ¥{quote.inspectionOnlyTotal}
                  </FeedbackButton>
                </div>
              </div>
            )}
          </>
        ) : null}

        {order.status === 'repairing' ? (
          <>
            <section className="repairing-card">
              <div className="repairing-card-top">
                <div>
                  <span className="eyebrow-small">报价已确认</span>
                  <h2>陈师傅正在维修</h2>
                  <p>已同意报价 ¥{formatWholeMoney(quote.total)}，维修期间不会新增费用。</p>
                </div>
                <div className="repairing-badge">
                  <Wrench size={22} />
                </div>
              </div>
              <div className="repairing-steps">
                <div className="is-done">
                  <span>
                    <Check size={12} />
                  </span>
                  <div>
                    <strong>配件已出库</strong>
                    <small>
                      {sku.partName} · {partsCode(order)}
                    </small>
                  </div>
                </div>
                <div className="is-current">
                  <span>
                    <Loader2 size={12} className="spin" />
                  </span>
                  <div>
                    <strong>维修作业中</strong>
                    <small>旧件会为你保留并展示</small>
                  </div>
                </div>
                <div>
                  <span>3</span>
                  <div>
                    <strong>完工留证</strong>
                    <small>旧件、新件、完工照片</small>
                  </div>
                </div>
                <div>
                  <span>4</span>
                  <div>
                    <strong>验收支付</strong>
                    <small>核对后再付款，生成电子质保</small>
                  </div>
                </div>
              </div>
            </section>
            <div className="notice green-notice">
              <ShieldCheck size={16} />
              <p>
                本单配件由<strong>秒到修供应链直供</strong>，师傅不垫资、不参与配件差价。维修完成后请先核对费用与旧件，再支付。
              </p>
            </div>
            <DemoAction
              label="模拟师傅完成维修并提交验收"
              note="随后进入验收支付"
              onClick={(origin) => {
                onUpdate({ status: 'awaiting_payment' }, origin)
                notify('陈师傅已完成维修并提交验收。')
              }}
            />
          </>
        ) : null}

        {order.status === 'accepted' || order.status === 'inspecting' || order.status === 'repairing' ? (
          <div className="two-text-actions order-help-links">
            <button
              type="button"
              className="text-button"
              onClick={() => openSheet({ type: 'policy', kind: 'cancel' })}
            >
              取消与改约规则
            </button>
            <button
              type="button"
              className="text-button"
              onClick={() => openSheet({ type: 'dispute', orderId: order.id })}
            >
              申请平台介入
            </button>
          </div>
        ) : null}

        <div className="order-flow-foot">
          <span>
            <LockKeyhole size={12} /> 本页为可交互原型 · 所有数据为演示
          </span>
        </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 到店服务                                                                    */
/* -------------------------------------------------------------------------- */

export function StoresScreen({
  openSheet,
  notify,
}: {
  openSheet: (sheet: Sheet) => void
  notify: (message: string) => void
}) {
  const [sort, setSort] = useState<'distance' | 'rating'>('distance')
  const sorted = [...STORES].sort((a, b) => (sort === 'distance' ? a.distance - b.distance : b.rating - a.rating))

  return (
    <div className="screen stores-screen">
      <PageHeader
        eyebrow="STORE DIRECTORY"
        title="到店服务"
        right={<span className="header-pill">独立频道</span>}
      />
      <div className="screen-pad no-top-pad">
        <div className="catalog-banner">
          <div className="catalog-banner-icon">
            <Store size={20} />
          </div>
          <p>
            <strong>只做真实门店目录。</strong>
            本期不卖排名、不做团购券；付费推广位尚未开放。
          </p>
        </div>

        <div className="sort-row">
          <div className="sort-tabs" role="tablist" aria-label="门店排序">
            <button
              type="button"
              role="tab"
              aria-selected={sort === 'distance'}
              className={sort === 'distance' ? 'is-active' : ''}
              onClick={() => setSort('distance')}
            >
              距离最近
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sort === 'rating'}
              className={sort === 'rating' ? 'is-active' : ''}
              onClick={() => setSort('rating')}
            >
              评分最高
            </button>
          </div>
          <span className="sort-note">自然排序</span>
        </div>

        <div className="store-list">
          {sorted.map((store, index) => (
            <article className="store-card" key={store.id}>
              <div className="store-card-head">
                <div className={`store-logo tone-${store.tone}`}>
                  <Store size={24} />
                </div>
                <div className="store-copy">
                  <h3>{store.name}</h3>
                  <p>
                    {store.branch} · {store.distance.toFixed(1)} km
                    <span className={`open-state ${store.open ? 'is-open' : ''}`}>
                      {store.open ? '营业中' : '休息中'}
                    </span>
                  </p>
                </div>
                <div className="store-rating">
                  <strong>{store.rating}</strong>
                  <span>
                    <Star size={11} fill="currentColor" /> {store.reviews}
                  </span>
                </div>
              </div>
              <div className="store-badges">
                {store.id !== 'S03' ? (
                  <span className="verified-badge">
                    <BadgeCheck size={13} /> 资质已核验
                  </span>
                ) : (
                  <span className="plain-badge">已入驻</span>
                )}
                {index === 0 && sort === 'distance' ? <span className="plain-badge">离你最近</span> : null}
              </div>
              <div className="store-tag-row">
                {store.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
              <div className="store-card-foot">
                <span className="store-deal">{store.from}</span>
                <div className="store-actions">
                  <button type="button" onClick={() => notify(`演示：正在打开「${store.name}」的导航。`)}>
                    <Navigation size={15} /> 导航
                  </button>
                  <button type="button" onClick={() => notify(`演示：拨打「${store.name}」门店电话。`)}>
                    <Phone size={15} /> 电话
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="merchant-entry-card">
          <div>
            <span className="eyebrow-small">FOR STORE OWNERS</span>
            <h3>我是门店，想成为服务点</h3>
            <p>基础入驻免费；认证靠审核，不靠付费。先看合作口径，再决定是否登记意向。</p>
          </div>
          <button type="button" className="secondary-button" onClick={() => openSheet({ type: 'merchant' })}>
            了解门店合作 <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 我的                                                                        */
/* -------------------------------------------------------------------------- */

function ProfileRow({
  icon: Icon,
  title,
  subtitle,
  onClick,
  tone = 'green',
  rightText,
}: {
  icon: LucideIcon
  title: string
  subtitle: string
  onClick: () => void
  tone?: 'green' | 'orange' | 'blue' | 'muted'
  rightText?: string
}) {
  return (
    <button type="button" className="profile-row" onClick={onClick}>
      <span className={`profile-row-icon tone-${tone}`}>
        <Icon size={18} />
      </span>
      <span className="profile-row-copy">
        <strong>{title}</strong>
        <small>{subtitle}</small>
      </span>
      {rightText ? <span className="profile-row-right">{rightText}</span> : null}
      <ChevronRight size={17} className="muted-chevron" />
    </button>
  )
}

export function ProfileScreen({
  orders,
  onGoOrders,
  onGoStores,
  openSheet,
  onSwitchToTech,
  onReset,
}: {
  orders: Order[]
  onGoOrders: () => void
  onGoStores: () => void
  openSheet: (sheet: Sheet) => void
  onSwitchToTech: () => void
  onReset: () => void
}) {
  const warrantyCount = orders.filter(
    (order) => order.status === 'completed' && !order.inspectionOnly && warrantyDaysLeft(order) > 0,
  ).length

  return (
    <div className="screen profile-screen">
      <div className="profile-hero">
        <div className="profile-hero-top">
          <div className="avatar avatar-lime">W</div>
          <div className="profile-identity">
            <span className="eyebrow-small light">RIDER PROFILE</span>
            <h1>{DEMO_USER.name}</h1>
            <p>
              已实名 <span>·</span> 交易信用正常
            </p>
          </div>
          <button type="button" className="profile-bell" aria-label="消息" onClick={() => openSheet({ type: 'support' })}>
            <Bell size={18} />
          </button>
        </div>
        <div className="profile-trust">
          <ShieldCheck size={15} />
          不设充值钱包；退款、赔付均按原支付路径退回。
        </div>
      </div>
      <div className="screen-pad profile-body">
        <div className="profile-stats">
          <button type="button" onClick={onGoOrders}>
            <strong>{orders.length}</strong>
            <span>全部订单</span>
          </button>
          <button type="button" onClick={() => openSheet({ type: 'warranty' })}>
            <strong>{warrantyCount}</strong>
            <span>有效质保</span>
          </button>
          <button type="button" onClick={() => openSheet({ type: 'vehicle' })}>
            <strong>1</strong>
            <span>我的车辆</span>
          </button>
        </div>

        <div className="profile-group">
          <span className="group-label">我的服务</span>
          <div className="profile-group-card">
            <ProfileRow
              icon={Bike}
              title="我的车辆"
              subtitle={`${DEMO_USER.vehicle} · 电池健康 ${DEMO_USER.batteryHealth}%`}
              onClick={() => openSheet({ type: 'vehicle' })}
            />
            <ProfileRow
              icon={ShieldCheck}
              title="我的质保"
              subtitle="电子质保凭证 · 到期提醒"
              rightText={warrantyCount > 0 ? `${warrantyCount} 个有效` : undefined}
              onClick={() => openSheet({ type: 'warranty' })}
              tone="blue"
            />
            <ProfileRow
              icon={ReceiptText}
              title="发票与凭证"
              subtitle="订单明细 · 电子发票"
              onClick={() => openSheet({ type: 'invoices' })}
              tone="orange"
            />
            <ProfileRow
              icon={MessageCircle}
              title="客服与争议"
              subtitle="费用异议 · 平台介入 · 售后"
              onClick={() => openSheet({ type: 'support' })}
            />
          </div>
        </div>

        <div className="profile-group">
          <span className="group-label">更多</span>
          <div className="profile-group-card">
            <ProfileRow
              icon={Store}
              title="到店服务"
              subtitle="认证门店目录 · 不做付费排名"
              onClick={onGoStores}
              tone="orange"
            />
            <ProfileRow
              icon={BadgeCheck}
              title="我是门店 · 合作咨询"
              subtitle="基础入驻免费 · Pro 工具另计"
              onClick={() => openSheet({ type: 'merchant' })}
              tone="blue"
            />
            <ProfileRow
              icon={Sparkles}
              title="交互亮点"
              subtitle="6 个高级交互 · 看看它们藏在哪里"
              onClick={() => openSheet({ type: 'interactions' })}
              tone="green"
            />
            <ProfileRow
              icon={LockKeyhole}
              title="隐私与数据授权"
              subtitle="定位 · 素材 · 营销通知"
              onClick={() => openSheet({ type: 'privacy-settings' })}
              tone="muted"
            />
          </div>
        </div>

        <button type="button" className="role-switch-inline" onClick={onSwitchToTech}>
          <span className="role-switch-inline-icon">
            <Wrench size={18} />
          </span>
          <span>
            <strong>切换到师傅端</strong>
            <small>体验接单、检测报价与履约流程</small>
          </span>
          <ArrowRight size={17} />
        </button>

        <button type="button" className="reset-inline" onClick={onReset}>
          <RotateCcw size={14} /> 重置演示数据
        </button>
        <p className="center-footnote">秒到修 · 可交互产品原型 · 数据仅保存在当前浏览器</p>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 弹层：SKU 选择器                                                            */
/* -------------------------------------------------------------------------- */

export function SkuPickerSheet({
  current,
  onSelect,
  onClose,
}: {
  current?: SkuId
  onSelect: (skuId: SkuId, origin?: MotionPoint) => void
  onClose: () => void
}) {
  return (
    <BottomSheet title="选择故障类型" eyebrow="可随时更换 · 以现场检测为准" onClose={onClose}>
      <div className="sku-picker-list">
        {SKU_LIST.map((sku) => {
          const estimate = buildEstimate(sku.id, false)
          const active = current === sku.id
          return (
            <button
              type="button"
              key={sku.id}
              className={`sku-picker-row ${active ? 'is-active' : ''}`}
              onClick={(event) => onSelect(sku.id, pointFromEvent(event))}
            >
              <SkuGlyph skuId={sku.id} size={21} />
              <span className="sku-picker-copy">
                <strong>{sku.name}</strong>
                <small>
                  {sku.blurb} · 维修参考 ¥{estimate.totalMin} 起
                </small>
              </span>
              <span className="sku-picker-radio">{active ? <Check size={13} /> : null}</span>
            </button>
          )
        })}
      </div>
      <p className="sheet-disclaimer">
        参考价按普通调度、确认维修计算；检测费确认维修后减免。最终以现场检测后的确认报价为准。
      </p>
    </BottomSheet>
  )
}
