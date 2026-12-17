import { useState } from 'react'
import {
  ArrowRight,
  BadgeCheck,
  BatteryCharging,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Eye,
  Flag,
  Info,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  WalletCards,
  Wrench,
  Zap,
} from 'lucide-react'
import {
  AI_PRESETS,
  BASE_TECH_STATS,
  CALLOUT_FEE,
  DEMO_TECH,
  DEMO_USER,
  SKUS,
  TECH_LADDER,
  buildEstimate,
  buildQuote,
  formatMoney,
  formatWholeMoney,
  statusLabel,
  statusTone,
  techSettlement,
  type Order,
  type SkuId,
} from './data'
import type { MotionPoint, Sheet } from './types'
import { ProgressSteps, TopBar } from './ui'
import { MediaThumb, QuoteBreakdown, SkuGlyph } from './UserScreens'
import { FeedbackButton } from './Interactions'

function isToday(ts: number): boolean {
  const a = new Date(ts)
  const b = new Date()
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

export function getTodayStats(orders: Order[]) {
  const paidToday = orders.filter((order) => order.paidAt && isToday(order.paidAt))
  const extraIncome = paidToday.reduce((sum, order) => sum + techSettlement(order).payout, 0)
  return {
    paidToday,
    todayCount: BASE_TECH_STATS.todayCount + paidToday.length,
    todayIncome: BASE_TECH_STATS.todayIncome + extraIncome,
    completedCount: DEMO_TECH.completed + paidToday.length,
  }
}

function formatToday(): string {
  return `${new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' }).format(new Date())} · 工作台`
}

export function TechHomeScreen({
  orders,
  online,
  onToggleOnline,
  onOpenJob,
  onGoUser,
  openSheet,
}: {
  orders: Order[]
  online: boolean
  onToggleOnline: () => void
  onOpenJob: () => void
  onGoUser: () => void
  openSheet: (sheet: Sheet) => void
}) {
  const stats = getTodayStats(orders)
  const activeJob = orders.find(
    (order) => order.status !== 'completed' && order.status !== 'paid',
  )

  return (
    <div className="screen tech-home-screen">
      <header className="tech-home-head">
        <div>
          <span className="page-eyebrow">{formatToday()}</span>
          <h1>
            陈师傅，<br />
            今天也稳一点。
          </h1>
        </div>
        <button
          type="button"
          className={`online-toggle ${online ? 'is-online' : ''}`}
          aria-pressed={online}
          onClick={onToggleOnline}
        >
          <span className="online-dot" />
          <span>{online ? '接单中' : '休息中'}</span>
          <span className="toggle-track">
            <span className="toggle-thumb" />
          </span>
        </button>
      </header>

      <div className="screen-pad">
        <section className="tech-income-card">
          <div className="tech-income-deco" aria-hidden="true">
            <Zap size={130} strokeWidth={0.9} />
          </div>
          <div className="tech-income-head">
            <div>
              <span className="eyebrow-small light">今日服务收入 · 税前</span>
              <div className="tech-income-number">
                <small>¥</small>
                {formatMoney(stats.todayIncome)}
              </div>
            </div>
            <span className="income-trend">
              <TrendingUp size={14} /> 稳步上涨
            </span>
          </div>
          <div className="tech-income-stats">
            <div>
              <strong>{stats.todayCount}</strong>
              <span>完成订单</span>
            </div>
            <div>
              <strong>{DEMO_TECH.score}</strong>
              <span>服务分</span>
            </div>
            <div>
              <strong>6.2h</strong>
              <span>在线时长</span>
            </div>
            <div>
              <strong>4.9</strong>
              <span>车主评分</span>
            </div>
          </div>
        </section>

        <section className="ladder-mini-card">
          <div className="ladder-mini-head">
            <div>
              <span className="eyebrow-small">技术服务费</span>
              <h2>
                当前 <strong>10%</strong> · 已完成 {stats.completedCount} 单
              </h2>
            </div>
            <button type="button" className="text-button small" onClick={() => openSheet({ type: 'tech-rules' })}>
              规则 <ChevronRight size={14} />
            </button>
          </div>
          <div className="ladder-mini-track">
            {TECH_LADDER.map((tier, index) => (
              <div key={tier.label} className={index === 2 ? 'is-current' : 'is-done'}>
                <span className="ladder-bar" />
                <div>
                  <strong>{tier.rate}</strong>
                  <small>{tier.label}</small>
                </div>
              </div>
            ))}
          </div>
          <p>只按实收上门费 + 工时费计；配件不加收佣金。</p>
        </section>

        <div className="section-title">
          <div>
            <h2>进行中的作业</h2>
            <p>{activeJob ? '车主正在等你的下一步' : '当前没有待处理作业'}</p>
          </div>
          {activeJob ? (
            <span className={`status-pill tone-${statusTone(activeJob.status)}`}>{statusLabel(activeJob.status)}</span>
          ) : null}
        </div>

        {activeJob ? (
          <button type="button" className="tech-job-card" onClick={onOpenJob}>
            <div className="tech-job-card-top">
              <span className="job-number">#{activeJob.id}</span>
              {activeJob.aiUsed ? (
                <span className="job-ai-tag">
                  <Sparkles size={12} /> AI 预诊 {Math.round((activeJob.aiConfidence ?? 0) * 100)}%
                </span>
              ) : null}
            </div>
            <div className="tech-job-card-main">
              <SkuGlyph skuId={activeJob.skuId} size={23} />
              <div>
                <h3>{SKUS[activeJob.skuId].name}</h3>
                <p>
                  <MapPin size={13} /> 科技园南区 · 距你约 0.8 km
                </p>
              </div>
            </div>
            <div className="tech-job-card-foot">
              <div>
                <small>用户已看预估</small>
                <strong>
                  ¥{buildEstimate(activeJob.skuId, activeJob.urgency).totalMin}–
                  {buildEstimate(activeJob.skuId, activeJob.urgency).totalMax}
                </strong>
              </div>
              <span className="tech-job-cta">
                进入作业 <ArrowRight size={16} />
              </span>
            </div>
          </button>
        ) : (
          <div className="tech-empty-job">
            <span className="tech-empty-icon">
              <Wrench size={23} />
            </span>
            <div>
              <h3>暂时没有进行中的作业</h3>
              <p>保持接单中，新的派单会出现在这里。也可以到车主端走一遍完整流程。</p>
            </div>
            <button type="button" className="secondary-button small" onClick={onGoUser}>
              去车主端下一单 <ArrowRight size={15} />
            </button>
          </div>
        )}

        <div className="tech-quick-tools">
          <button type="button" onClick={() => openSheet({ type: 'tech-rules' })}>
            <span className="tool-icon">
              <WalletCards size={19} />
            </span>
            <span>
              <strong>收入与结算</strong>
              <small>阶梯费率 · T+1 可提现</small>
            </span>
            <ChevronRight size={16} />
          </button>
          <button type="button" onClick={() => openSheet({ type: 'support' })}>
            <span className="tool-icon">
              <ShieldCheck size={19} />
            </span>
            <span>
              <strong>平台支持</strong>
              <small>争议举证 · 规则咨询</small>
            </span>
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="tech-demo-tip">
          <span className="demo-flag">原型演示</span>
          <p>接单由车主端下单后自动完成；到达、报价、维修、验收可在「作业」中逐步推进。</p>
        </div>
      </div>
    </div>
  )
}

function techStep(status: Order['status']): number {
  switch (status) {
    case 'accepted':
      return 0
    case 'inspecting':
      return 1
    case 'quote_pending':
      return 2
    case 'repairing':
      return 3
    default:
      return 4
  }
}

function PayoutCard({ order }: { order: Order }) {
  const settle = techSettlement(order)
  const quote = buildQuote(order.skuId, order.urgency)
  return (
    <div className="tech-payout-card">
      <div className="payout-top">
        <div>
          <span className="eyebrow-small">本单预计到手</span>
          <strong>
            <small>¥</small>
            {formatMoney(settle.payout)}
          </strong>
        </div>
        <span className="payout-shield">
          <ShieldCheck size={17} /> 费用透明
        </span>
      </div>
      <div className="payout-formula">
        <span>服务基数 ¥{settle.serviceBase}</span>
        <i>−</i>
        <span>技术服务费 ¥{formatMoney(settle.platformFee)}</span>
        {settle.urgentShare > 0 ? (
          <>
            <i>+</i>
            <span>加急分成 ¥{settle.urgentShare}</span>
          </>
        ) : null}
      </div>
      <p>
        {order.inspectionOnly
          ? '本单只收上门 + 检测费，不产生配件与工时收入。'
          : `配件 ¥${formatMoney(quote.partsPrice)} 由平台直供，不垫资、不计入你的收入，也不抽佣。`}
      </p>
    </div>
  )
}

function AiReferenceCard({
  order,
  openSheet,
  notify,
}: {
  order: Order
  openSheet: (sheet: Sheet) => void
  notify: (message: string) => void
}) {
  const [flagged, setFlagged] = useState(false)
  const preset = AI_PRESETS.find((item) => item.id === order.aiPresetId)
  if (!order.aiUsed || !preset) {
    return (
      <div className="tech-no-ai-card">
        <Info size={16} />
        <p>车主未使用 AI 预诊。请以现场检测结果为准，按平台 SKU 规则报价。</p>
      </div>
    )
  }

  return (
    <section className="ai-reference-card">
      <div className="ai-reference-head">
        <div className="ai-reference-title">
          <span className="ai-reference-icon">
            <Sparkles size={17} />
          </span>
          <div>
            <span className="eyebrow-small">AI 预诊参考 · 不替代现场判断</span>
            <h3>{SKUS[preset.skuId].name}</h3>
          </div>
        </div>
        <span className="confidence-mini">{Math.round(preset.confidence * 100)}%</span>
      </div>
      <blockquote>“{preset.text}”</blockquote>
      <div className="ai-reference-media-row">
        {preset.mediaLabels.map((label, index) => (
          <MediaThumb key={label} label={label} index={index} />
        ))}
        <button type="button" className="view-media-button" onClick={() => openSheet({ type: 'ai-media', orderId: order.id })}>
          <Eye size={16} />
          查看素材
        </button>
      </div>
      <div className="ai-reference-foot">
        <span>
          <ShieldCheck size={13} /> 仅订单期间可见 · 访问留痕
        </span>
        <button
          type="button"
          className={`flag-ai-button ${flagged ? 'is-flagged' : ''}`}
          onClick={() => {
            setFlagged(true)
            notify('已标记 AI 有误，将用于后台纠错。')
          }}
        >
          {flagged ? <Check size={13} /> : <Flag size={13} />}
          {flagged ? '已标记有误' : '标记 AI 有误'}
        </button>
      </div>
    </section>
  )
}

export function TechJobScreen({
  order,
  onBack,
  onUpdate,
  openSheet,
  notify,
  onGoUser,
}: {
  order: Order | null
  onBack: () => void
  onUpdate: (patch: Partial<Order>, origin?: MotionPoint) => void
  openSheet: (sheet: Sheet) => void
  notify: (message: string) => void
  onGoUser: () => void
}) {
  if (!order) {
    return (
      <div className="screen tech-job-screen">
        <TopBar title="作业详情" eyebrow="暂无进行中的作业" onBack={onBack} />
        <div className="empty-state">
          <span className="empty-icon">
            <Wrench size={26} />
          </span>
          <h2>还没有可处理的作业</h2>
          <p>先去车主端发布一笔需求，平台会自动把演示订单派给陈师傅。</p>
          <button type="button" className="primary-button" onClick={onGoUser}>
            去车主端下一单 <ArrowRight size={17} />
          </button>
        </div>
      </div>
    )
  }

  const sku = SKUS[order.skuId]
  const quote = buildQuote(order.skuId, order.urgency)
  const estimate = buildEstimate(order.skuId, order.urgency)
  const settle = techSettlement(order)

  return (
    <div className="screen tech-job-screen">
      <TopBar
        title="作业详情"
        eyebrow={`订单号 ${order.id}`}
        onBack={onBack}
        right={<span className={`status-pill tone-${statusTone(order.status)}`}>{statusLabel(order.status)}</span>}
      />
      <div className="screen-pad">
        <ProgressSteps labels={['到达打卡', '检测报价', '用户确认', '维修交付', '验收完成']} current={techStep(order.status)} />

        <section className="tech-customer-card">
          <div className="tech-customer-top">
            <div className="avatar avatar-dark">W</div>
            <div>
              <h2>{DEMO_USER.name} · {DEMO_USER.phone}</h2>
              <p>
                <MapPin size={13} /> {DEMO_USER.address}
              </p>
            </div>
            <span className="distance-chip">0.8 km</span>
          </div>
          <div className="tech-customer-actions">
            <button type="button" onClick={() => notify('演示：已通过虚拟号联系车主，双方号码均隐藏。')}>
              <Phone size={15} /> 虚拟号
            </button>
            <button type="button" onClick={() => notify('演示：已打开订单会话。')}>
              <MessageCircle size={15} /> 消息
            </button>
            <button type="button" onClick={() => notify('演示：到达后可记录定位与时间。')}>
              <MapPin size={15} /> 导航
            </button>
          </div>
        </section>

        <div className="tech-request-line">
          <SkuGlyph skuId={order.skuId} size={22} />
          <div>
            <small>车主需求</small>
            <strong>{sku.name}</strong>
          </div>
          {order.urgency ? (
            <span className="urgent-mini">
              <Zap size={12} /> 加急
            </span>
          ) : null}
          {order.appointment && order.appointment !== '尽快上门' ? (
            <span className="appointment-mini">
              <Clock3 size={12} /> {order.appointment}
            </span>
          ) : null}
        </div>

        <AiReferenceCard order={order} openSheet={openSheet} notify={notify} />

        {order.status === 'matching' ? (
          <div className="tech-wait-card">
            <span className="tech-wait-icon">
              <Clock3 size={24} />
            </span>
            <span className="eyebrow-small">DISPATCHING</span>
            <h2>正在等待系统确认派单</h2>
            <p>演示环境约 1.8 秒后会自动接单，请稍等片刻。</p>
          </div>
        ) : null}

        {order.status === 'accepted' ? (
          <>
            <div className="tech-next-step-card">
              <span className="next-step-number">01</span>
              <div>
                <span className="eyebrow-small">NEXT STEP</span>
                <h3>到达现场，先打卡</h3>
                <p>打卡记录定位与时间。先检测，再把完整报价提交给车主确认。</p>
              </div>
            </div>
            <FeedbackButton
              className="primary-button"
              successLabel="打卡成功，开始检测"
              loadingLabel="正在记录到达…"
              onClick={(origin) => {
                onUpdate({ status: 'inspecting' }, origin)
                notify('到达打卡成功（演示）：已记录定位与时间。')
              }}
            >
              <MapPin size={18} /> 到达打卡并开始检测
            </FeedbackButton>
            <p className="center-footnote">未完成车主确认前，不得先收费维修，也不得出库配件。</p>
          </>
        ) : null}

        {order.status === 'inspecting' ? (
          <>
            <div className="tech-quote-card">
              <div className="tech-quote-head">
                <div>
                  <span className="eyebrow-small">现场检测报价</span>
                  <h3>{sku.name}</h3>
                </div>
                <span className="draft-chip">待提交</span>
              </div>
              <div className="tech-diagnosis-box">
                <span>
                  <Wrench size={15} /> 现场判断
                </span>
                <p>
                  检测后建议更换 <strong>{sku.partName}</strong>，配件实选价 ¥{quote.partsPrice}。
                  {quote.overage > 0
                    ? ` 高于指导上限 ¥${sku.partsMax}，车主需二次确认。`
                    : ' 在平台配件指导区间内。'}
                </p>
              </div>
              <QuoteBreakdown quote={quote} totalLabel="待确认合计" />
            </div>
            {quote.overage > 0 ? (
              <div className="notice amber-notice">
                <Info size={16} />
                <p>
                  <strong>高于车主预估上限 ¥{quote.overage}。</strong>
                  提交后由车主确认；未确认前不得出库、不得开始维修，也不得自行加价。
                </p>
              </div>
            ) : (
              <div className="notice info-notice">
                <Info size={16} />
                <p>提交后由车主确认；未确认前不得出库、不得开始维修。</p>
              </div>
            )}
            <FeedbackButton
              className="primary-button"
              successLabel="报价已发送，等待确认"
              loadingLabel="正在发送报价…"
              onClick={(origin) => {
                onUpdate({ status: 'quote_pending' }, origin)
                notify('报价已发送，等待车主确认。')
              }}
            >
              <CheckCircle2 size={18} /> 提交报价，等待车主确认
            </FeedbackButton>
            <PayoutCard order={order} />
          </>
        ) : null}

        {order.status === 'quote_pending' ? (
          <>
            <div className="tech-wait-card">
              <span className="tech-wait-icon">
                <Clock3 size={24} />
              </span>
              <span className="eyebrow-small">WAITING FOR CONFIRMATION</span>
              <h2>报价已发送，等待车主确认</h2>
              <p>
                待确认 ¥{formatWholeMoney(quote.total)}。车主确认前，
                <strong>不要出库配件，不要开始维修，也不要收取任何费用。</strong>
              </p>
              <div className="tech-wait-amount">
                <span>报价金额</span>
                <strong>¥{formatWholeMoney(quote.total)}</strong>
              </div>
            </div>
            <button
              type="button"
              className="secondary-button full-width"
              onClick={() => notify('演示：已提醒车主查看报价。')}
            >
              <MessageCircle size={17} /> 提醒车主确认
            </button>
            <PayoutCard order={order} />
          </>
        ) : null}

        {order.status === 'repairing' ? (
          <>
            <div className="tech-confirmed-card">
              <div className="tech-confirmed-top">
                <span className="confirmed-icon">
                  <Check size={18} />
                </span>
                <div>
                  <span className="eyebrow-small">车主已确认报价</span>
                  <h2>可以出库配件并开始维修</h2>
                </div>
                <strong>¥{formatWholeMoney(quote.total)}</strong>
              </div>
              <p>
                配件已绑定订单：<strong>{sku.partName}</strong> · {sku.id === 'B01' ? 'LI-4820-2601' : `${sku.id}-${String(order.createdAt).slice(-4)}`}
              </p>
              <div className="tech-checklist">
                <span className="is-done">
                  <Check size={13} /> 报价已确认
                </span>
                <span className="is-done">
                  <Check size={13} /> 配件已出库
                </span>
                <span>
                  <span className="check-empty" /> 维修作业中
                </span>
                <span>
                  <span className="check-empty" /> 完工留证
                </span>
              </div>
              <p className="muted-line">
                完工前请保留旧件，拍摄旧件、新件与完工照片；平台会生成电子质保。
              </p>
            </div>
            <FeedbackButton
              className="primary-button"
              successLabel="验收已提交，等待车主"
              loadingLabel="正在提交验收…"
              onClick={(origin) => {
                onUpdate({ status: 'awaiting_payment' }, origin)
                notify('已提交验收，等待车主核对并支付。')
              }}
            >
              <Wrench size={18} /> 维修完成，提交验收
            </FeedbackButton>
            <PayoutCard order={order} />
          </>
        ) : null}

        {order.status === 'awaiting_payment' ? (
          <>
            <div className="tech-wait-card">
              <span className="tech-wait-icon green">
                <CheckCircle2 size={24} />
              </span>
              <span className="eyebrow-small">WAITING FOR ACCEPTANCE</span>
              <h2>{order.inspectionOnly ? '检测完成，等待车主支付' : '维修完成，等待车主验收支付'}</h2>
              <p>
                {order.inspectionOnly
                  ? '车主选择了只检测、不维修。车主支付检测费用后，本单结束。'
                  : '车主核对费用、配件条码与旧件后支付。支付完成后，本单服务收入进入待结算，T+1 可提现。'}
              </p>
              <div className="tech-wait-amount">
                <span>{order.inspectionOnly ? '仅检测费用' : '订单金额'}</span>
                <strong>¥{formatWholeMoney(order.inspectionOnly ? quote.inspectionOnlyTotal : quote.total)}</strong>
              </div>
            </div>
            <PayoutCard order={order} />
          </>
        ) : null}

        {order.status === 'paid' || order.status === 'completed' ? (
          <>
            <div className="tech-complete-card">
              <span className="tech-wait-icon green">
                <CheckCircle2 size={26} />
              </span>
              <span className="eyebrow-small">ORDER COMPLETE</span>
              <h2>车主已验收支付，本单完成</h2>
              <p>服务收入 ¥{formatMoney(settle.payout)} 已进入待结算；争议期内对应金额会暂缓。</p>
            </div>
            <PayoutCard order={order} />
          </>
        ) : null}

        <div className="tech-safety-note">
          <ShieldCheck size={14} />
          <span>如现场发现电池鼓包、漏液或冒烟，请停止作业并引导车主远离，按安全预案处理。</span>
        </div>
      </div>
    </div>
  )
}

export function TechProfileScreen({
  orders,
  openSheet,
  onSwitchToUser,
  onReset,
}: {
  orders: Order[]
  openSheet: (sheet: Sheet) => void
  onSwitchToUser: () => void
  onReset: () => void
}) {
  const stats = getTodayStats(orders)
  return (
    <div className="screen tech-me-screen">
      <div className="tech-me-hero">
        <div className="tech-me-avatar">陈</div>
        <div>
          <span className="eyebrow-small light">CERTIFIED TECHNICIAN</span>
          <h1>陈师傅</h1>
          <p>
            <Star size={13} fill="currentColor" /> {DEMO_TECH.rating} · 已服务 {DEMO_TECH.orderCount} 单 · {DEMO_TECH.years} 年经验
          </p>
        </div>
        <span className="tech-me-badge">
          <BadgeCheck size={16} /> 已认证
        </span>
      </div>

      <div className="screen-pad tech-me-body">
        <section className="tech-credential-card">
          <div className="credential-row">
            <span className="credential-icon">
              <Sparkles size={17} />
            </span>
            <div>
              <small>技能认证</small>
              <strong>{DEMO_TECH.cert}</strong>
            </div>
          </div>
          <div className="credential-row">
            <span className="credential-icon">
              <ShieldCheck size={17} />
            </span>
            <div>
              <small>责任险</small>
              <strong>{DEMO_TECH.insurance}</strong>
            </div>
          </div>
          <p>平台已核验；接单师傅须保持有效资质与责任险。这是履约门槛，不是增值包。</p>
        </section>

        <section className="tech-wallet-card">
          <div className="tech-wallet-head">
            <div>
              <span className="eyebrow-small light">收入账户</span>
              <h2>
                <small>¥</small>
                {formatMoney(stats.todayIncome)}
              </h2>
              <p>今日服务收入（税前）</p>
            </div>
            <span className="wallet-chip">
              <WalletCards size={15} /> T+1 可提现
            </span>
          </div>
          <div className="tech-wallet-grid">
            <div>
              <small>可提现</small>
              <strong>¥{formatMoney(BASE_TECH_STATS.available)}</strong>
            </div>
            <div>
              <small>待结算</small>
              <strong>¥{formatMoney(BASE_TECH_STATS.pending)}</strong>
            </div>
            <div>
              <small>争议暂缓</small>
              <strong>¥{formatMoney(BASE_TECH_STATS.withheld)}</strong>
            </div>
            <div>
              <small>本月已结算</small>
              <strong>¥{formatMoney(BASE_TECH_STATS.monthSettled)}</strong>
            </div>
          </div>
          <button type="button" className="wallet-detail-button" onClick={() => openSheet({ type: 'tech-rules' })}>
            查看收入与结算规则 <ChevronRight size={15} />
          </button>
        </section>

        <section className="tech-rules-summary">
          <div className="section-title">
            <div>
              <h2>技术服务费阶梯</h2>
              <p>0 注册费 · 只按实收服务费计 · 每单最低 ¥5</p>
            </div>
          </div>
          <div className="tech-ladder-table">
            {TECH_LADDER.map((tier, index) => (
              <div key={tier.label} className={index === 2 ? 'is-current' : ''}>
                <span className="ladder-index">0{index + 1}</span>
                <div>
                  <small>{tier.label}</small>
                  <strong>{tier.rate}</strong>
                </div>
                <span className="ladder-note">{index === 2 ? '当前档位' : tier.note}</span>
              </div>
            ))}
          </div>
          <ul className="rule-bullets">
            <li>计费基数 = 实收上门费 + 工时费；检测费确认维修后减免，不计费。</li>
            <li>配件由平台直供，师傅不垫资、不参与配件差价，平台也不另收配件佣金。</li>
            <li>加急调度费 ¥10：师傅 ¥4 / 平台 ¥6，不计入技术服务费基数。</li>
            <li>验收支付后 T+1 可提现；争议对应金额暂缓，结案后释放或退回。</li>
          </ul>
        </section>

        <div className="tech-me-actions">
          <button
            type="button"
            className="secondary-button full-width"
            onClick={() => openSheet({ type: 'interactions' })}
          >
            <Sparkles size={17} /> 查看 6 个交互亮点
          </button>
          <button type="button" className="secondary-button full-width" onClick={onSwitchToUser}>
            <BatteryCharging size={17} /> 切换到车主端体验
            <ArrowRight size={16} />
          </button>
          <button type="button" className="reset-inline" onClick={onReset}>
            <RotateCcw size={14} /> 重置演示数据
          </button>
        </div>
        <p className="center-footnote">秒到修 · 师傅端可交互原型 · 金额与单量均为演示</p>
      </div>
    </div>
  )
}
