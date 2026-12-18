/// <reference types="vite/client" />
import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  BadgeCheck,
  BatteryCharging,
  Check,
  CheckCheck,
  ChevronRight,
  Clock3,
  CreditCard,
  GalleryHorizontalEnd,
  Layers,
  ListChecks,
  LockKeyhole,
  MessageCircle,
  MoveVertical,
  MousePointerClick,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Store,
  Wrench,
  Zap,
} from 'lucide-react'
import App from '../src/App'
import { buildQuote, formatMoney, formatWholeMoney, type Role } from '../src/data'
import { BrandMark } from '../src/ui'
import mobileHomeShot from '../screenshots/18-mobile-home.png'
import { BlueprintLab } from './blueprint-lab'
import './site.css'

const SITE_FEATURES = [
  {
    icon: Sparkles,
    no: '01',
    title: 'AI 预诊，只是参考',
    desc: '选一句故障、看示例语音与三张照片，得到可能原因与参考区间。低置信度不默认带单，最终以现场检测为准。',
    meta: '免费 · 可选 · 人工兜底',
  },
  {
    icon: ReceiptText,
    no: '02',
    title: '先报价，再动手',
    desc: '上门 ¥29，检测 ¥15 在确认维修后全免；只检测不维修只付 ¥44。现场报价超出预估上限，必须你再次确认。',
    meta: '一笔账，同一计价器',
  },
  {
    icon: ShieldCheck,
    no: '03',
    title: '全链路留证与质保',
    desc: '从到达打卡、配件出库条码到旧件展示与 90 天电子质保，支付前先核对；争议可申请平台介入、对应金额暂缓结算。',
    meta: '确认 · 留证 · 可追溯',
  },
  {
    icon: Wrench,
    no: '04',
    title: '师傅端作业闭环',
    desc: '接单不是结束：到达打卡、现场报价、等待车主确认、维修交付、验收结算，每一步都有明确边界和预计到手。',
    meta: '技术服务费阶梯透明',
  },
  {
    icon: Store,
    no: '05',
    title: '独立到店目录',
    desc: '到店是独立频道：真实门店、资质核验、导航与电话。不卖自然排名，不捆绑团购；门店 Pro 工具是可选，不是入场门票。',
    meta: '不卖排名 · 推广后置',
  },
  {
    icon: Layers,
    no: '06',
    title: '六项高级交互',
    desc: '完成反馈按钮、勾选联动、叠卡展开、吸附卡画线、惯性滚轮、圆形扩散转场——不是装饰，而是让价格、同意和下一步更清楚。',
    meta: '来自视频号的 6 个细节',
  },
] as const

const SITE_INTERACTIONS = [
  {
    no: '01',
    icon: CheckCheck,
    title: '完成反馈按钮',
    where: '发布需求 · 确认报价 · 支付 · 评价 · 师傅作业',
    desc: '点击后先加载，再变浅蓝白底、电光蓝勾子与扩散光环；成功态停留片刻才进入下一步。',
    tone: 'lime',
  },
  {
    no: '02',
    icon: ListChecks,
    title: '勾选联动',
    where: 'AI 预诊授权 · 下单协议',
    desc: '勾选后「同意 → 手绘导线 → 已解锁按钮」链路点亮，政策逐项长勾，主按钮解锁高亮。',
    tone: 'mint',
  },
  {
    no: '03',
    icon: Layers,
    title: '叠卡展开',
    where: '首页「先报价，再动手」',
    desc: '三张保障卡叠放：点哪张，哪张滑到最前、展开细节，另外两张收成卡片边。',
    tone: 'orange',
  },
  {
    no: '04',
    icon: GalleryHorizontalEnd,
    title: '吸附卡加画线',
    where: '首页「附近认证师傅」',
    desc: '横向滑动自动吸附居中，当前卡的「认证 → 责任险」手绘连线随之描出。',
    tone: 'blue',
  },
  {
    no: '05',
    icon: MoveVertical,
    title: '惯性滚轮',
    where: '下单页「上门时间」',
    desc: '原生纵向惯性滚动 + 中线吸附；选「今天 18:30」，接单页就变成「已预约 · 按时上门」。',
    tone: 'lavender',
  },
  {
    no: '06',
    icon: MousePointerClick,
    title: '圆形扩散转场',
    where: 'AI 入口 → 预诊 → 下单 → 报价 → 支付 → 评价',
    desc: '新页面以点击位置为圆心，用 clip-path 圆形揭开；不支持或减少动效时自动直接切换。',
    tone: 'sand',
  },
] as const

const SITE_FAQS = [
  {
    q: '这是真实可用的产品，还是演示原型？',
    a: '当前是完整的可交互原型：车主端、师傅端与预约流程全部可以点击走通，但 AI 预诊使用预设样例与固定规则，支付、消息、地图、定位也是演示交互；数据只保存在当前浏览器 localStorage。它不是可以直接收款的线上生产系统。',
  },
  {
    q: 'iOS、鸿蒙和安卓版本分别到了哪一步？',
    a: 'Android 调试 APK 已在本机真实构建并验证签名。iOS 已生成可导入 Xcode 的 Capacitor 工程，鸿蒙已生成可导入 DevEco Studio 的 ArkTS Stage 工程；当前交付环境是 Windows，没有 Xcode / DevEco，因此 iOS / 鸿蒙尚未生成可安装的 ipa / hap，需要按多端说明在对应工具链中构建与签名。',
  },
  {
    q: '独立站包含所有 App 功能吗？',
    a: '是。点击「进入在线工作台」会打开与三端共享同一 Web 核心的完整工作台：AI 预诊、手动选故障、下单、预约滚轮、订单追踪、确认报价、验收支付、评价、质保、到店目录、个人中心，以及师傅接单、检测报价、维修验收与收入规则。',
  },
  {
    q: '为什么不设充值钱包、会员和付费排名？',
    a: '这是经商业模型调整后的明确选择：不占用户预付款、不靠充值沉淀资金；不卖自然排名、不捆绑评分。早期先赚履约服务费与配件供应链的合理毛利，门店 SaaS 与广告后置，避免收入焦虑把信任做坏。',
  },
  {
    q: '六项交互是从视频里直接复制的吗？',
    a: '视频号公开预览页只提供了封面、简介与六个关键词（完成反馈按钮、勾选联动、叠卡展开、吸附卡加画线、惯性滚轮、圆形扩散转场），没有取得完整视频画面。我们按这六个交互思路，结合报价、授权、预约、作业等业务场景重新设计与实现。',
  },
] as const

function SiteHeader({ onEnter }: { onEnter: () => void }) {
  return (
    <header className="site-header">
      <div className="site-nav site-container">
        <a className="site-brand" href="#top" aria-label="秒到修首页">
          <BrandMark size={38} />
          <span>
            秒到修
            <small>先报价，再动手</small>
          </span>
        </a>
        <nav className="site-links" aria-label="官网导航">
          <a href="#features">产品能力</a>
          <a href="#roles">角色体验</a>
          <a href="#interactions">六项交互</a>
          <a href="#dashboard-lab">Dashboard 实验室</a>
          <a href="#business">透明定价</a>
          <a href="#downloads">下载 App</a>
        </nav>
        <div className="site-nav-actions">
          <a className="site-nav-text" href="#downloads">
            获取 App
          </a>
          <button type="button" className="site-button primary compact" onClick={onEnter}>
            在线体验 <ArrowRight size={15} />
          </button>
        </div>
      </div>
    </header>
  )
}

function Hero({ onEnter }: { onEnter: () => void }) {
  const quote = buildQuote('B01', false)
  return (
    <section className="site-hero" id="top">
      <div className="site-container hero-grid">
        <div className="hero-copy">
          <div className="site-eyebrow">
            <span />
            两轮电动车急救维修平台
          </div>
          <h1>
            坏了别慌，
            <br />
            <span>先报价</span>。
          </h1>
          <p className="hero-lead">
            不止把师傅送到。更要把「多少钱、为什么、修多久、保多久」提前说清楚。
            <br />
            先诊断，再报价；确认报价后才维修。
          </p>
          <div className="hero-actions">
            <button type="button" className="site-button primary large" onClick={onEnter}>
              进入完整工作台 <ArrowRight size={18} />
            </button>
            <a className="site-button ghost large" href="#downloads">
              下载移动端
            </a>
          </div>
          <ul className="hero-checks">
            <li>
              <Check size={15} /> 不修只付检测费 ¥44
            </li>
            <li>
              <Check size={15} /> 超预估必须你确认
            </li>
            <li>
              <Check size={15} /> 不充值 · 不卖排名
            </li>
          </ul>
        </div>

        <div className="hero-visual" aria-label="秒到修手机端首页预览">
          <div className="hero-halo" aria-hidden="true" />
          <div className="hero-orbit orbit-a" aria-hidden="true" />
          <div className="hero-orbit orbit-b" aria-hidden="true" />
          <div className="hero-device">
            <div className="hero-device-bar">
              <span>9:41</span>
              <i />
              <span>5G · 100%</span>
            </div>
            <img src={mobileHomeShot} alt="秒到修手机端首页：AI 智能预诊与常见故障" />
          </div>
          <div className="hero-float float-top">
            <span className="float-dot" />
            先诊断，再报价
            <small>动态预估 · 非承诺时效</small>
          </div>
          <div className="hero-float float-price">
            <span className="float-icon lime">
              <ReceiptText size={18} />
            </span>
            <div>
              <small>普通电池单 · 参考</small>
              <strong>¥{formatWholeMoney(quote.total)}</strong>
              <span>上门 ¥29 + 工时 ¥55 + 配件实选 ¥260</span>
            </div>
          </div>
          <div className="hero-float float-income">
            <span className="float-icon orange">
              <Sparkles size={17} />
            </span>
            <div>
              <small>六项高级交互</small>
              <strong>每一项，都为了更清楚</strong>
            </div>
          </div>
        </div>
      </div>
      <div className="site-container hero-metrics" aria-label="产品关键数字">
        <div>
          <strong>¥29</strong>
          <span>上门服务费起</span>
        </div>
        <div>
          <strong>¥44</strong>
          <span>只检测不维修</span>
        </div>
        <div>
          <strong>6 项</strong>
          <span>已落地的高级交互</span>
        </div>
        <div>
          <strong>4 端</strong>
          <span>车主端 · 师傅端 · 到店 · 工作台</span>
        </div>
      </div>
    </section>
  )
}

function Features() {
  return (
    <section className="site-section" id="features">
      <div className="site-container">
        <div className="site-section-head">
          <div>
            <span className="site-kicker">PRODUCT CAPABILITIES</span>
            <h2>
              从「坏在路上」，到<span className="hl">有据可查</span>。
            </h2>
          </div>
          <p>
            不是把功能堆在一起，而是把一次维修里最容易扯皮的四件事——故障、价格、配件、责任——提前放进同一条链路。
          </p>
        </div>
        <div className="feature-grid">
          {SITE_FEATURES.map((feature) => {
            const Icon = feature.icon
            return (
              <article className="feature-card" key={feature.no}>
                <div className="feature-card-top">
                  <span className="feature-icon">
                    <Icon size={21} />
                  </span>
                  <span className="feature-no">{feature.no}</span>
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.desc}</p>
                <span className="feature-meta">
                  <Check size={13} /> {feature.meta}
                </span>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function Roles({ onEnter }: { onEnter: (role: Role) => void }) {
  const userSteps = ['说清故障或点选常见故障', '核对预估、预约时间与协议', '确认现场报价后才维修', '验收支付、评价、查看电子质保']
  const techSteps = ['工作台查看待处理作业', '到达打卡并开始现场检测', '提交报价，等待车主确认', '维修留证、提交验收、查看预计到手']
  return (
    <section className="site-roles" id="roles">
      <div className="site-container">
        <div className="site-section-head on-dark">
          <div>
            <span className="site-kicker light">ONE CORE · TWO ROLES</span>
            <h2>
              同一笔订单，<span className="hl">两端都说得清</span>。
            </h2>
          </div>
          <p>车主看到的报价与确认，就是师傅端收到的报价与等待；同一份状态、同一套计价器、同一笔质保。</p>
        </div>
        <div className="role-grid">
          <article className="role-card role-user">
            <div className="role-card-head">
              <span className="role-tag">
                <Zap size={14} /> 车主端
              </span>
              <span className="role-time">约 3 分钟走完一单</span>
            </div>
            <h3>坏在路上，先看明白再决定。</h3>
            <p className="role-lead">AI 预诊可选，也可以直接选故障。先看到参考区间，再决定要不要呼叫师傅。</p>
            <ol className="role-steps">
              {userSteps.map((step, index) => (
                <li key={step}>
                  <span>0{index + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
            <button type="button" className="site-button lime full" onClick={() => onEnter('user')}>
              以车主身份体验 <ArrowRight size={17} />
            </button>
          </article>
          <article className="role-card role-tech">
            <div className="role-card-head">
              <span className="role-tag light">
                <Wrench size={14} /> 师傅端
              </span>
              <span className="role-time">完整作业闭环</span>
            </div>
            <h3>接单只是开始，履约每一步有边界。</h3>
            <p className="role-lead">只按实收上门费与工时费计技术服务费；配件不垫资、不抽佣；未确认不维修、不出库。</p>
            <ol className="role-steps">
              {techSteps.map((step, index) => (
                <li key={step}>
                  <span>0{index + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
            <button type="button" className="site-button primary full" onClick={() => onEnter('tech')}>
              以师傅身份体验 <ArrowRight size={17} />
            </button>
          </article>
        </div>
      </div>
    </section>
  )
}

function Interactions({ onEnter }: { onEnter: () => void }) {
  return (
    <section className="site-section site-interactions" id="interactions">
      <div className="site-container">
        <div className="site-section-head">
          <div>
            <span className="site-kicker">SIX INTERACTION DETAILS</span>
            <h2>
              让 AI 做的产品，<span className="hl">精致一点</span>。
            </h2>
          </div>
          <p>
            参考视频号公开分享给出的六个交互关键词，按「秒到修」的业务场景重新实现。它们都服务于同一个目标：让价格、同意和下一步更清楚。
          </p>
        </div>
        <div className="interaction-site-grid">
          {SITE_INTERACTIONS.map((item) => {
            const Icon = item.icon
            return (
              <article className={`interaction-site-card tone-${item.tone}`} key={item.no}>
                <div className="interaction-site-top">
                  <span className="interaction-site-no">{item.no}</span>
                  <span className="interaction-site-icon">
                    <Icon size={21} />
                  </span>
                </div>
                <h3>{item.title}</h3>
                <p className="interaction-site-where">{item.where}</p>
                <p className="interaction-site-desc">{item.desc}</p>
              </article>
            )
          })}
        </div>
        <a
          className="site-video-source"
          href="https://weixin.qq.com/sph/AXpTxQX0rh"
          target="_blank"
          rel="noreferrer"
        >
          <span className="site-video-badge">视频号 · 灵感来源</span>
          <span className="site-video-main">
            <strong>《让AI做的App和小程序更精致的6个交互》</strong>
            <small>@我叫-西瓜同学 · 以下六项按公开预览里的交互关键词，在秒到修中重做</small>
          </span>
          <span className="site-video-cta">查看原视频 ↗</span>
        </a>
        <div className="interaction-site-foot">
          <span>
            <CheckCheck size={17} /> 已接入工作台 · 14/14 步自动化测试通过
          </span>
          <button type="button" className="site-button primary" onClick={onEnter}>
            进入工作台逐项体验 <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </section>
  )
}

function BusinessModel() {
  const quote = buildQuote('B01', false)
  return (
    <section className="site-section site-business" id="business">
      <div className="site-container business-grid">
        <div className="business-copy">
          <span className="site-kicker">PRICING & BUSINESS MODEL</span>
          <h2>
            把每一笔账，<br />
            <span className="hl">算在明处</span>。
          </h2>
          <p className="business-lead">
            用户明码标价，师傅知道到手，平台也清楚自己靠什么活。不讲“24 个月零佣金”的故事，也不靠充值、会员或卖排名补窟窿。
          </p>
          <ul className="business-principles">
            <li>
              <span className="principle-icon">
                <LockKeyhole size={17} />
              </span>
              <div>
                <strong>技术服务费：只按实收服务费</strong>
                <p>前 10 单 0%、第 11–50 单 6%、第 51 单起 10%，每单最低 ¥5；配件、加急调度费、已减免的检测费不计入。</p>
              </div>
            </li>
            <li>
              <span className="principle-icon">
                <BatteryCharging size={17} />
              </span>
              <div>
                <strong>配件：独立商品毛利，师傅不垫资</strong>
                <p>只做少量标准 SKU，目标毛利 10–12%；不向师傅另收配件佣金，退货、质保和物流都要从毛利里扣。</p>
              </div>
            </li>
            <li>
              <span className="principle-icon">
                <Store size={17} />
              </span>
              <div>
                <strong>门店与广告：免费入驻，不卖自然排名</strong>
                <p>认证免费按标准审核；Pro 工具是可选年费。广告本期不开放，未来只做明确标“广告”的展示位。</p>
              </div>
            </li>
          </ul>
          <div className="business-links">
            <a className="site-button ghost" href="./downloads/miaodaoxiu-business-diagnosis-zh.md" download>
              下载完整商业诊断 <ArrowRight size={16} />
            </a>
            <span>Markdown · 含单均模型、路线图、指标与合规清单</span>
          </div>
        </div>

        <div className="business-demo-wrap">
          <div className="business-demo">
            <div className="business-demo-head">
              <div>
                <span className="demo-eyebrow">DEMO ORDER · 普通电池更换单</span>
                <h3>用户实付 ¥{formatWholeMoney(quote.total)}</h3>
              </div>
              <span className="demo-tag">
                <ReceiptText size={14} /> 参考示例
              </span>
            </div>
            <div className="demo-bill">
              <div>
                <span>上门服务费</span>
                <b>¥{formatMoney(quote.callout)}</b>
              </div>
              <div>
                <span>维修工时费</span>
                <b>¥{formatMoney(quote.labor)}</b>
              </div>
              <div>
                <span>配件 · 锂电池 48V20Ah</span>
                <b>¥{formatMoney(quote.partsPrice)}</b>
              </div>
              <div className="demo-bill-discount">
                <span>检测费减免</span>
                <b>−¥{formatMoney(quote.inspection)}</b>
              </div>
              <div className="demo-bill-total">
                <span>合计</span>
                <strong>¥{formatWholeMoney(quote.total)}</strong>
              </div>
            </div>
            <div className="demo-split">
              <div className="demo-split-bar" aria-hidden="true">
                <span className="parts" style={{ width: `${(quote.partsCost / quote.total) * 100}%` }} />
                <span className="tech" style={{ width: `${(quote.techPayout / quote.total) * 100}%` }} />
                <span className="platform" style={{ width: `${(quote.platformRevenue / quote.total) * 100}%` }} />
              </div>
              <div className="demo-split-legend">
                <div>
                  <i className="dot-parts" />
                  <span>配件成本</span>
                  <strong>¥{formatMoney(quote.partsCost)}</strong>
                </div>
                <div>
                  <i className="dot-tech" />
                  <span>师傅到手</span>
                  <strong>¥{formatMoney(quote.techPayout)}</strong>
                </div>
                <div>
                  <i className="dot-platform" />
                  <span>平台收入</span>
                  <strong>¥{formatMoney(quote.platformRevenue)}</strong>
                </div>
              </div>
            </div>
            <p className="demo-footnote">
              平台收入 = 技术服务费 ¥{formatMoney(quote.platformFee)} + 配件毛利 ¥{formatMoney(quote.partsMargin)}；尚未扣支付、客服、AI 等可变成本。补胎等低客单用服务包与限距控制，不能靠付费买量。
            </p>
          </div>
          <div className="business-float">
            <span className="business-float-icon">
              <CheckCheck size={18} />
            </span>
            <div>
              <strong>先确认，再增长</strong>
              <span>先跑通一个片区的单位经济，再谈第二增长曲线。</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

interface DownloadItem {
  key: string
  platform: string
  glyph: string
  title: string
  status: string
  tone: string
  desc: string
  primary?: { label: string; href: string; download?: boolean }
  action?: { label: string; onClick: () => void }
  secondary?: { label: string; href: string; download?: boolean }
  note: string
}

function Downloads({ onEnter }: { onEnter: () => void }) {
  const items: DownloadItem[] = [
    {
      key: 'ios',
      platform: 'iOS',
      glyph: 'iOS',
      title: 'iPhone 原生壳 + Xcode 工程',
      status: '工程已生成 · 待 macOS 签名',
      tone: 'dark',
      desc: 'Capacitor 9 + SwiftUI 工程，包名 com.miaodaoxiu.app，适配全面屏安全区。需要 Mac + Xcode 配置 Team 后 Archive / TestFlight。',
      primary: { label: '下载 Xcode 工程 .zip', href: './downloads/miaodaoxiu-ios-xcode-v1.1.0.zip', download: true },
      note: '现在也可用 iPhone Safari 打开本页，选择「分享 → 添加到主屏幕」作为 PWA 使用。',
    },
    {
      key: 'harmony',
      platform: 'HarmonyOS',
      glyph: '鸿',
      title: 'HarmonyOS NEXT · ArkTS Stage 工程',
      status: '工程已生成 · 待 DevEco 编译',
      tone: 'lime',
      desc: '原生 EntryAbility + ArkWeb Web 组件，离线 rawfile 内置 Web 核心；bundleName com.miaodaoxiu.app。需 DevEco Studio 6.0+ 对齐 SDK 与签名。',
      primary: { label: '下载 ArkTS 工程 .zip', href: './downloads/miaodaoxiu-harmonyos-project-v1.1.0.zip', download: true },
      note: '构建命令：hvigorw assembleHap --mode module -p product=default -p buildMode=debug --no-daemon',
    },
    {
      key: 'android',
      platform: 'Android',
      glyph: 'A',
      title: 'Android 调试 APK · v1.1.0',
      status: '调试 APK 已构建',
      tone: 'green',
      desc: 'Capacitor 9 + 本地离线 Web 核心，applicationId com.miaodaoxiu.app；minSdk 26（Android 8.0+），targetSdk 37。',
      primary: { label: '下载调试 APK · 6.2 MB', href: './downloads/miaodaoxiu-android-debug-v1.1.0.apk', download: true },
      note: 'Android Debug 签名，仅供测试安装；正式上架需配置发布签名与隐私/合规声明。',
    },
    {
      key: 'web',
      platform: 'Web / PWA',
      glyph: 'W',
      title: '在线工作台 + 独立单文件',
      status: '现在即可使用',
      tone: 'blue',
      desc: '不用安装即可打开全部功能；也可下载可离线打开的单文件原型。支持 Chrome / Edge 现代版本，响应式适配手机与桌面。',
      action: { label: '打开在线工作台', onClick: onEnter },
      secondary: { label: '下载离线单文件 .html', href: './downloads/miaodaoxiu-web-standalone-v1.1.0.html', download: true },
      note: 'PWA 可安装到桌面/主屏幕；在线工作台与三端共享业务核心。',
    },
  ]

  return (
    <section className="site-section site-downloads" id="downloads">
      <div className="site-container">
        <div className="site-section-head">
          <div>
            <span className="site-kicker">ONE CORE · EVERYWHERE</span>
            <h2>
              一个「秒到修」，<span className="hl">四端到达</span>。
            </h2>
          </div>
          <p>同一套业务口径与六项交互，通过共享 Web 核心装进 iOS、HarmonyOS、Android 与独立站。不同工具链的完成度如实标注，不把“源码工程”说成“已上架应用”。</p>
        </div>
        <div className="download-grid">
          {items.map((item) => (
            <article className={`download-card tone-${item.tone}`} key={item.key}>
              <div className="download-card-head">
                <span className="download-glyph">{item.glyph}</span>
                <div>
                  <span className="download-platform">{item.platform}</span>
                  <span className="download-status">{item.status}</span>
                </div>
              </div>
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
              <div className="download-actions">
                {item.action ? (
                  <button type="button" className="site-button primary full" onClick={item.action.onClick}>
                    {item.action.label} <ArrowRight size={16} />
                  </button>
                ) : item.primary ? (
                  <a className="site-button primary full" href={item.primary.href} download={item.primary.download}>
                    {item.primary.label} <ArrowRight size={16} />
                  </a>
                ) : null}
                {item.secondary ? (
                  <a className="download-secondary" href={item.secondary.href} download={item.secondary.download}>
                    {item.secondary.label}
                  </a>
                ) : null}
              </div>
              <p className="download-note">{item.note}</p>
            </article>
          ))}
        </div>
        <div className="download-check-note">
          <ShieldCheck size={16} />
          <p>
            <strong>本机构建事实：</strong>
            Android 调试 APK 已实际构建并验证 v2 签名；iOS 工程由 Capacitor 官方模板生成、已打入离线 Web 核心与品牌资源；HarmonyOS 工程按 Stage 模型生成并静态校验。Windows 环境无法运行 Xcode / DevEco，因此 ipa / hap 需要在对应工具链完成。
          </p>
        </div>
      </div>
    </section>
  )
}

function Faq() {
  return (
    <section className="site-section site-faq" id="faq">
      <div className="site-container faq-grid">
        <div className="faq-intro">
          <span className="site-kicker">FAQ</span>
          <h2>
            先把边界
            <br />
            <span className="hl">说清楚</span>。
          </h2>
          <p>这是一个可以认真评审、拿来讨论商业与交互的原型。它不是已经接入真实支付与真实师傅的运营系统。</p>
          <a className="faq-contact" href="./downloads/miaodaoxiu-multi-platform-delivery-zh.md" download>
            下载多端交付与构建说明 <ArrowRight size={16} />
          </a>
        </div>
        <div className="faq-list">
          {SITE_FAQS.map((item, index) => (
            <details key={item.q} open={index === 0}>
              <summary>
                <span>{item.q}</span>
                <ChevronRight size={18} />
              </summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

function SiteFooter({ onEnter }: { onEnter: () => void }) {
  return (
    <footer className="site-footer">
      <div className="site-container footer-top">
        <div className="footer-brand">
          <BrandMark size={40} />
          <div>
            <strong>秒到修</strong>
            <p>两轮电动车急救维修平台 · 先报价，再动手。</p>
          </div>
        </div>
        <div className="footer-cta">
          <span>准备好体验完整流程了吗？</span>
          <button type="button" className="site-button lime" onClick={onEnter}>
            打开在线工作台 <ArrowRight size={16} />
          </button>
        </div>
      </div>
      <div className="site-container footer-bottom">
        <span>
          © 2026 秒到修 · 可交互产品原型 ·{' '}
          <a href="https://www.ride-rescue.cn/">www.ride-rescue.cn</a>
        </span>
        <span>
          AI 预诊 / 支付 / 地图 / 消息为演示；iOS、HarmonyOS 工程及 Android 调试包见下载区 ·{' '}
          <a href="https://github.com/erikcywong/ride-rescue.cn" target="_blank" rel="noreferrer">
            GitHub 源码
          </a>
        </span>
      </div>
    </footer>
  )
}

function SiteLanding({ onEnter }: { onEnter: (role?: Role) => void }) {
  return (
    <div className="site">
      <SiteHeader onEnter={() => onEnter('user')} />
      <main>
        <Hero onEnter={() => onEnter('user')} />
        <Features />
        <Roles onEnter={(role) => onEnter(role)} />
        <Interactions onEnter={() => onEnter('user')} />
        <BlueprintLab />
        <BusinessModel />
        <Downloads onEnter={() => onEnter('user')} />
        <Faq />
      </main>
      <SiteFooter onEnter={() => onEnter('user')} />
    </div>
  )
}

function SiteRoot() {
  const [view, setView] = useState<'home' | 'app'>(() =>
    typeof window !== 'undefined' && window.location.hash === '#/app' ? 'app' : 'home',
  )
  const [appRole, setAppRole] = useState<Role>('user')

  useEffect(() => {
    document.body.classList.toggle('site-landing', view === 'home')
    return () => document.body.classList.remove('site-landing')
  }, [view])

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#/app') {
        setView('app')
        window.scrollTo(0, 0)
      } else {
        setView('home')
      }
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const enterApp = (role: Role = 'user') => {
    setAppRole(role)
    setView('app')
    if (window.location.hash !== '#/app') {
      window.history.pushState(null, '', '#/app')
    }
    window.scrollTo(0, 0)
  }

  const exitApp = () => {
    setView('home')
    window.history.pushState(null, '', window.location.pathname + window.location.search)
    window.requestAnimationFrame(() => {
      window.scrollTo(0, 0)
    })
  }

  if (view === 'app') {
    return <App key={appRole} variant="web" initialRole={appRole} onExit={exitApp} />
  }
  return <SiteLanding onEnter={enterApp} />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SiteRoot />
  </StrictMode>,
)
