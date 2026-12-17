import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BatteryCharging,
  Bike,
  Check,
  ChevronRight,
  Clock3,
  FileText,
  Gauge,
  Info,
  LockKeyhole,
  MessageCircle,
  Phone,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Store,
  UserRound,
  WalletCards,
  Wrench,
  Zap,
} from 'lucide-react'
import {
  AI_PRESETS,
  APPOINTMENTS,
  CALLOUT_FEE,
  DAY,
  DEMO_TECH,
  DEMO_USER,
  SKUS,
  TECH_LADDER,
  buildQuote,
  formatFullDate,
  formatMoney,
  formatWholeMoney,
  loadOrders,
  newOrder,
  roundMoney,
  seedOrders,
  techSettlement,
  warrantyDaysLeft,
  type AiPreset,
  type Order,
  type Role,
  type SkuId,
} from './data'
import type { Draft, MotionPoint, ScreenId, Sheet, UserScreen } from './types'
import { BrandMark, BottomNav, Sheet as BottomSheet, StatusBar, techNavItems, userNavItems } from './ui'
import {
  AiResultScreen,
  CreateScreen,
  HomeScreen,
  MediaThumb,
  OrderFlowScreen,
  OrdersScreen,
  ProfileScreen,
  SkuGlyph,
  SkuPickerSheet,
  StoresScreen,
  TriageScreen,
} from './UserScreens'
import { TechHomeScreen, TechJobScreen, TechProfileScreen } from './TechScreens'
import { INTERACTION_GUIDE, InteractionsGuide, TimeWheelSheet } from './Interactions'
import './styles.css'

const ORDERS_KEY = 'miaodaoxiu-orders-v1'

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void | Promise<void>) => {
    finished: Promise<void>
    ready: Promise<void>
    updateCallbackDone: Promise<void>
    skipTransition: () => void
  }
}

function persistOrders(orders: Order[]) {
  try {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders))
  } catch {
    // 原型演示允许在隐私模式或配额不足时继续运行。
  }
}

function formatDateTimeWithSeconds(ts: number): string {
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(ts))
}

interface AppProps {
  variant?: 'showcase' | 'web'
  initialRole?: Role
  onExit?: () => void
}

export default function App({ variant = 'showcase', initialRole = 'user', onExit }: AppProps = {}) {
  const [role, setRole] = useState<Role>(initialRole)
  const [screen, setScreen] = useState<ScreenId>(initialRole === 'tech' ? 'tech-home' : 'home')
  const [orders, setOrders] = useState<Order[]>(() => loadOrders())
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null)
  const [online, setOnline] = useState(true)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  const notify = useCallback((message: string) => {
    setToast({ id: Date.now() + Math.random(), message })
  }, [])

  const openSheet = useCallback((nextSheet: Sheet) => {
    setSheet(nextSheet)
  }, [])

  const closeSheet = useCallback(() => setSheet(null), [])

  /** 06 · 圆形扩散转场：View Transitions API 从点击位置揭示新页面；不支持或降级动效时直接切换。 */
  const runWithCircle = useCallback((action: () => void, origin?: MotionPoint) => {
    const doc = document as ViewTransitionDocument
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const appRect = document.getElementById('app-shell')?.getBoundingClientRect()
    const x = origin?.x ?? (appRect ? appRect.left + appRect.width / 2 : window.innerWidth / 2)
    const y = origin?.y ?? (appRect ? appRect.top + appRect.height / 2 : window.innerHeight / 2)
    if (!doc.startViewTransition || reduce) {
      action()
      return
    }
    const root = document.documentElement
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    ) + 8
    root.style.setProperty('--vt-x', `${x}px`)
    root.style.setProperty('--vt-y', `${y}px`)
    root.style.setProperty('--vt-r', `${radius}px`)
    root.classList.add('circle-transition-running')
    try {
      const transition = doc.startViewTransition(() => {
        flushSync(action)
      })
      transition.finished
        .catch(() => undefined)
        .finally(() => root.classList.remove('circle-transition-running'))
    } catch {
      root.classList.remove('circle-transition-running')
      action()
    }
  }, [])

  useEffect(() => {
    persistOrders(orders)
  }, [orders])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(null), 3000)
    return () => window.clearTimeout(timer)
  }, [toast])

  useLayoutEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' })
  }, [role, screen, selectedOrderId])

  // 匹配动画由 App 统一驱动：即使切到师傅端，订单也会自动被接单。
  useEffect(() => {
    const matching = orders.find((order) => order.status === 'matching')
    if (!matching) return undefined
    const timer = window.setTimeout(() => {
      setOrders((previous) =>
        previous.map((order) =>
          order.id === matching.id && order.status === 'matching'
            ? { ...order, status: 'accepted', acceptedAt: Date.now() }
            : order,
        ),
      )
      notify('陈师傅已接单，正在赶来（预计 8–15 分钟）。')
    }, 1800)
    return () => window.clearTimeout(timer)
  }, [orders, notify])

  const updateOrder = useCallback((id: string, patch: Partial<Order>) => {
    setOrders((previous) =>
      previous.map((order) => (order.id === id ? { ...order, ...patch } : order)),
    )
  }, [])

  const switchRole = (nextRole: Role) => {
    setRole(nextRole)
    setScreen(nextRole === 'user' ? 'home' : 'tech-home')
    setSheet(null)
  }

  const resetDemo = () => {
    const fresh = seedOrders()
    setOrders(fresh)
    persistOrders(fresh)
    setRole('user')
    setScreen('home')
    setSelectedOrderId(null)
    setDraft(null)
    setSheet(null)
    notify('演示数据已重置。')
  }

  const startAi = (origin?: MotionPoint) => {
    runWithCircle(() => {
      setDraft(null)
      setScreen('triage')
    }, origin)
  }

  const pickSkuFromHome = (skuId: SkuId, origin?: MotionPoint) => {
    runWithCircle(() => {
      setDraft({ skuId, aiUsed: false })
      setRole('user')
      setScreen('create')
    }, origin)
  }

  const selectDraftSku = (skuId: SkuId, origin?: MotionPoint) => {
    runWithCircle(() => {
      setDraft((previous) => ({
        skuId,
        aiUsed: false,
        appointment: previous?.appointment,
      }))
      setSheet(null)
      setRole('user')
      setScreen('create')
    }, origin)
  }

  const onAnalyzed = (preset: AiPreset, origin?: MotionPoint) => {
    runWithCircle(() => {
      setDraft({
        skuId: preset.skuId,
        aiUsed: true,
        aiConfidence: preset.confidence,
        aiPresetId: preset.id,
      })
      setScreen('ai-result')
    }, origin)
  }

  const createOrder = (urgency: boolean, appointment: string, origin?: MotionPoint) => {
    if (!draft) return
    runWithCircle(() => {
      const order = newOrder(
        draft.skuId,
        urgency,
        draft.aiUsed,
        draft.aiConfidence,
        draft.aiPresetId,
        appointment,
      )
      setOrders((previous) => [order, ...previous])
      setSelectedOrderId(order.id)
      setDraft(null)
      setScreen('order')
    }, origin)
  }

  const openOrder = (id: string, origin?: MotionPoint) => {
    runWithCircle(() => {
      setSelectedOrderId(id)
      setRole('user')
      setScreen('order')
    }, origin)
  }

  const selectedOrder = selectedOrderId
    ? orders.find((order) => order.id === selectedOrderId) ?? null
    : null
  const aiPreset = draft?.aiPresetId
    ? AI_PRESETS.find((preset) => preset.id === draft.aiPresetId) ?? null
    : null
  const activeOrder = orders.find((order) => order.status !== 'completed') ?? null

  const updateSelectedOrder = useCallback(
    (patch: Partial<Order>, origin?: MotionPoint) => {
      if (!selectedOrderId) return
      if (origin) {
        runWithCircle(() => updateOrder(selectedOrderId, patch), origin)
      } else {
        updateOrder(selectedOrderId, patch)
      }
    },
    [selectedOrderId, updateOrder, runWithCircle],
  )

  const updateActiveOrder = useCallback(
    (patch: Partial<Order>, origin?: MotionPoint) => {
      if (!activeOrder) return
      if (origin) {
        runWithCircle(() => updateOrder(activeOrder.id, patch), origin)
      } else {
        updateOrder(activeOrder.id, patch)
      }
    },
    [activeOrder, updateOrder, runWithCircle],
  )

  const confirmAppointment = useCallback((value: string) => {
    setDraft((previous) => (previous ? { ...previous, appointment: value } : previous))
  }, [])

  const showUserNav = ['home', 'orders', 'stores', 'profile'].includes(screen)
  const navItems = useMemo(() => {
    if (role === 'user') {
      return userNavItems(screen, (next) => setScreen(next))
    }
    return techNavItems(screen, (next) => setScreen(next))
  }, [role, screen])

  const demoQuote = useMemo(() => buildQuote('B01', false), [])
  const platformShare = Math.round((demoQuote.platformRevenue / demoQuote.total) * 1000) / 10
  const techShare = Math.round((demoQuote.techPayout / demoQuote.total) * 1000) / 10
  const partsShare = Math.round((demoQuote.partsCost / demoQuote.total) * 1000) / 10

  let content: ReactNode = null

  if (role === 'user') {
    switch (screen) {
      case 'home':
        content = (
          <HomeScreen
            onStartAi={startAi}
            onPickSku={pickSkuFromHome}
            notify={notify}
          />
        )
        break
      case 'triage':
        content = (
          <TriageScreen
            onBack={() => setScreen('home')}
            onAnalyzed={onAnalyzed}
            onOpenManual={() => setSheet({ type: 'sku' })}
            openSheet={openSheet}
            notify={notify}
          />
        )
        break
      case 'ai-result':
        content = aiPreset ? (
          <AiResultScreen
            preset={aiPreset}
            onBack={() => setScreen('triage')}
            onContinue={(origin) => runWithCircle(() => setScreen('create'), origin)}
            onRetake={() => setScreen('triage')}
            onChangeSku={() => setSheet({ type: 'sku' })}
          />
        ) : (
          <TriageScreen
            onBack={() => setScreen('home')}
            onAnalyzed={onAnalyzed}
            onOpenManual={() => setSheet({ type: 'sku' })}
            openSheet={openSheet}
            notify={notify}
          />
        )
        break
      case 'create':
        content = draft ? (
          <CreateScreen
            draft={draft}
            onBack={() => setScreen(aiPreset ? 'ai-result' : 'home')}
            onChangeSku={() => setSheet({ type: 'sku' })}
            onCreate={createOrder}
            openSheet={openSheet}
            notify={notify}
          />
        ) : (
          <HomeScreen onStartAi={startAi} onPickSku={pickSkuFromHome} notify={notify} />
        )
        break
      case 'orders':
        content = <OrdersScreen orders={orders} onOpenOrder={openOrder} onGoHome={() => setScreen('home')} />
        break
      case 'order':
        content = selectedOrder ? (
          <OrderFlowScreen
            order={selectedOrder}
            onBack={() => setScreen('orders')}
            onHome={() => {
              setDraft(null)
              setSelectedOrderId(null)
              setScreen('home')
            }}
            onUpdate={updateSelectedOrder}
            notify={notify}
            openSheet={openSheet}
          />
        ) : (
          <OrdersScreen orders={orders} onOpenOrder={openOrder} onGoHome={() => setScreen('home')} />
        )
        break
      case 'stores':
        content = <StoresScreen openSheet={openSheet} notify={notify} />
        break
      case 'profile':
        content = (
          <ProfileScreen
            orders={orders}
            onGoOrders={() => setScreen('orders')}
            onGoStores={() => setScreen('stores')}
            openSheet={openSheet}
            onSwitchToTech={() => switchRole('tech')}
            onReset={resetDemo}
          />
        )
        break
      default:
        content = null
    }
  } else {
    switch (screen) {
      case 'tech-home':
        content = (
          <TechHomeScreen
            orders={orders}
            online={online}
            onToggleOnline={() => {
              const next = !online
              setOnline(next)
              notify(next ? '已切换为接单中。' : '已切换为休息中，暂停接收新派单。')
            }}
            onOpenJob={() => setScreen('tech-job')}
            onGoUser={() => switchRole('user')}
            openSheet={openSheet}
          />
        )
        break
      case 'tech-job':
        content = (
          <TechJobScreen
            order={activeOrder}
            onBack={() => setScreen('tech-home')}
            onUpdate={updateActiveOrder}
            openSheet={openSheet}
            notify={notify}
            onGoUser={() => switchRole('user')}
          />
        )
        break
      case 'tech-me':
        content = (
          <TechProfileScreen
            orders={orders}
            openSheet={openSheet}
            onSwitchToUser={() => switchRole('user')}
            onReset={resetDemo}
          />
        )
        break
      default:
        content = null
    }
  }

  const bottomVisible = role === 'tech' || showUserNav

  const overlays = (
    <>
      {toast ? (
        <div className="toast" key={toast.id} role="status" aria-live="polite">
          <span className="toast-check">
            <Check size={14} />
          </span>
          <span>{toast.message}</span>
        </div>
      ) : null}

      {sheet ? (
        <AppSheet
          sheet={sheet}
          orders={orders}
          draft={draft}
          onClose={closeSheet}
          onSelectSku={selectDraftSku}
          notify={notify}
          onReset={resetDemo}
          onAppointmentConfirm={confirmAppointment}
          onGoStores={() => {
            setSheet(null)
            setRole('user')
            setScreen('stores')
          }}
        />
      ) : null}
    </>
  )

  if (variant === 'web') {
    return (
      <div className="web-app-root">
        <div className="app web-app" id="app-shell">
          <header className="web-appbar">
            <div className="web-appbar-brand">
              <BrandMark size={34} />
              <div>
                <strong>秒到修</strong>
                <span>在线工作台</span>
              </div>
            </div>
            <div className="web-appbar-actions">
              {onExit ? (
                <button type="button" className="web-exit" onClick={onExit}>
                  <ArrowLeft size={15} /> 返回官网
                </button>
              ) : null}
              <div className="web-role-tabs" role="tablist" aria-label="切换体验身份">
                <button
                  type="button"
                  role="tab"
                  aria-selected={role === 'user'}
                  className={role === 'user' ? 'is-active' : ''}
                  onClick={() => switchRole('user')}
                >
                  车主端
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={role === 'tech'}
                  className={role === 'tech' ? 'is-active' : ''}
                  onClick={() => switchRole('tech')}
                >
                  师傅端
                </button>
              </div>
              <button
                type="button"
                className="web-guide-button"
                onClick={() => setSheet({ type: 'interactions' })}
              >
                <Sparkles size={14} /> <span>六项交互亮点</span>
              </button>
            </div>
          </header>
          <div className="app-body" ref={scrollRef}>
            {content}
          </div>
          {bottomVisible ? <BottomNav items={navItems} /> : null}
          {overlays}
        </div>
      </div>
    )
  }

  return (
    <div className="stage">
      <aside className="pitch" aria-label="秒到修产品介绍">
        <header className="pitch-brand">
          <BrandMark size={46} />
          <span className="brand-word">秒到修</span>
          <div className="pitch-badges">
            <span className="proto-badge">原型 v1.1 · 2026.12</span>
            <button
              type="button"
              className="interaction-entry"
              onClick={() => setSheet({ type: 'interactions' })}
            >
              <Sparkles size={12} /> 6 个交互亮点
            </button>
          </div>
        </header>

        <div className="pitch-copy">
          <span className="pitch-eyebrow">
            <span className="pitch-eyebrow-line" />
            两轮电动车急救维修平台
          </span>
          <h1>
            坏了别慌，
            <br />
            <span>先报价</span>。
          </h1>
          <p>
            不止把师傅送到。更要把「多少钱、为什么、修多久、保多久」提前说清楚。
          </p>
        </div>

        <div className="role-switch" role="tablist" aria-label="切换体验身份">
          <button
            type="button"
            role="tab"
            aria-selected={role === 'user'}
            className={role === 'user' ? 'is-active' : ''}
            onClick={() => switchRole('user')}
          >
            <span className="role-icon">
              <UserRound size={20} />
            </span>
            <span>
              <strong>车主端</strong>
              <small>预诊 · 确认 · 支付</small>
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={role === 'tech'}
            className={role === 'tech' ? 'is-active' : ''}
            onClick={() => switchRole('tech')}
          >
            <span className="role-icon">
              <Wrench size={20} />
            </span>
            <span>
              <strong>师傅端</strong>
              <small>接单 · 检测 · 履约</small>
            </span>
          </button>
        </div>

        <div className="pitch-guide">
          <div className="pitch-guide-head">
            <span>跟着走一遍</span>
            <span className="pitch-guide-role">{role === 'user' ? '车主端' : '师傅端'} · 4 步</span>
          </div>
          <ol>
            {(role === 'user'
              ? ['首页点「AI 智能预诊」', '选样例并同意授权，查看参考价', '核对参考价，发布维修需求', '确认报价 → 验收支付']
              : ['工作台进入「进行中的作业」', '到达打卡 → 提交现场报价', '等待车主确认报价', '维修完成 → 提交验收']
            ).map((step, index) => (
              <li key={step}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                {step}
              </li>
            ))}
          </ol>
        </div>

        <div className="econ-card" aria-label="单均经济模型示例">
          <div className="econ-card-head">
            <span>
              <strong>一笔电池更换单</strong> · ¥{formatWholeMoney(demoQuote.total)}
            </span>
            <span className="econ-tag">普通单示例</span>
          </div>
          <div className="econ-bar" aria-hidden="true">
            <span className="parts" style={{ width: `${partsShare}%` }} />
            <span className="tech" style={{ width: `${techShare}%` }} />
            <span className="platform" style={{ width: `${platformShare}%` }} />
          </div>
          <div className="econ-legend">
            <span>
              <i className="dot-parts" /> 配件成本 <b>¥{formatMoney(demoQuote.partsCost)}</b>
            </span>
            <span>
              <i className="dot-tech" /> 师傅所得 <b>¥{formatMoney(demoQuote.techPayout)}</b>
            </span>
            <span>
              <i className="dot-platform" /> 平台收入 <b>¥{formatMoney(demoQuote.platformRevenue)}</b>
            </span>
          </div>
          <p>
            平台收入 = 技术服务费 ¥{formatMoney(demoQuote.platformFee)} + 配件毛利 ¥{formatMoney(demoQuote.partsMargin)}（尚未扣支付、客服与 AI 等可变成本）。
          </p>
        </div>

        <footer className="pitch-foot">
          <p>
            <strong>模型主张</strong>
            赚履约与供应链的钱；不赚充值、会员与付费排名的钱。
          </p>
          <button type="button" onClick={resetDemo}>
            <RotateCcw size={14} /> 重置演示
          </button>
        </footer>
      </aside>

      <div className="device-column">
        <div className="device">
          <div className="app" id="app-shell">
            <StatusBar />
            <div className="mobile-rolebar">
              <div className="mobile-brand">
                <BrandMark size={26} />
                <strong>秒到修</strong>
              </div>
              <div className="mobile-role-switch" role="tablist" aria-label="切换体验身份">
                <button
                  type="button"
                  role="tab"
                  aria-selected={role === 'user'}
                  className={role === 'user' ? 'is-active' : ''}
                  onClick={() => switchRole('user')}
                >
                  车主端
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={role === 'tech'}
                  className={role === 'tech' ? 'is-active' : ''}
                  onClick={() => switchRole('tech')}
                >
                  师傅端
                </button>
              </div>
            </div>

            <div className="app-body" ref={scrollRef}>
              {content}
            </div>

            {bottomVisible ? <BottomNav items={navItems} /> : null}

            {overlays}
          </div>
        </div>
        <p className="device-caption">
          <span className="live-dot small" /> 6 个交互亮点已接入 · 数据保存在本机浏览器 · 非生产环境
        </p>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* 全局弹层内容                                                                */
/* -------------------------------------------------------------------------- */

const SHEET_COPY: Record<
  'service' | 'cancel' | 'privacy',
  { title: string; eyebrow: string; sections: { heading: string; body: string }[] }
> = {
  service: {
    title: '服务协议（摘要）',
    eyebrow: '正式上线前需法务审核',
    sections: [
      {
        heading: '平台提供什么',
        body: '平台提供故障预诊、师傅匹配、报价留痕、支付与售后协助。实际维修与配件安装由认证师傅或合作门店完成。',
      },
      {
        heading: '价格怎么算',
        body: '页面预估是参考区间；现场检测后师傅提交确定报价，超出预估上限的费用必须经你再次确认。未确认不维修、不出库配件。',
      },
      {
        heading: '只检测不维修',
        body: `仅收上门服务费 ¥${CALLOUT_FEE} 与检测费；确认维修时检测费减免。师傅迟到或未到场不收费。`,
      },
      {
        heading: '质保与责任',
        body: '配件质保期限以电子质保凭证为准；人为损坏、进水、私拆等情形不适用范围以正式条款为准。本页为产品原型摘要，不构成真实合同。',
      },
    ],
  },
  cancel: {
    title: '取消与改约规则',
    eyebrow: '价格有边界 · 取消有规则',
    sections: [
      { heading: '师傅出发前', body: '可免费取消或改约，已支付款项按原路退回。' },
      {
        heading: '师傅已出发、尚未到达',
        body: '非师傅责任取消，收取 ¥10 空驶补偿；师傅迟到、无法联系或未到场不收费。',
      },
      {
        heading: '已到达 / 已采购配件',
        body: '需选择原因并出示采购凭证，经平台审核后按实际损失结算，单笔封顶 ¥50。无凭证不收费。',
      },
      {
        heading: '有争议怎么办',
        body: '可申请平台介入。试点服务目标为 24 小时内响应、48 小时内处理；退款原路退回。',
      },
    ],
  },
  privacy: {
    title: '隐私与数据授权（摘要）',
    eyebrow: '最少必要 · 单独同意 · 可撤回',
    sections: [
      {
        heading: '位置与联系方式',
        body: '仅在派单、导航与履约期间使用；师傅与你沟通默认使用虚拟号。服务完成后按法定要求留存必要交易记录。',
      },
      {
        heading: 'AI 预诊素材',
        body: '语音、照片仅在你单独同意后处理，并可在订单期间共享给接单师傅与平台复核。原始素材 7 天内删除，仅保留识别结果与同意记录（原型口径）。',
      },
      {
        heading: '你不必用 AI',
        body: 'AI 预诊是可选入口，可随时改用手动选择；结果仅作参考，以师傅现场检测为准。',
      },
      {
        heading: '不默认勾选',
        body: '定位、相册、麦克风与营销通知分别征求同意；本原型不连接真实定位、相机、麦克风或支付服务。',
      },
    ],
  },
}

function SheetActionButtons({
  primary,
  secondary,
  onSecondary,
  onPrimary,
}: {
  primary: string
  secondary?: string
  onSecondary?: () => void
  onPrimary: () => void
}) {
  return (
    <div className="sheet-actions">
      {secondary ? (
        <button type="button" className="secondary-button" onClick={onSecondary}>
          {secondary}
        </button>
      ) : null}
      <button type="button" className="primary-button" onClick={onPrimary}>
        {primary}
      </button>
    </div>
  )
}

function AppSheet({
  sheet,
  orders,
  draft,
  onClose,
  onSelectSku,
  notify,
  onReset,
  onGoStores,
  onAppointmentConfirm,
}: {
  sheet: Sheet
  orders: Order[]
  draft: Draft | null
  onClose: () => void
  onSelectSku: (skuId: SkuId, origin?: MotionPoint) => void
  notify: (message: string) => void
  onReset: () => void
  onGoStores: () => void
  onAppointmentConfirm: (value: string) => void
}) {
  if (sheet.type === 'sku') {
    return <SkuPickerSheet current={draft?.skuId} onSelect={onSelectSku} onClose={onClose} />
  }

  if (sheet.type === 'time') {
    return (
      <TimeWheelSheet
        value={draft?.appointment ?? APPOINTMENTS[0]}
        options={APPOINTMENTS}
        onClose={onClose}
        onConfirm={(value) => {
          onAppointmentConfirm(value)
          onClose()
        }}
      />
    )
  }

  if (sheet.type === 'interactions') {
    return <InteractionsGuide onClose={onClose} />
  }

  if (sheet.type === 'policy') {
    const copy = SHEET_COPY[sheet.kind]
    return (
      <BottomSheet title={copy.title} eyebrow={copy.eyebrow} onClose={onClose}>
        <div className="policy-sheet">
          {copy.sections.map((section) => (
            <section key={section.heading}>
              <h3>{section.heading}</h3>
              <p>{section.body}</p>
            </section>
          ))}
          <p className="sheet-disclaimer">本页为原型摘要，不构成法律意见或真实合同；上线前请由律师与合规团队定稿。</p>
          <button type="button" className="primary-button" onClick={onClose}>
            我知道了
          </button>
        </div>
      </BottomSheet>
    )
  }

  if (sheet.type === 'tech-rules') {
    const example = buildQuote('B01', false)
    return (
      <BottomSheet title="收入与结算规则" eyebrow="清晰、可算、可核对" onClose={onClose}>
        <div className="rules-sheet">
          <div className="rules-highlight">
            <span className="eyebrow-small light">当前档位</span>
            <strong>第 51 单起 · 10%</strong>
            <p>陈师傅已完成 {DEMO_TECH.completed} 单（演示数据）。技术服务费按实收服务费计，不碰配件。</p>
          </div>
          <div className="rules-ladder">
            {TECH_LADDER.map((tier, index) => (
              <div key={tier.label} className={index === 2 ? 'is-current' : ''}>
                <span>{tier.label}</span>
                <strong>{tier.rate}</strong>
                <small>{tier.note}</small>
              </div>
            ))}
          </div>
          <h3>怎么算</h3>
          <ul className="rules-bullets">
            <li>
              <Check size={15} />
              <span>基数 = 实收上门费 + 工时费；确认维修后检测费减免，不计入基数。</span>
            </li>
            <li>
              <Check size={15} />
              <span>第 11 单起每单最低 ¥5；加急调度费不计入技术服务费基数。</span>
            </li>
            <li>
              <Check size={15} />
              <span>配件由平台直供，师傅不垫资、不参与配件差价，平台也不另收配件佣金。</span>
            </li>
            <li>
              <Check size={15} />
              <span>加急调度费 ¥10：师傅 ¥4，平台调度 ¥6。</span>
            </li>
            <li>
              <Check size={15} />
              <span>车主验收支付后 T+1 可提现；争议对应金额暂缓，结案后释放或退回。</span>
            </li>
          </ul>
          <div className="rules-example">
            <span>以普通电池单为例</span>
            <p>
              服务基数 ¥{DEMO_TECH_COMMISSION_BASE()}（上门 ¥29 + 工时 ¥55）× 10% = 技术服务费 ¥{formatMoney(example.platformFee)}；
              师傅到手 ¥{formatMoney(example.techPayout)}，配件 ¥260 不参与抽佣。
            </p>
          </div>
          <p className="sheet-disclaimer">
            当前为原型口径。正式上线需明确计价、退款、优惠券、税费与争议规则；具体以城市试点政策为准。
          </p>
          <button type="button" className="primary-button" onClick={onClose}>
            我知道了
          </button>
        </div>
      </BottomSheet>
    )
  }

  if (sheet.type === 'merchant') {
    return (
      <BottomSheet title="门店合作口径" eyebrow="先做履约，再做工具" onClose={onClose}>
        <div className="merchant-sheet">
          <div className="merchant-plan is-free">
            <div>
              <span className="plan-label">基础入驻</span>
              <h3>永久免费</h3>
              <p>门店展示、导航、电话咨询、自然排序。</p>
            </div>
            <span className="plan-check">
              <Check size={15} />
            </span>
          </div>
          <div className="merchant-plan">
            <div>
              <span className="plan-label">门店 Pro · 可选</span>
              <h3>
                ¥69<small>/月</small> <em>或 ¥699/年</em>
              </h3>
              <p>电子质保、库存绑定出库、订单对账、客户回访工具。</p>
            </div>
          </div>
          <div className="merchant-plan">
            <div>
              <span className="plan-label">连锁版 · 可选</span>
              <h3>
                ¥199<small>/月</small> <em>或 ¥1,999/年</em>
              </h3>
              <p>多门店、员工角色、跨店结算与统一对账。</p>
            </div>
          </div>
          <div className="merchant-note">
            <h3>三件现在不做的事</h3>
            <ul>
              <li>认证审核免费、靠标准，不卖认证标；</li>
              <li>本期不开放付费展示位，不卖自然排名；</li>
              <li>未来如开广告：单独标注「广告」，按城市与曝光/点击计费，不捆绑评分。</li>
            </ul>
          </div>
          <p className="sheet-disclaimer">
            SaaS 为第二阶段可选工具；只有真实使用价值、且门店愿意续费时才规模化。本页为原型报价口径，正式合同与发票类目需另行审核。
          </p>
          <SheetActionButtons
            primary="登记合作意向（演示）"
            secondary="先看看到店目录"
            onSecondary={onGoStores}
            onPrimary={() => {
              notify('演示：已记录门店合作意向，顾问会在 1 个工作日内联系。')
              onClose()
            }}
          />
        </div>
      </BottomSheet>
    )
  }

  if (sheet.type === 'vehicle') {
    return (
      <BottomSheet title="我的车辆" eyebrow="档案 · 健康提醒" onClose={onClose}>
        <div className="vehicle-sheet">
          <div className="vehicle-card">
            <div className="vehicle-icon">
              <Bike size={28} />
            </div>
            <div>
              <h3>{DEMO_USER.vehicle}</h3>
              <p>{DEMO_USER.plate} · 已绑定 1 个电池档案</p>
            </div>
          </div>
          <div className="battery-health-card">
            <div>
              <span className="eyebrow-small">电池健康度</span>
              <strong>
                {DEMO_USER.batteryHealth}
                <small>%</small>
              </strong>
              <p>近 3 次充电速度略有下降，建议下次保养时检测电芯一致性。</p>
            </div>
            <div
              className="health-ring"
              style={{
                background: `conic-gradient(var(--brand) ${DEMO_USER.batteryHealth}%, var(--line) 0)`,
              }}
            >
              <span>
                <BatteryCharging size={24} />
              </span>
            </div>
          </div>
          <div className="vehicle-reminders">
            <h3>下次保养提醒</h3>
            <ul>
              <li>
                <span className="reminder-dot" /> 胎压与刹车检查 · 约 14 天后
              </li>
              <li>
                <span className="reminder-dot orange" /> 电池健康复检 · 约 30 天后
              </li>
            </ul>
          </div>
          <p className="sheet-disclaimer">车辆档案与健康度为演示数据；实际产品需取得授权并不得作医学式诊断承诺。</p>
          <button type="button" className="primary-button" onClick={onClose}>
            关闭
          </button>
        </div>
      </BottomSheet>
    )
  }

  if (sheet.type === 'warranty') {
    const warranties = orders.filter(
      (order) => order.status === 'completed' && !order.inspectionOnly,
    )
    return (
      <BottomSheet title="我的质保" eyebrow="电子凭证 · 到期提醒" onClose={onClose}>
        <div className="warranty-sheet">
          {warranties.length === 0 ? (
            <div className="sheet-empty">
              <ShieldCheck size={26} />
              <h3>还没有质保凭证</h3>
              <p>订单完成并支付后，系统会自动生成电子质保。</p>
            </div>
          ) : (
            warranties.map((order) => {
              const sku = SKUS[order.skuId]
              const left = warrantyDaysLeft(order)
              const end = (order.paidAt ?? order.createdAt) + sku.warrantyDays * DAY
              return (
                <div className="warranty-ticket" key={order.id}>
                  <div className="warranty-ticket-top">
                    <div>
                      <span className="eyebrow-small">{sku.shortName}</span>
                      <h3>{sku.partName}</h3>
                      <p>订单 #{order.id}</p>
                    </div>
                    <span className={`ticket-state ${left > 0 ? 'is-valid' : 'is-expired'}`}>
                      {left > 0 ? `剩余 ${left} 天` : '已到期'}
                    </span>
                  </div>
                  <div className="warranty-ticket-foot">
                    <span>有效期至 {formatFullDate(end)}</span>
                    <span>{sku.warrantyDays} 天质保</span>
                  </div>
                </div>
              )
            })
          )}
          <p className="sheet-disclaimer">质保范围与除外责任以正式条款为准；本页展示为原型演示数据。</p>
          <button type="button" className="primary-button" onClick={onClose}>
            知道了
          </button>
        </div>
      </BottomSheet>
    )
  }

  if (sheet.type === 'invoices') {
    const paidOrders = orders.filter((order) => order.paidAt)
    const total = paidOrders.reduce((sum, order) => sum + (order.paidTotal ?? 0), 0)
    return (
      <BottomSheet title="发票与凭证" eyebrow="支付后 7 个工作日内开具" onClose={onClose}>
        <div className="invoice-sheet">
          <div className="invoice-summary">
            <span>已完成订单实付合计</span>
            <strong>
              <small>¥</small>
              {formatMoney(total)}
            </strong>
            <p>{paidOrders.length} 笔订单 · 可申请电子发票</p>
          </div>
          {paidOrders.length === 0 ? (
            <p className="sheet-empty-line">暂无可开票订单。</p>
          ) : (
            <div className="invoice-list">
              {paidOrders.map((order) => (
                <div key={order.id}>
                  <span>
                    <strong>{SKUS[order.skuId].shortName}</strong>
                    <small>
                      #{order.id} · {formatDateTimeWithSeconds(order.paidAt!)}
                    </small>
                  </span>
                  <b>¥{formatWholeMoney(order.paidTotal ?? 0)}</b>
                </div>
              ))}
            </div>
          )}
          <p className="sheet-disclaimer">原型不对接税务系统，不产生真实发票。正式产品的开票主体、类目与税率需按业务实体确定。</p>
          <button
            type="button"
            className="primary-button"
            disabled={paidOrders.length === 0}
            onClick={() => {
              notify('演示：开票申请已记录，电子发票将在 7 个工作日内发送至预留邮箱。')
              onClose()
            }}
          >
            <FileText size={17} /> 申请开具电子发票
          </button>
        </div>
      </BottomSheet>
    )
  }

  if (sheet.type === 'support') {
    return (
      <BottomSheet title="客服与争议" eyebrow="先留证 · 再处理 · 可追溯" onClose={onClose}>
        <div className="support-sheet">
          <button
            type="button"
            className="support-row"
            onClick={() => notify('演示：在线客服服务时间 9:00–21:00，当前会为你转接人工。')}
          >
            <span className="support-icon green">
              <MessageCircle size={19} />
            </span>
            <span>
              <strong>在线客服</strong>
              <small>订单、费用、质保问题咨询</small>
            </span>
            <ChevronRight size={17} />
          </button>
          <button
            type="button"
            className="support-row"
            onClick={() => notify('演示：客服热线 400-000-0000（工作时间 9:00–21:00）。')}
          >
            <span className="support-icon blue">
              <Phone size={19} />
            </span>
            <span>
              <strong>客服热线</strong>
              <small>紧急问题可电话联系</small>
            </span>
            <ChevronRight size={17} />
          </button>
          <button
            type="button"
            className="support-row"
            onClick={() => notify('演示：请在具体订单内发起售后或费用异议，以便关联凭证。')}
          >
            <span className="support-icon orange">
              <ShieldCheck size={19} />
            </span>
            <span>
              <strong>平台介入 / 费用异议</strong>
              <small>进入具体订单后发起，便于关联报价与支付凭证</small>
            </span>
            <ChevronRight size={17} />
          </button>
          <div className="support-sla-card">
            <span className="eyebrow-small">平台介入 SLA · 试点目标</span>
            <div className="sla-grid">
              <div>
                <strong>24h</strong>
                <small>内响应</small>
              </div>
              <div>
                <strong>48h</strong>
                <small>内处理</small>
              </div>
              <div>
                <strong>原路</strong>
                <small>退款退回</small>
              </div>
            </div>
            <p>争议期间的对应结算金额暂缓；师傅需在 24 小时内举证，逾期按用户凭证与平台记录处理。</p>
          </div>
          <p className="sheet-disclaimer">SLA 为试点目标而非法律承诺；正式产品需配置客服人力、工单系统与兜底方案。</p>
        </div>
      </BottomSheet>
    )
  }

  if (sheet.type === 'privacy-settings') {
    return <PrivacySheet onClose={onClose} onReset={onReset} notify={notify} />
  }

  if (sheet.type === 'ai-media') {
    const order = orders.find((item) => item.id === sheet.orderId)
    const preset = AI_PRESETS.find((item) => item.id === order?.aiPresetId)
    return (
      <BottomSheet title="用户提供的材料" eyebrow="仅订单期间可见 · 访问留痕" onClose={onClose}>
        <div className="media-sheet">
          <div className="notice amber-notice compact-notice">
            <LockKeyhole size={16} />
            <p>演示素材；真实产品应加水印、限制下载，并记录访问日志。</p>
          </div>
          {preset ? (
            <>
              <div className="media-transcript">
                <span>
                  <Sparkles size={14} /> AI 语音转写
                </span>
                <p>“{preset.text}”</p>
              </div>
              <div className="media-row large">
                {preset.mediaLabels.map((label, index) => (
                  <MediaThumb key={label} label={label} index={index} />
                ))}
              </div>
              <p className="sheet-disclaimer">
                素材已随订单授权用于现场判断与纠错。若与现场检测不符，请回到作业页标记「AI 有误」。
              </p>
            </>
          ) : (
            <div className="sheet-empty">
              <LockKeyhole size={26} />
              <h3>本单没有 AI 素材</h3>
              <p>车主未使用 AI 预诊，或素材已过保留期。</p>
            </div>
          )}
          <button type="button" className="primary-button" onClick={onClose}>
            已核对，返回作业
          </button>
        </div>
      </BottomSheet>
    )
  }

  // dispute
  const order = orders.find((item) => item.id === sheet.orderId)
  return (
    <BottomSheet title="申请平台介入" eyebrow="先留证，再协商" onClose={onClose}>
      <div className="dispute-sheet">
        <div className="dispute-order">
          <span className="dispute-icon">
            <ShieldCheck size={21} />
          </span>
          <div>
            <small>{order ? `订单 #${order.id}` : '平台售后'}</small>
            <strong>{order ? `${SKUS[order.skuId].name}` : '费用异议 / 售后'}</strong>
          </div>
        </div>
        <div className="dispute-steps">
          <div className="is-current">
            <span>1</span>
            <div>
              <strong>提交申请</strong>
              <small>说明问题与期望处理方式</small>
            </div>
          </div>
          <div>
            <span>2</span>
            <div>
              <strong>平台受理</strong>
              <small>24 小时内响应（试点目标）</small>
            </div>
          </div>
          <div>
            <span>3</span>
            <div>
              <strong>双方举证</strong>
              <small>报价、条码、旧件照片与沟通记录</small>
            </div>
          </div>
          <div>
            <span>4</span>
            <div>
              <strong>核实与处理</strong>
              <small>48 小时内处理；争议金额暂缓结算</small>
            </div>
          </div>
        </div>
        <div className="notice info-notice compact-notice">
          <Info size={16} />
          <p>提交前请先不要重复支付。若已支付，退款将按原支付路径退回；本原型不会产生真实工单或退款。</p>
        </div>
        <SheetActionButtons
          primary="提交平台介入（演示）"
          secondary="先联系客服"
          onSecondary={() => {
            notify('演示：已转接在线客服。')
            onClose()
          }}
          onPrimary={() => {
            notify('演示：平台介入工单已创建，客服将在 24 小时内响应。')
            onClose()
          }}
        />
      </div>
    </BottomSheet>
  )
}

function DEMO_TECH_COMMISSION_BASE(): number {
  return 29 + 55
}

function PrivacySheet({
  onClose,
  onReset,
  notify,
}: {
  onClose: () => void
  onReset: () => void
  notify: (message: string) => void
}) {
  const [location, setLocation] = useState(true)
  const [media, setMedia] = useState(false)
  const [marketing, setMarketing] = useState(false)
  const rows = [
    {
      title: '定位与地图',
      desc: '用于派单距离、导航与动态预计到达时间',
      value: location,
      set: setLocation,
      icon: Gauge,
    },
    {
      title: 'AI 语音 / 图片素材',
      desc: '需单独同意；原始素材 7 天内删除（原型口径）',
      value: media,
      set: setMedia,
      icon: Sparkles,
    },
    {
      title: '营销消息推送',
      desc: '优惠、活动与回访提醒，可随时关闭',
      value: marketing,
      set: setMarketing,
      icon: MessageCircle,
    },
  ]
  return (
    <BottomSheet title="隐私与数据授权" eyebrow="你的选择，随时可以改" onClose={onClose}>
      <div className="privacy-sheet">
        <div className="privacy-rows">
          {rows.map((row) => {
            const Icon = row.icon
            return (
              <div className="privacy-row" key={row.title}>
                <span className="privacy-row-icon">
                  <Icon size={18} />
                </span>
                <div>
                  <strong>{row.title}</strong>
                  <small>{row.desc}</small>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={row.value}
                  aria-label={`${row.title}授权`}
                  className={`privacy-switch ${row.value ? 'is-on' : ''}`}
                  onClick={() => row.set(!row.value)}
                >
                  <span />
                </button>
              </div>
            )
          })}
        </div>
        <div className="privacy-note">
          <LockKeyhole size={15} />
          <p>以上开关仅用于原型演示，不会真正改变系统权限。正式产品需提供撤回同意、注销与数据导出入口。</p>
        </div>
        <button type="button" className="secondary-button full-width" onClick={() => notify('演示：已发送数据导出申请。')}>
          <FileText size={16} /> 申请导出我的数据
        </button>
        <button
          type="button"
          className="danger-text-button"
          onClick={() => {
            onReset()
            onClose()
          }}
        >
          <RotateCcw size={14} /> 清空本地演示数据
        </button>
      </div>
    </BottomSheet>
  )
}
