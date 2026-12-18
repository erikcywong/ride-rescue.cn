import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import {
  Check,
  CheckCheck,
  ChevronDown,
  Clock3,
  GalleryHorizontalEnd,
  Layers,
  ListChecks,
  MoveVertical,
  MousePointerClick,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import { pointFromEvent, type MotionPoint } from './types'
import { Sheet as BottomSheet } from './ui'

/* -------------------------------------------------------------------------- */
/* 01 · 完成反馈按钮                                                           */
/* -------------------------------------------------------------------------- */

export function FeedbackButton({
  className = '',
  disabled = false,
  onClick,
  children,
  successLabel,
  loadingLabel = '正在处理…',
  holdMs = 640,
}: {
  className?: string
  disabled?: boolean
  onClick: (origin: MotionPoint) => void
  children: ReactNode
  successLabel: string
  loadingLabel?: string
  holdMs?: number
}) {
  const [state, setState] = useState<'idle' | 'loading' | 'success'>('idle')
  const timers = useRef<number[]>([])

  useEffect(
    () => () => {
      timers.current.forEach((timer) => window.clearTimeout(timer))
    },
    [],
  )

  const handleClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    if (disabled || state !== 'idle') return
    const origin = pointFromEvent(event)
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const loadDelay = reduce ? 30 : 220
    const successHold = reduce ? 70 : holdMs
    setState('loading')
    timers.current.push(
      window.setTimeout(() => {
        setState('success')
        timers.current.push(
          window.setTimeout(() => {
            setState('idle')
            onClick(origin)
          }, successHold),
        )
      }, loadDelay),
    )
  }

  return (
    <button
      type="button"
      className={`${className} feedback-button`}
      data-state={state}
      disabled={disabled || state !== 'idle'}
      aria-busy={state === 'loading'}
      aria-live="polite"
      onClick={handleClick}
    >
      {state === 'idle' ? (
        children
      ) : state === 'loading' ? (
        <>
          <span className="fb-loading-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>{loadingLabel}</span>
        </>
      ) : (
        <>
          <span className="fb-ripple" aria-hidden="true" />
          <span className="fb-success-mark" aria-hidden="true">
            <Check size={15} strokeWidth={3.2} />
          </span>
          <span>{successLabel}</span>
        </>
      )}
    </button>
  )
}

/* -------------------------------------------------------------------------- */
/* 05 · 惯性滚轮                                                               */
/* -------------------------------------------------------------------------- */

const WHEEL_ITEM_HEIGHT = 46
const WHEEL_VISIBLE = 5

export function InertiaWheel({
  options,
  value,
  onChange,
}: {
  options: readonly string[]
  value: string
  onChange: (value: string) => void
}) {
  const initialIndex = Math.max(0, options.indexOf(value))
  const [index, setIndex] = useState(initialIndex)
  const indexRef = useRef(initialIndex)
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const rafRef = useRef<number | null>(null)

  useLayoutEffect(() => {
    const el = viewportRef.current
    if (el) el.scrollTop = initialIndex * WHEEL_ITEM_HEIGHT
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current)
    }
    // 只在挂载时定位一次；之后完全由滚轮的滚动位置驱动。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const commit = (next: number) => {
    if (indexRef.current === next) return
    indexRef.current = next
    setIndex(next)
    onChange(options[next])
  }

  const handleScroll = () => {
    if (rafRef.current) return
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null
      const el = viewportRef.current
      if (!el) return
      const next = Math.min(options.length - 1, Math.max(0, Math.round(el.scrollTop / WHEEL_ITEM_HEIGHT)))
      commit(next)
    })
  }

  const choose = (next: number) => {
    commit(next)
    viewportRef.current?.scrollTo({ top: next * WHEEL_ITEM_HEIGHT, behavior: 'smooth' })
  }

  return (
    <div
      className="wheel-shell"
      style={{ height: WHEEL_ITEM_HEIGHT * WHEEL_VISIBLE }}
      role="listbox"
      aria-label="选择上门时间，上下滑动并自动吸附"
    >
      <div className="wheel-center-band" aria-hidden="true">
        <ChevronDown size={14} />
        <ChevronDown size={14} />
      </div>
      <div className="wheel-viewport" ref={viewportRef} onScroll={handleScroll}>
        <div style={{ height: WHEEL_ITEM_HEIGHT * 2 }} aria-hidden="true" />
        {options.map((option, i) => {
          const distance = Math.abs(i - index)
          const opacity = Math.max(0.22, 1 - distance * 0.27)
          const scale = Math.max(0.78, 1 - distance * 0.065)
          return (
            <button
              type="button"
              key={option}
              role="option"
              aria-selected={i === index}
              className={`wheel-item ${i === index ? 'is-selected' : ''}`}
              style={{
                height: WHEEL_ITEM_HEIGHT,
                opacity,
                transform: `scale(${scale})`,
              }}
              onClick={() => choose(i)}
            >
              <span>{option}</span>
              {i === 0 ? <small>约 12–18 分钟</small> : null}
            </button>
          )
        })}
        <div style={{ height: WHEEL_ITEM_HEIGHT * 2 }} aria-hidden="true" />
      </div>
    </div>
  )
}

export function TimeWheelSheet({
  value,
  options,
  onClose,
  onConfirm,
}: {
  value: string
  options: readonly string[]
  onClose: () => void
  onConfirm: (value: string) => void
}) {
  const [selected, setSelected] = useState(value)
  return (
    <BottomSheet title="选择上门时间" eyebrow="上下滑动 · 松手自动吸附到中线" onClose={onClose}>
      <div className="wheel-sheet">
        <div className="wheel-intro">
          <span className="wheel-intro-icon">
            <Clock3 size={18} />
          </span>
          <p>
            选择一个方便的时间。
            <small>演示里只记录预约；实际可预约时段由附近师傅排班决定。</small>
          </p>
        </div>
        <InertiaWheel options={options} value={selected} onChange={setSelected} />
        <div className="wheel-selected-row">
          <span>已选时间</span>
          <strong>{selected === '尽快上门' ? '尽快上门 · 约 12–18 分钟' : selected}</strong>
        </div>
        <button type="button" className="primary-button" onClick={() => onConfirm(selected)}>
          <Check size={17} /> 确认时间
        </button>
        <p className="sheet-disclaimer">滚轮使用原生惯性滚动 + 纵向 scroll-snap；点击选项也会平滑滑到中线。</p>
      </div>
    </BottomSheet>
  )
}

/* -------------------------------------------------------------------------- */
/* 交互亮点索引（给评审/体验者看的地图）                                       */
/* -------------------------------------------------------------------------- */

export interface InteractionGuideItem {
  id: string
  title: string
  where: string
  description: string
  icon: LucideIcon
  tone: 'lime' | 'orange' | 'blue' | 'mint' | 'lavender' | 'sand'
}

export const INTERACTION_GUIDE: InteractionGuideItem[] = [
  {
    id: '01',
    title: '完成反馈按钮',
    where: '发布需求 · 确认报价 · 验收支付 · 提交评价 · 师傅作业',
    description: '点击后先进入加载态，再弹出勾选动效与扩散光环；成功态停留片刻，才进入下一步。',
    icon: CheckCheck,
    tone: 'lime',
  },
  {
    id: '02',
    title: '勾选联动',
    where: 'AI 预诊授权 · 下单协议',
    description: '勾选后，勾子绘出、链条点亮、关联权益逐项打勾，下方主按钮同时解锁高亮。',
    icon: ListChecks,
    tone: 'mint',
  },
  {
    id: '03',
    title: '叠卡展开',
    where: '首页 ·「先报价，再动手」',
    description: '三张价格保障卡叠放；点任意一张，它滑到最前并展开，其余两张收成卡片边。',
    icon: Layers,
    tone: 'orange',
  },
  {
    id: '04',
    title: '吸附卡加画线',
    where: '首页 ·「附近认证师傅」',
    description: '横向滑动时卡片自动吸附居中，当前卡的「认证 → 责任险」手绘连线随之描出。',
    icon: GalleryHorizontalEnd,
    tone: 'blue',
  },
  {
    id: '05',
    title: '惯性滚轮',
    where: '下单页 ·「上门时间」→ 更改',
    description: '上下滑动或滚轮滚动带惯性，松手自动停在中线；确认后写入订单的预约时间。',
    icon: MoveVertical,
    tone: 'lavender',
  },
  {
    id: '06',
    title: '圆形扩散转场',
    where: 'AI 入口 → 预诊 → 下单 → 报价 → 支付 · 主流程前进',
    description: '基于 View Transitions API：新页面以点击位置为圆心，用 clip-path 圆形揭开；降级动效时直接切换。',
    icon: MousePointerClick,
    tone: 'sand',
  },
]

const VIDEO_SOURCE_URL = 'https://weixin.qq.com/sph/AXpTxQX0rh'

export function InteractionsGuide({
  onClose,
}: {
  onClose: () => void
}) {
  return (
    <BottomSheet title="6 个交互亮点" eyebrow="来自视频号的 6 个高级交互 · 已按秒到修场景重做" onClose={onClose}>
      <div className="interaction-guide">
        <div className="interaction-guide-intro">
          <span className="interaction-guide-icon">
            <Sparkles size={18} />
          </span>
          <p>
            不只是“能用”，还要让每一次点击有回应。
            <small>按下面的位置去试一试；它们都服务于报价透明、履约可信与下单效率，而不是装饰。</small>
          </p>
        </div>
        <a className="video-source-card" href={VIDEO_SOURCE_URL} target="_blank" rel="noreferrer">
          <span className="video-source-badge">视频号</span>
          <span className="video-source-copy">
            <strong>《让AI做的App和小程序更精致的6个交互》</strong>
            <small>@我叫-西瓜同学 · 点击查看原视频；以下按公开预览里的 6 个交互关键词重做</small>
          </span>
          <span className="video-source-arrow" aria-hidden="true">
            ↗
          </span>
        </a>
        <ol>
          {INTERACTION_GUIDE.map((item) => {
            const Icon = item.icon
            return (
              <li key={item.id}>
                <span className={`guide-index tone-${item.tone}`}>{item.id}</span>
                <span className="guide-copy">
                  <strong>
                    <Icon size={15} /> {item.title}
                  </strong>
                  <small>{item.where}</small>
                  <p>{item.description}</p>
                </span>
              </li>
            )
          })}
        </ol>
        <p className="sheet-disclaimer">
          交互关键词参考视频号 @我叫-西瓜同学《让AI做的App和小程序更精致的6个交互》：完成反馈按钮、勾选联动、叠卡展开、吸附卡加画线、惯性滚轮、圆形扩散转场。公开预览只提供标题与关键词，未取得完整视频画面；本页仅借鉴交互思路，未使用视频画面或素材。
        </p>
        <button type="button" className="primary-button" onClick={onClose}>
          去试试这 6 个细节
        </button>
      </div>
    </BottomSheet>
  )
}
