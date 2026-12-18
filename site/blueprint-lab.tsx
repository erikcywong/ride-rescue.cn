import { useState, type CSSProperties } from 'react'
import {
  ArrowRight,
  ChevronRight,
  CreditCard,
  Layers,
  ReceiptText,
  Wrench,
  Zap,
} from 'lucide-react'

/* -------------------------------------------------------------------------- */
/* Data                                                                        */
/* -------------------------------------------------------------------------- */

type RangeKey = 'today' | 'week' | 'month'
type RegionKey = 'shenzhen' | 'chengdu' | 'hangzhou'
type StatusKey = 'online' | 'busy' | 'rest'
type NavKey = 'overview' | 'orders' | 'techs' | 'income'

const RANGE_OPTIONS: { id: RangeKey; label: string }[] = [
  { id: 'today', label: '今日' },
  { id: 'week', label: '本周' },
  { id: 'month', label: '本月' },
]

const RANGE_LABELS: Record<RangeKey, string[]> = {
  today: ['09', '11', '13', '15', '17', '19', '21'],
  week: ['一', '二', '三', '四', '五', '六', '日'],
  month: ['W1', 'W2', 'W3', 'W4', 'W5'],
}

const RANGE_FACTOR: Record<RangeKey, { orders: number; revenue: number; completionDelta: number; etaDelta: number }> = {
  today: { orders: 1, revenue: 1, completionDelta: 0, etaDelta: 0 },
  week: { orders: 6.2, revenue: 5.9, completionDelta: -0.2, etaDelta: 1 },
  month: { orders: 26.4, revenue: 25.3, completionDelta: -0.1, etaDelta: 0 },
}

const REGION_ORDER: RegionKey[] = ['shenzhen', 'chengdu', 'hangzhou']

const REGION_DATA: Record<
  RegionKey,
  {
    label: string
    badge: string
    orders: number
    completion: number
    eta: number
    revenue: number
    online: number
    demand: Record<RangeKey, number[]>
    queue: { id: string; title: string; meta: string; state: string; tone: 'warn' | 'blue' | 'soft' }[]
    techs: { name: string; tag: string; state: 'online' | 'road' | 'busy'; note: string }[]
    insight: string
  }
> = {
  shenzhen: {
    label: '深圳 · 科技园',
    badge: '晚高峰',
    orders: 128,
    completion: 96.4,
    eta: 14,
    revenue: 36840,
    online: 8,
    demand: {
      today: [32, 48, 41, 74, 88, 62, 51],
      week: [212, 248, 236, 289, 301, 274, 189],
      month: [1080, 1240, 1160, 1320, 910],
    },
    queue: [
      { id: 'SM-031', title: '电池充不进电', meta: '陈女士 · 科技南路', state: '待确认报价', tone: 'warn' },
      { id: 'SM-030', title: '后轮爆胎', meta: '刘先生 · 科苑路', state: '维修中', tone: 'blue' },
      { id: 'SM-029', title: '刹车异响', meta: '王女士 · 深南大道', state: '已接单', tone: 'soft' },
    ],
    techs: [
      { name: '陈师傅', tag: '电池 · 电机', state: 'online', note: '距你 0.8 km' },
      { name: '李师傅', tag: '轮胎 · 电路', state: 'road', note: '约 8–15 分钟' },
    ],
    insight: '晚高峰需求集中在 17–19 时，电池故障咨询比昨日同期高 12%。',
  },
  chengdu: {
    label: '成都 · 高新区',
    badge: '午间平稳',
    orders: 86,
    completion: 95.1,
    eta: 17,
    revenue: 24180,
    online: 6,
    demand: {
      today: [19, 33, 27, 44, 58, 71, 49],
      week: [160, 182, 171, 205, 233, 264, 221],
      month: [820, 900, 940, 1040, 760],
    },
    queue: [
      { id: 'CD-018', title: '仪表盘不亮', meta: '赵女士 · 天府三街', state: '待检测', tone: 'warn' },
      { id: 'CD-017', title: '充电跳闸', meta: '何先生 · 交子大道', state: '已接单', tone: 'soft' },
      { id: 'CD-016', title: '电机异响', meta: '唐女士 · 锦城大道', state: '已完成', tone: 'blue' },
    ],
    techs: [
      { name: '周师傅', tag: '电路 · 充电', state: 'online', note: '距你 1.2 km' },
      { name: '罗师傅', tag: '电池 · 电机', state: 'busy', note: '当前作业中' },
    ],
    insight: '午间平稳，充电器与线路类问题占比提升；周三工单量最高。',
  },
  hangzhou: {
    label: '杭州 · 西湖',
    badge: '周末出游',
    orders: 104,
    completion: 97.2,
    eta: 12,
    revenue: 30260,
    online: 7,
    demand: {
      today: [21, 36, 52, 66, 59, 77, 84],
      week: [210, 224, 247, 233, 279, 302, 288],
      month: [950, 1120, 1080, 1260, 1020],
    },
    queue: [
      { id: 'HZ-024', title: '刹车偏软', meta: '周女士 · 文三路', state: '待确认报价', tone: 'warn' },
      { id: 'HZ-023', title: '电池续航骤降', meta: '沈先生 · 古墩路', state: '维修中', tone: 'blue' },
      { id: 'HZ-022', title: '车把松动', meta: '叶女士 · 学院路', state: '已接单', tone: 'soft' },
    ],
    techs: [
      { name: '方师傅', tag: '刹车 · 车架', state: 'online', note: '距你 0.9 km' },
      { name: '沈师傅', tag: '电池 · 电路', state: 'road', note: '约 6–12 分钟' },
    ],
    insight: '周末西湖片区出行升温，17 时后订单抬头；刹车与续航类问题最多。',
  },
}

const STATUS_ORDER: StatusKey[] = ['online', 'busy', 'rest']
const STATUS_META: Record<
  StatusKey,
  { label: string; hint: string; next: string; tone: string }
> = {
  online: { label: '接单中', hint: '新的附近订单会自动进来。', next: '切换为忙碌', tone: 'online' },
  busy: { label: '忙碌中', hint: '正在处理 1 单，暂停派新单。', next: '切换为休息', tone: 'busy' },
  rest: { label: '休息中', hint: '不接收新单，已有作业保留。', next: '恢复接单', tone: 'rest' },
}

const NAV_ITEMS: { id: NavKey; label: string; icon: typeof Layers }[] = [
  { id: 'overview', label: '总览', icon: Layers },
  { id: 'orders', label: '订单', icon: ReceiptText },
  { id: 'techs', label: '师傅', icon: Wrench },
  { id: 'income', label: '收入', icon: CreditCard },
]

const compactMoney = (value: number) =>
  value >= 100_000 ? `¥${(value / 10_000).toFixed(1)}万` : `¥${value.toLocaleString('zh-CN')}`

/* -------------------------------------------------------------------------- */
/* Video B · six dashboard layout studies                                      */
/* -------------------------------------------------------------------------- */

type LayoutVariant = 'trio' | 'glass' | 'hero' | 'bento' | 'split' | 'editorial'

const LAYOUT_STYLES: { id: LayoutVariant; no: string; name: string; tag: string; desc: string }[] = [
  {
    id: 'trio',
    no: '01',
    name: '深色三列',
    tag: 'DARK TRIO',
    desc: '导航、主指标、行动队列三栏分工；暗底把注意力留给数字。',
  },
  {
    id: 'glass',
    no: '02',
    name: '彩色雾面玻璃',
    tag: 'FROST GLASS',
    desc: '蓝紫青渐变 + 半透明磨砂卡片，用光斑、模糊和细描边拉开层次。',
  },
  {
    id: 'hero',
    no: '03',
    name: '大图主视觉',
    tag: 'HERO FIRST',
    desc: '先给一句主张，再给一个数字；让主视觉承担第一眼的情绪。',
  },
  {
    id: 'bento',
    no: '04',
    name: '创意数据布局',
    tag: 'BENTO GRID',
    desc: 'Bento 混排卡片，用大小、留白与跨列制造视觉节奏。',
  },
  {
    id: 'split',
    no: '05',
    name: '左右对话式',
    tag: 'SPLIT BRIEF',
    desc: '左边是一句结论，右边是三行证据，适合日报与复盘。',
  },
  {
    id: 'editorial',
    no: '06',
    name: '编辑台账',
    tag: 'EDITORIAL',
    desc: '大字数字、细分隔线、表格化清单，像一张运营小报。',
  },
]

function SparkBars({ values, className = '' }: { values: number[]; className?: string }) {
  const max = Math.max(...values)
  return (
    <span className={`lp-sparkbars ${className}`} aria-hidden="true">
      {values.map((v, i) => (
        <i key={i} style={{ height: `${Math.round((v / max) * 100)}%` }} />
      ))}
    </span>
  )
}

function LayoutPreview({ variant }: { variant: LayoutVariant }) {
  if (variant === 'trio') {
    return (
      <div className="lp lp-trio" aria-hidden="true">
        <div className="lp-trio-side">
          <span className="lp-logo">
            <Zap size={9} /> 秒到修
          </span>
          <span className="is-current">
            <Layers size={9} /> 总览
          </span>
          <span>
            <ReceiptText size={9} /> 订单
          </span>
          <span>
            <Wrench size={9} /> 师傅
          </span>
          <span>
            <CreditCard size={9} /> 收入
          </span>
          <span className="lp-side-status">
            <i /> 接单中
          </span>
        </div>
        <div className="lp-trio-main">
          <small>今日运营</small>
          <strong>
            128 <em>单</em>
          </strong>
          <SparkBars values={[32, 48, 41, 74, 88, 62, 51]} />
          <div className="lp-trio-kpis">
            <span>
              完成率 <b>96.4%</b>
            </span>
            <span>
              响应 <b>14 min</b>
            </span>
          </div>
        </div>
        <div className="lp-trio-rail">
          <div>
            <small>待确认</small>
            <b>04</b>
          </div>
          <div>
            <small>在线师傅</small>
            <b>08</b>
          </div>
          <p>陈师傅 · 距你 0.8 km</p>
          <p>李师傅 · 赶路中</p>
        </div>
      </div>
    )
  }
  if (variant === 'glass') {
    return (
      <div className="lp lp-glass" aria-hidden="true">
        <i className="lp-glass-orb orb-one" />
        <i className="lp-glass-orb orb-two" />
        <div className="lp-glass-title">
          <small>FROSTED / LIVE</small>
          <b>运营光感</b>
        </div>
        <div className="lp-glass-grid">
          <div className="lp-glass-card">
            <small>今日订单</small>
            <strong>128</strong>
            <span>↑ 8.2%</span>
          </div>
          <div className="lp-glass-card">
            <small>完成率</small>
            <strong>96.4<em>%</em></strong>
            <span>稳定</span>
          </div>
          <div className="lp-glass-card wide">
            <small>需求热度 / 17 时</small>
            <SparkBars values={[32, 48, 41, 74, 88, 62, 51]} />
          </div>
        </div>
      </div>
    )
  }
  if (variant === 'hero') {
    return (
      <div className="lp lp-hero" aria-hidden="true">
        <div className="lp-hero-cover">
          <span className="lp-hero-tag">城市急救网络 · 24H</span>
          <h4>
            坏了别慌，
            <br />
            <em>先报价。</em>
          </h4>
          <span className="lp-hero-pill">
            <i /> 128 单正在履约
          </span>
        </div>
        <div className="lp-hero-strip">
          <div>
            <small>平均响应</small>
            <b>14 min</b>
          </div>
          <div>
            <small>认证师傅</small>
            <b>08 位</b>
          </div>
          <div>
            <small>完成率</small>
            <b>96.4%</b>
          </div>
        </div>
      </div>
    )
  }
  if (variant === 'bento') {
    return (
      <div className="lp lp-bento" aria-hidden="true">
        <div className="lp-bento-cell a">
          <small>今日订单</small>
          <strong>128</strong>
          <span>↑ 8.2% 环比</span>
        </div>
        <div className="lp-bento-cell b">
          <div className="lp-ring">
            <span>96</span>
            <small>%</small>
          </div>
          <small>履约完成率</small>
        </div>
        <div className="lp-bento-cell c">
          <small>需求趋势</small>
          <SparkBars values={[32, 48, 41, 74, 88, 62, 51]} />
        </div>
        <div className="lp-bento-cell d">
          <small>平台技术服务费</small>
          <strong>¥36,840</strong>
          <span>演示数据</span>
        </div>
        <div className="lp-bento-cell e">
          <Wrench size={11} /> 8 位师傅在线
        </div>
      </div>
    )
  }
  if (variant === 'split') {
    return (
      <div className="lp lp-split" aria-hidden="true">
        <div className="lp-split-left">
          <span>今日简报 / 03</span>
          <h4>
            三个数字，
            <br />
            看懂今天。
          </h4>
          <p>蓝点代表正在履约；一条主线，三种视角。</p>
          <div>
            <em>晚高峰</em>
            <em>8 位在线</em>
          </div>
        </div>
        <div className="lp-split-right">
          <div>
            <span>01</span>
            <b>128 单</b>
            <small>今日新增</small>
            <ChevronRight size={11} />
          </div>
          <div>
            <span>02</span>
            <b>96.4%</b>
            <small>履约完成率</small>
            <ChevronRight size={11} />
          </div>
          <div>
            <span>03</span>
            <b>14 min</b>
            <small>平均响应</small>
            <ChevronRight size={11} />
          </div>
        </div>
      </div>
    )
  }
  return (
    <div className="lp lp-editorial" aria-hidden="true">
      <div className="lp-edit-top">
        <span>秒到修 / DAILY LEDGER</span>
        <span>NO. 128</span>
      </div>
      <div className="lp-edit-title">
        今日服务台账 <small>2026.12</small>
      </div>
      <div className="lp-edit-grid">
        <div className="lp-edit-big">
          <small>平台技术服务费</small>
          <strong>¥36,840</strong>
          <span>上门服务费 + 工时费，按规则计算</span>
        </div>
        <div className="lp-edit-table">
          <div>
            <span>今日订单</span>
            <b>128</b>
          </div>
          <div>
            <span>履约完成率</span>
            <b>96.4%</b>
          </div>
          <div>
            <span>平均响应</span>
            <b>14 min</b>
          </div>
          <div>
            <span>在线师傅</span>
            <b>08</b>
          </div>
        </div>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Video C · four advanced dashboard interactions                              */
/* -------------------------------------------------------------------------- */

function DashboardBoard() {
  const [regionKey, setRegionKey] = useState<RegionKey>('shenzhen')
  const [range, setRange] = useState<RangeKey>('today')
  const [statusKey, setStatusKey] = useState<StatusKey>('online')
  const [nav, setNav] = useState<NavKey>('overview')

  const region = REGION_DATA[regionKey]
  const factor = RANGE_FACTOR[range]
  const data = {
    orders: Math.round(region.orders * factor.orders),
    completion: Number((region.completion + factor.completionDelta).toFixed(1)),
    eta: region.eta + factor.etaDelta,
    revenue: Math.round(region.revenue * factor.revenue),
    bars: region.demand[range],
  }
  const maxBar = Math.max(...data.bars)
  const barLabels = RANGE_LABELS[range]
  const status = STATUS_META[statusKey]
  const activeNavIndex = NAV_ITEMS.findIndex((item) => item.id === nav)
  const activeNav = NAV_ITEMS[activeNavIndex] ?? NAV_ITEMS[0]
  const cycleStatus = () => {
    setStatusKey(STATUS_ORDER[(STATUS_ORDER.indexOf(statusKey) + 1) % STATUS_ORDER.length])
  }

  return (
    <div className="lab-board">
      <div className="lab-board-top">
        <div className="lab-board-brand">
          <span className="lab-board-mark">
            <Zap size={15} />
          </span>
          <div>
            <strong>即时维修 · 演示控制台</strong>
            <small>LIVE PROTOTYPE · 全部为演示数据</small>
          </div>
        </div>
        <div className="lab-controls">
          <div className="lab-control-group">
            <span className="lab-control-label">跨区域状态同步</span>
            <div className="lab-tabs lab-region-tabs" role="tablist" aria-label="切换片区">
              {REGION_ORDER.map((key) => (
                <button
                  type="button"
                  role="tab"
                  aria-selected={regionKey === key}
                  className={regionKey === key ? 'is-active' : ''}
                  key={key}
                  onClick={() => setRegionKey(key)}
                >
                  {REGION_DATA[key].label.split(' · ')[0]}
                </button>
              ))}
            </div>
          </div>
          <div className="lab-control-group">
            <span className="lab-control-label">多组件数据联动</span>
            <div className="lab-tabs lab-range-tabs" role="tablist" aria-label="切换时间范围">
              {RANGE_OPTIONS.map((item) => (
                <button
                  type="button"
                  role="tab"
                  aria-selected={range === item.id}
                  className={range === item.id ? 'is-active' : ''}
                  key={item.id}
                  onClick={() => setRange(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="lab-board-summary" aria-live="polite">
        <span>
          <i className="lab-summary-dot" /> {region.label}
        </span>
        <span>{region.badge}</span>
        <span>
          {RANGE_OPTIONS.find((item) => item.id === range)?.label} · 数据已同步到 KPI、图表、队列和详情
        </span>
      </div>

      <div className="lab-board-grid">
        <div className="lab-stat-grid">
          <article className="lab-stat lab-stat-hero">
            <span className="lab-stat-label">
              {region.label} · {RANGE_OPTIONS.find((item) => item.id === range)?.label}订单
            </span>
            <strong>
              {data.orders.toLocaleString('zh-CN')}
              <small>单</small>
            </strong>
            <span className="lab-trend">演示指标 ↑ 8.2%</span>
          </article>
          <article className="lab-stat">
            <span className="lab-stat-label">履约完成率</span>
            <strong>
              {data.completion}
              <small>%</small>
            </strong>
            <span className="lab-meter">
              <i style={{ width: `${Math.min(100, data.completion)}%` }} />
            </span>
          </article>
          <article className="lab-stat">
            <span className="lab-stat-label">平均响应</span>
            <strong>
              {data.eta}
              <small>分钟</small>
            </strong>
            <span className="lab-stat-note">动态预估 · 非时效承诺</span>
          </article>
          <article className="lab-stat">
            <span className="lab-stat-label">平台技术服务费</span>
            <strong>{compactMoney(data.revenue)}</strong>
            <span className="lab-stat-note">仅按实收上门费 + 工时费</span>
          </article>
        </div>

        <article className="lab-card lab-chart">
          <header className="lab-card-head">
            <div>
              <span className="lab-card-kicker">DEMAND / {RANGE_OPTIONS.find((item) => item.id === range)?.label}</span>
              <h4>需求热度</h4>
            </div>
            <span className="lab-card-tag">7 个时间片</span>
          </header>
          <div className="lab-bars" role="img" aria-label={`${region.label}需求热度柱状图`}>
            {data.bars.map((value, index) => (
              <div className="lab-bar-col" key={`${range}-${index}`}>
                <span>{value}</span>
                <i style={{ height: `${Math.max(12, Math.round((value / maxBar) * 100))}%` }} />
                <small>{barLabels[index] ?? index + 1}</small>
              </div>
            ))}
          </div>
          <p className="lab-card-foot">切换上面的时间范围：柱形高度、订单数、完成率、响应与收入一起更新。</p>
        </article>

        <article className="lab-card lab-queue">
          <header className="lab-card-head">
            <div>
              <span className="lab-card-kicker">QUEUE / {region.badge}</span>
              <h4>最近订单</h4>
            </div>
            <ReceiptText size={15} />
          </header>
          <ul className="lab-queue-list">
            {region.queue.map((item) => (
              <li key={item.id}>
                <span className={`lab-queue-dot ${item.tone}`} />
                <div>
                  <strong>{item.title}</strong>
                  <small>
                    {item.id} · {item.meta}
                  </small>
                </div>
                <span className={`lab-queue-state ${item.tone}`}>{item.state}</span>
              </li>
            ))}
          </ul>
        </article>

        <article className="lab-card lab-techs">
          <header className="lab-card-head">
            <div>
              <span className="lab-card-kicker">NEARBY / CREW</span>
              <h4>附近师傅</h4>
            </div>
            <span className="lab-online-count">
              <i /> {region.online} 位在线
            </span>
          </header>
          <div className="lab-tech-list">
            {region.techs.map((tech) => (
              <div className="lab-tech-row" key={tech.name}>
                <span className="lab-tech-avatar">{tech.name.slice(0, 1)}</span>
                <div>
                  <strong>{tech.name}</strong>
                  <small>{tech.tag}</small>
                </div>
                <span className={`lab-tech-state ${tech.state}`}>{tech.note}</span>
              </div>
            ))}
          </div>
        </article>

        <button
          type="button"
          className={`lab-card lab-status lab-status-${status.tone}`}
          onClick={cycleStatus}
          aria-label={`当前状态：${status.label}。点击${status.next}`}
        >
          <span className="lab-card-kicker">卡片状态切换 / MY STATUS</span>
          <span className="lab-status-main">
            <i className="lab-status-dot" />
            <strong>{status.label}</strong>
          </span>
          <span className="lab-status-hint">{status.hint}</span>
          <span className="lab-status-action">
            {status.next} <ArrowRight size={13} />
          </span>
        </button>

        <section className="lab-card lab-focus" aria-live="polite">
          <header className="lab-card-head">
            <div>
              <span className="lab-card-kicker">FLOATING NAV / {activeNav.label}</span>
              <h4>{activeNav.label}视图</h4>
            </div>
            <span className="lab-focus-meta">
              {region.label.split(' · ')[1]} · {RANGE_OPTIONS.find((item) => item.id === range)?.label}
            </span>
          </header>
          {nav === 'overview' && (
            <div className="lab-focus-body">
              <p>{region.insight}</p>
              <div className="lab-focus-chips">
                <span>完成率 {data.completion}%</span>
                <span>在线 {region.online} 人</span>
                <span>响应 {data.eta} min</span>
              </div>
            </div>
          )}
          {nav === 'orders' && (
            <ul className="lab-focus-list">
              {region.queue.map((item) => (
                <li key={item.id}>
                  <span>{item.id}</span>
                  <strong>{item.title}</strong>
                  <small>{item.state}</small>
                </li>
              ))}
            </ul>
          )}
          {nav === 'techs' && (
            <div className="lab-focus-body">
              <p>
                当前 {region.online} 位认证师傅在线；距离最近的 {region.techs[0].name}
                （{region.techs[0].note}）。
              </p>
              <div className="lab-focus-chips">
                <span>{region.techs[0].tag}</span>
                <span>{region.techs[1].name} · {region.techs[1].note}</span>
              </div>
            </div>
          )}
          {nav === 'income' && (
            <div className="lab-focus-body">
              <p>
                本期平台技术服务费演示值 {compactMoney(data.revenue)}；只按实收上门费 + 工时费计入，
                配件毛利单独核算。
              </p>
              <div className="lab-focus-chips">
                <span>技术服务费最低 ¥5</span>
                <span>配件不垫资</span>
              </div>
            </div>
          )}
        </section>
      </div>

      <div className="lab-dock-wrap">
        <nav
          className="lab-dock"
          role="tablist"
          aria-label="Dashboard 悬浮导航"
          style={{ '--lab-index': activeNavIndex } as CSSProperties}
        >
          <i className="lab-dock-thumb" aria-hidden="true" />
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <button
                type="button"
                role="tab"
                aria-selected={nav === item.id}
                className={nav === item.id ? 'is-active' : ''}
                key={item.id}
                onClick={() => setNav(item.id)}
              >
                <Icon size={15} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Public section                                                              */
/* -------------------------------------------------------------------------- */

export function BlueprintLab() {
  const sources = [
    {
      href: 'https://weixin.qq.com/sph/AGqweMwnB3',
      tag: '视频 01 · Dashboard 排版',
      title: '提升 AI 审美！6 种 Dashboard 排版',
      desc: '从深色三列、彩色雾面玻璃，到大图主视觉和创意数据布局：先看布局结构、卡片比例、视觉层级和留白。',
      meta: '叨叨AI是我 · 2026-11-06 · 视频号公开预览',
    },
    {
      href: 'https://weixin.qq.com/sph/ABcx0EQkK4',
      tag: '视频 02 · Dashboard 交互',
      title: '提升 AI 审美！4 种 Dashboard 高级交互动效',
      desc: '多组件数据联动、卡片状态切换、悬浮导航交互与跨区域状态同步：把触发条件、组件联动、动画过渡和状态反馈组合起来。',
      meta: '叨叨AI是我 · 2026-12-12 · 视频号公开预览',
    },
  ]

  return (
    <section className="site-section site-lab" id="dashboard-lab">
      <div className="site-container">
        <div className="site-section-head">
          <div>
            <span className="site-kicker">DASHBOARD LAB · TWO REFERENCES</span>
            <h2>
              把两期 Dashboard 视频，<span className="hl">做成能点的设计</span>。
            </h2>
          </div>
          <p>
            视频一讲排版与层级，视频二讲状态与联动。我们把两期公开预览里的设计思路拆成 6 种 Layout 和 4
            个高级交互，用同一组「秒到修」演示数据重新做一遍。
          </p>
        </div>

        <div className="lab-sources">
          {sources.map((source) => (
            <a
              className="lab-source"
              href={source.href}
              target="_blank"
              rel="noreferrer"
              key={source.href}
            >
              <span className="lab-source-tag">{source.tag}</span>
              <strong>{source.title}</strong>
              <span className="lab-source-desc">{source.desc}</span>
              <span className="lab-source-meta">
                {source.meta} <ArrowRight size={13} />
              </span>
            </a>
          ))}
        </div>

        <div className="lab-subhead">
          <div>
            <span className="site-kicker">01 / LAYOUT STUDIES</span>
            <h3>六种 Dashboard 排版，同一组业务数据。</h3>
          </div>
          <p>不堆组件：先确定信息主次，再让卡片比例、留白和边线为内容服务。</p>
        </div>
        <div className="lab-layout-grid">
          {LAYOUT_STYLES.map((style) => (
            <article className={`layout-card layout-card-${style.id}`} key={style.id}>
              <header className="layout-card-head">
                <span className="layout-card-no">{style.no}</span>
                <div>
                  <span className="layout-card-tag">{style.tag}</span>
                  <h4>{style.name}</h4>
                </div>
              </header>
              <p className="layout-card-desc">{style.desc}</p>
              <LayoutPreview variant={style.id} />
            </article>
          ))}
        </div>
        <p className="lab-footnote">
          注：深色三列、彩色雾面玻璃、大图主视觉、创意数据布局直接对应当前视频公开简介里提到的排版方向；
          左右对话式与编辑台账为同题原创延展。公开预览只提供封面、简介与数据，未取得完整视频画面，因此未使用视频截图或素材，全部为 HTML/CSS
          重新设计。数字均为原型演示数据。
        </p>

        <div className="lab-subhead lab-subhead-demo">
          <div>
            <span className="site-kicker">02 / LIVE INTERACTIONS</span>
            <h3>四个高级交互，在一张控制台里试一试。</h3>
          </div>
          <p>切换片区、时间、接单状态或底部悬浮导航，观察变化如何从一个组件传到另一个组件。</p>
        </div>
        <div className="lab-feature-strip" aria-label="四个高级交互">
          <span>
            <b>01</b> 多组件数据联动
          </span>
          <span>
            <b>02</b> 卡片状态切换
          </span>
          <span>
            <b>03</b> 悬浮导航交互
          </span>
          <span>
            <b>04</b> 跨区域状态同步
          </span>
        </div>
        <DashboardBoard />
        <p className="lab-footnote">
          Dashboard 为独立站内嵌的纯前端演示：所有数字、订单、师傅姓名均为虚构样例，不连接真实调度系统。交互以清晰的状态反馈和
          ARIA 语义实现，不依赖视频画面。
        </p>
      </div>
    </section>
  )
}
