import { useEffect, type ReactNode } from 'react'
import {
  ArrowLeft,
  Bike,
  Home,
  Store,
  UserRound,
  Wrench,
  X,
  ClipboardList,
  type LucideIcon,
} from 'lucide-react'

export function BrandMark({ size = 44 }: { size?: number }) {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role="img"
      aria-label="秒到修标志"
    >
      <rect width="48" height="48" rx="15" fill="#D9F86A" />
      <path d="M27 6 12 27h10l-1 15 16-23H27V6Z" fill="#0C5142" />
    </svg>
  )
}

export function StatusBar() {
  return (
    <div className="status-bar fake-status" aria-hidden="true">
      <span className="status-time">9:41</span>
      <div className="status-icons">
        <svg viewBox="0 0 18 12" width="17" height="11">
          <rect x="0" y="8" width="3" height="4" rx="1" fill="currentColor" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="currentColor" />
          <rect x="10" y="3" width="3" height="9" rx="1" fill="currentColor" />
          <rect x="15" y="0" width="3" height="12" rx="1" fill="currentColor" />
        </svg>
        <svg viewBox="0 0 16 12" width="15" height="11">
          <path d="M1 4.2a10 10 0 0 1 14 0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M3.7 6.9a6.2 6.2 0 0 1 8.6 0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="8" cy="10" r="1.4" fill="currentColor" />
        </svg>
        <svg viewBox="0 0 26 12" width="24" height="11">
          <rect x="0.7" y="0.7" width="21" height="10.6" rx="3" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.55" />
          <rect x="2.5" y="2.5" width="16" height="7" rx="1.6" fill="currentColor" />
          <rect x="23" y="4" width="2.4" height="4" rx="1.2" fill="currentColor" opacity="0.55" />
        </svg>
      </div>
    </div>
  )
}

interface TopBarProps {
  title: string
  eyebrow?: string
  subtitle?: string
  onBack: () => void
  right?: ReactNode
}

export function TopBar({ title, eyebrow, subtitle, onBack, right }: TopBarProps) {
  return (
    <header className="top-bar">
      <button type="button" className="icon-button" onClick={onBack} aria-label="返回">
        <ArrowLeft size={20} strokeWidth={2.3} />
      </button>
      <div className="top-bar-copy">
        {eyebrow ? <span className="top-eyebrow">{eyebrow}</span> : null}
        <h1>{title}</h1>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {right ? <div className="top-bar-right">{right}</div> : null}
    </header>
  )
}

export interface NavItem {
  id: string
  label: string
  icon: LucideIcon
  active: boolean
  onClick: () => void
}

export function userNavItems(
  screen: string,
  go: (screen: 'home' | 'orders' | 'stores' | 'profile') => void,
): NavItem[] {
  return [
    { id: 'home', label: '首页', icon: Home, active: screen === 'home', onClick: () => go('home') },
    {
      id: 'orders',
      label: '订单',
      icon: ClipboardList,
      active: screen === 'orders',
      onClick: () => go('orders'),
    },
    { id: 'stores', label: '门店', icon: Store, active: screen === 'stores', onClick: () => go('stores') },
    { id: 'profile', label: '我的', icon: UserRound, active: screen === 'profile', onClick: () => go('profile') },
  ]
}

export function techNavItems(
  screen: string,
  go: (screen: 'tech-home' | 'tech-job' | 'tech-me') => void,
): NavItem[] {
  return [
    {
      id: 'tech-home',
      label: '工作台',
      icon: Bike,
      active: screen === 'tech-home',
      onClick: () => go('tech-home'),
    },
    {
      id: 'tech-job',
      label: '作业',
      icon: Wrench,
      active: screen === 'tech-job',
      onClick: () => go('tech-job'),
    },
    {
      id: 'tech-me',
      label: '我的',
      icon: UserRound,
      active: screen === 'tech-me',
      onClick: () => go('tech-me'),
    },
  ]
}

export function BottomNav({ items }: { items: NavItem[] }) {
  return (
    <nav className="bottom-nav" aria-label="主导航">
      {items.map((item) => {
        const Icon = item.icon
        return (
          <button
            key={item.id}
            type="button"
            className={`nav-item ${item.active ? 'is-active' : ''}`}
            onClick={item.onClick}
            aria-current={item.active ? 'page' : undefined}
          >
            <span className="nav-icon">
              <Icon size={21} strokeWidth={item.active ? 2.5 : 2} />
            </span>
            <span>{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}

interface SheetProps {
  title: string
  eyebrow?: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}

export function Sheet({ title, eyebrow, onClose, children, footer }: SheetProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div className="sheet-layer">
      <button type="button" className="sheet-scrim" aria-label="关闭弹窗" onClick={onClose} />
      <section className="sheet-panel" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-handle" aria-hidden="true" />
        <header className="sheet-head">
          <div>
            {eyebrow ? <span className="sheet-eyebrow">{eyebrow}</span> : null}
            <h2>{title}</h2>
          </div>
          <button type="button" className="icon-button soft" onClick={onClose} aria-label="关闭">
            <X size={18} />
          </button>
        </header>
        <div className="sheet-body">{children}</div>
        {footer ? <div className="sheet-footer">{footer}</div> : null}
      </section>
    </div>
  )
}

export function ProgressSteps({ labels, current }: { labels: string[]; current: number }) {
  return (
    <ol className="progress-steps" aria-label={`当前进度：第 ${Math.min(current + 1, labels.length)} 步，共 ${labels.length} 步`}>
      {labels.map((label, index) => {
        const state = index < current ? 'done' : index === current ? 'current' : 'todo'
        return (
          <li key={label} className={`progress-step is-${state}`}>
            <span className="progress-dot">{index < current ? '✓' : index + 1}</span>
            <span className="progress-label">{label}</span>
          </li>
        )
      })}
    </ol>
  )
}

export function MiniMap() {
  return (
    <div className="mini-map" role="img" aria-label="示意地图：陈师傅距你约 0.8 公里，正在沿科技南路赶来">
      <svg viewBox="0 0 350 176" aria-hidden="true">
        <rect width="350" height="176" fill="#ECF1E7" />
        <path d="M0 42 H350 M0 102 H350 M82 0 V176 M244 0 V176" stroke="#DCE5D7" strokeWidth="16" />
        <path d="M0 42 H350 M0 102 H350 M82 0 V176 M244 0 V176" stroke="#F9FAF6" strokeWidth="8" />
        <path d="M-20 138 C70 128, 120 154, 192 116 S300 90, 370 82" stroke="#F7F8F3" strokeWidth="9" fill="none" />
        <path d="M-20 138 C70 128, 120 154, 192 116 S300 90, 370 82" stroke="#E1E7DA" strokeWidth="1" strokeDasharray="5 6" fill="none" />
        <rect x="96" y="55" width="46" height="35" rx="7" fill="#DDE8D4" />
        <rect x="151" y="58" width="72" height="29" rx="7" fill="#E4EBDE" />
        <rect x="262" y="53" width="62" height="36" rx="8" fill="#DCE8D7" />
        <rect x="96" y="112" width="78" height="44" rx="8" fill="#E3ECDD" />
        <rect x="258" y="112" width="68" height="44" rx="8" fill="#DEE9D8" />
        <text x="105" y="77" fontSize="9" fill="#6D7C71" fontFamily="inherit">科技园</text>
        <text x="262" y="75" fontSize="9" fill="#6D7C71" fontFamily="inherit">科苑路</text>
        <path
          className="map-route"
          d="M58 127 C106 127, 126 98, 174 98 S238 77, 278 70"
          fill="none"
          stroke="#0C5142"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="1 7"
        />
        <circle cx="58" cy="127" r="15" fill="#0C5142" opacity="0.1" className="map-pulse" />
        <circle cx="58" cy="127" r="8" fill="#0C5142" stroke="#fff" strokeWidth="2.5" />
        <g transform="translate(38, 94)">
          <rect width="40" height="23" rx="11.5" fill="#0C5142" />
          <text x="20" y="15.5" textAnchor="middle" fontSize="10" fill="#fff" fontWeight="700" fontFamily="inherit">陈师傅</text>
        </g>
        <g transform="translate(272, 35)">
          <rect width="50" height="24" rx="12" fill="#D9F86A" />
          <text x="25" y="16" textAnchor="middle" fontSize="10" fill="#12271F" fontWeight="700" fontFamily="inherit">你的位置</text>
        </g>
        <path d="M278 74 L289 58" stroke="#9DB62E" strokeWidth="1.5" />
        <circle cx="278" cy="70" r="7" fill="#12271F" stroke="#fff" strokeWidth="2.4" />
        <circle cx="278" cy="70" r="2.2" fill="#D9F86A" />
        <circle r="4" fill="#fff" stroke="#0C5142" strokeWidth="2.5">
          <animateMotion dur="5s" repeatCount="indefinite" rotate="auto" path="M58 127 C106 127, 126 98, 174 98 S238 77, 278 70" />
        </circle>
      </svg>
      <span className="map-note">示意图 · 非真实导航</span>
    </div>
  )
}

