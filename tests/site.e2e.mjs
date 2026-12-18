import { chromium } from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.SITE_URL ?? 'http://127.0.0.1:4174/'
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const SHOTS = path.resolve('screenshots')
fs.mkdirSync(SHOTS, { recursive: true })

const results = []
function check(condition, message) {
  if (!condition) throw new Error(message)
}
async function step(name, fn) {
  try {
    await fn()
    results.push({ name, ok: true })
    console.log(`PASS  ${name}`)
  } catch (error) {
    results.push({ name, ok: false, error: error.message })
    console.error(`FAIL  ${name}: ${error.message}`)
    throw error
  }
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
const page = await context.newPage()
const errors = []
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text()}`)
})
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))

const quietCss =
  '*, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; } ::view-transition-old(root), ::view-transition-new(root) { animation-duration: 0s !important; } .toast { visibility: hidden !important; }'

async function openLanding(target = page) {
  await target.goto(BASE, { waitUntil: 'networkidle' })
  await target.addStyleTag({ content: quietCss })
  await target.waitForTimeout(250)
}

try {
  await step('独立站官网：桌面端内容完整、锚点可达、无横向溢出', async () => {
    await openLanding()
    check((await page.title()).includes('秒到修'), '独立站标题缺失')
    check((await page.locator('.site-hero h1').innerText()).includes('先报价'), 'Hero 主标题缺失')
    for (const id of ['features', 'roles', 'interactions', 'business', 'downloads', 'faq']) {
      check((await page.locator(`#${id}`).count()) === 1, `缺少区块 #${id}`)
    }
    check((await page.locator('.feature-card').count()) === 6, '产品能力应为 6 张卡')
    check((await page.locator('.role-card').count()) === 2, '角色体验应为 2 张卡')
    check((await page.locator('.interaction-site-card').count()) === 6, '六项交互应为 6 张卡')
    check(
      (await page.locator('.site-video-source').getAttribute('href')) === 'https://weixin.qq.com/sph/AXpTxQX0rh',
      '官网六项交互缺少视频来源链接',
    )
    check((await page.locator('.site-video-source').innerText()).includes('我叫-西瓜同学'), '官网缺少视频作者署名')
    check((await page.locator('.hero-actions .site-button.primary').evaluate((el) => getComputedStyle(el).backgroundColor)) === 'rgb(29, 155, 240)', '官网主 CTA 应为电光蓝')
    check((await page.locator('.download-card').count()) === 4, '下载区应有 4 张平台卡')
    check((await page.locator('.faq-list details').count()) === 5, 'FAQ 应有 5 项')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    check(overflow <= 1, '桌面官网出现横向溢出')
    await page.screenshot({ path: path.join(SHOTS, 'site-01-hero.png') })
  })

  await step('下载区：所有下载链接真实存在且大小合理', async () => {
    const hrefs = await page.locator('#downloads a[download]').evaluateAll((els) =>
      els.map((el) => ({ href: el.getAttribute('href'), label: el.textContent?.trim() ?? '' })),
    )
    check(hrefs.length >= 4, '下载链接数量不足')
    for (const { href, label } of hrefs) {
      const response = await page.request.get(new URL(href, BASE).href)
      check(response.status() === 200, `${label} 下载失败: HTTP ${response.status()}`)
      const body = await response.body()
      check(body.length > 1000, `${label} 文件过小: ${body.length}`)
    }
    const ios = hrefs.find((h) => h.href.includes('ios'))
    const harmony = hrefs.find((h) => h.href.includes('harmony'))
    const android = hrefs.find((h) => h.href.includes('android-debug'))
    check(ios && harmony && android, 'iOS/HarmonyOS/Android 下载入口不完整')
    check((await page.locator('#downloads').innerText()).includes('待 macOS 签名'), 'iOS 状态未如实标注')
    check((await page.locator('#downloads').innerText()).includes('待 DevEco 编译'), 'HarmonyOS 状态未如实标注')
    check((await page.locator('#downloads').innerText()).includes('调试 APK 已构建'), 'Android 实际构建状态未标注')
  })

  await step('从官网进入工作台并完整走通车主端：预约→超预估确认→支付→质保', async () => {
    await page.locator('.hero-actions .site-button.primary').click()
    const app = page.locator('.web-app')
    await app.locator('.home-screen').waitFor()
    check((await page.evaluate(() => location.hash)) === '#/app', '进入工作台后 hash 应为 #/app')
    check(await app.locator('.web-appbar').isVisible(), '工作台顶栏缺失')
    check((await app.locator('.web-role-tabs button.is-active').innerText()) === '车主端', '默认身份应为车主端')

    // AI 预诊
    await app.locator('.hero-ai-button').click()
    await app.locator('.preset-card').first().click()
    await app.locator('.consent-line input').check()
    await app.locator('.primary-button', { hasText: '开始 AI 预诊' }).click()
    await app.locator('.ai-result-hero').waitFor({ timeout: 5000 })
    check((await app.locator('.confidence-ring').innerText()).includes('82%'), 'AI 结果置信度不正确')
    await app.locator('.primary-button', { hasText: '按此参考' }).click()
    await app.locator('.selected-sku-card').waitFor()

    // 选择预约时间：惯性滚轮（今天 18:30）
    await app.locator('.appointment-row').click()
    await app.locator('.wheel-shell').waitFor()
    await app.locator('.wheel-viewport').evaluate((el) => {
      el.scrollTop = 46 * 3
    })
    await page.waitForFunction(
      () => document.querySelector('.wheel-item.is-selected')?.textContent?.includes('今天 18:30'),
      undefined,
      { timeout: 3000 },
    )
    await app.locator('.wheel-sheet .primary-button').click()
    check((await app.locator('.appointment-row').innerText()).includes('今天 18:30'), '预约时间未回显')

    // 发布（完成反馈按钮 + 匹配）
    await app.locator('#order-consent').check()
    check((await app.locator('.consent-flow .flow-pill.target').innerText()).includes('已解锁'), '下单协议勾选联动缺失')
    await app.locator('.primary-button', { hasText: '发布需求' }).click()
    await app.locator('.matching-card').waitFor()
    await app.locator('.eta-card').waitFor({ timeout: 7000 })
    check((await app.locator('.eta-head').innerText()).includes('今天 18:30'), '预约态 ETA 缺失')

    // 到达、检测、报价、超预估二次确认
    await app.locator('.demo-action .secondary-button').click()
    await app.locator('.status-spotlight').waitFor()
    await app.locator('.demo-action .secondary-button').click()
    await app.locator('.quote-callout').waitFor()
    check((await app.locator('.amber-notice').first().innerText()).includes('超出预估上限 ¥60'), '站点内超预估差额不正确')
    const bill = await app.locator('.bill-card').innerText()
    check(bill.includes('上门服务费') && bill.includes('维修工时费') && bill.includes('260.00') && bill.includes('344'), '站点内报价单明细不完整')
    await page.screenshot({ path: path.join(SHOTS, 'site-13-webapp-quote-confirm.png') })
    await app.locator('.primary-button', { hasText: '确认维修 · 同意报价 ¥344' }).click()
    await app.locator('.repairing-card').waitFor()

    // 完工、验收、支付、评价、质保
    await app.locator('.demo-action .secondary-button').click()
    await app.locator('.payment-success-preview').waitFor()
    await app.locator('.segmented.compact button', { hasText: '平台回收' }).click()
    await app.locator('.pay-button').click()
    await app.locator('.review-hero').waitFor({ timeout: 5000 })
    await app.locator('.stars.is-input button').nth(4).click()
    await app.locator('.review-tags button', { hasText: '价格透明' }).click()
    await app.locator('.review-textarea').fill('独立站工作台全流程验证：先报价再维修。')
    await app.locator('.primary-button', { hasText: '提交评价' }).click()
    await app.locator('.receipt-hero').waitFor({ timeout: 5000 })
    check((await app.locator('.warranty-card').innerText()).includes('90'), '站点内电子质保缺失')
    await page.screenshot({ path: path.join(SHOTS, 'site-14-webapp-receipt.png') })

    await app.locator('.primary-button', { hasText: '返回首页' }).click()
    await app.locator('.home-screen').waitFor()
    await app.locator('.web-exit').click()
    await page.locator('.site-header').waitFor()
    check((await page.evaluate(() => location.hash)) === '', '返回官网后 hash 应清空')
  })

  await step('角色直达与深链：师傅身份进入、直接打开 #/app', async () => {
    await page.locator('.role-tech .site-button').click()
    await page.locator('.web-app .tech-home-screen').waitFor()
    check((await page.locator('.web-role-tabs button.is-active').innerText()) === '师傅端', '师傅身份直达失败')
    check((await page.locator('.tech-income-card').innerText()).includes('今日服务收入'), '师傅工作台内容缺失')
    await page.locator('.web-exit').click()
    await page.locator('.site-header').waitFor()

    // 深链用全新页面验证：直接打开独立站 #/app 时默认进入车主端工作台。
    const deepLink = await context.newPage()
    deepLink.on('pageerror', (e) => errors.push(`deeplink pageerror: ${e.message}`))
    await deepLink.goto(`${BASE}#/app`, { waitUntil: 'networkidle' })
    await deepLink.addStyleTag({ content: quietCss })
    await deepLink.locator('.web-app .home-screen').waitFor()
    check((await deepLink.locator('.web-appbar').innerText()).includes('在线工作台'), '深链 #/app 未进入工作台')
    await deepLink.locator('.web-guide-button').click()
    await deepLink.locator('.interaction-guide').waitFor()
    check((await deepLink.locator('.interaction-guide li').count()) === 6, '站内工作台交互亮点索引不完整')
    check(
      (await deepLink.locator('.interaction-guide .video-source-card').getAttribute('href')) === 'https://weixin.qq.com/sph/AXpTxQX0rh',
      '站内工作台交互亮点缺少视频来源链接',
    )
    await deepLink.screenshot({ path: path.join(SHOTS, 'site-15-webapp-guide.png') })
    await deepLink.close()
  })

  await step('Dashboard 实验室：两条新视频来源、6 种排版与 4 个高级交互联动', async () => {
    await openLanding()
    check((await page.locator('#dashboard-lab').count()) === 1, '缺少 Dashboard Lab 区块')
    const sourceHrefs = await page.locator('.lab-source').evaluateAll((els) => els.map((el) => el.getAttribute('href')))
    check(sourceHrefs.includes('https://weixin.qq.com/sph/AGqweMwnB3'), '缺少视频一：6 种 Dashboard 排版')
    check(sourceHrefs.includes('https://weixin.qq.com/sph/ABcx0EQkK4'), '缺少视频二：4 种 Dashboard 交互动效')
    const sourceText = await page.locator('.lab-sources').innerText()
    check(sourceText.includes('叨叨AI是我') && sourceText.includes('6 种 Dashboard 排版') && sourceText.includes('4 种 Dashboard 高级交互动效'), 'Dashboard 视频标题或作者署名缺失')
    check((await page.locator('.layout-card').count()) === 6, 'Dashboard 排版展示应为 6 种')
    check((await page.locator('.layout-card .lp').count()) === 6, '六种排版均应含真实预览')
    check(
      (await page.locator('.lab-region-tabs button.is-active').innerText()) === '深圳',
      'Dashboard 默认片区应为深圳',
    )
    const board = page.locator('.lab-board')
    await board.scrollIntoViewIfNeeded()
    check((await page.locator('.lab-stat-hero strong').innerText()).replace(/\s/g, '').includes('128单'), 'Dashboard 默认订单数不正确')
    check((await board.evaluate((el) => getComputedStyle(el).backgroundImage)).includes('15, 20, 25') || (await board.evaluate((el) => getComputedStyle(el).backgroundColor)) === 'rgb(15, 20, 25)', 'Dashboard 应使用墨黑主面板')

    // 01 多组件数据联动：切换「本周」，KPI、完成率、图表与底部详情同时换数。
    await page.locator('.lab-range-tabs button', { hasText: '本周' }).click()
    await page.waitForTimeout(100)
    check((await page.locator('.lab-stat-hero strong').innerText()).replace(/\s/g, '').includes('794单'), '时间范围联动未更新订单数')
    check((await page.locator('.lab-stat').nth(1).locator('strong').innerText()).includes('96.2'), '时间范围联动未更新完成率')
    check((await page.locator('.lab-bar-col > span').first().innerText()) === '212', '时间范围联动未更新图表数据')
    check((await page.locator('.lab-board-summary').innerText()).includes('图表'), 'Dashboard 未提示多组件同步')

    // 02 跨区域状态同步：切到成都，顶部、KPI、图表、队列、师傅和总数同时变化。
    await page.locator('.lab-region-tabs button', { hasText: '成都' }).click()
    await page.waitForTimeout(100)
    const chengduBoard = await board.innerText()
    check(chengduBoard.includes('成都 · 高新区') && chengduBoard.includes('仪表盘不亮') && chengduBoard.includes('周师傅'), '跨区域同步未更新片区、订单与师傅')
    check(chengduBoard.includes('533') && chengduBoard.includes('94.9'), '跨区域同步未更新 KPI')
    check((await page.locator('.lab-bar-col > span').first().innerText()) === '160', '跨区域同步未更新图表数据')

    // 03 卡片状态切换：接单中 → 忙碌中 → 休息中 → 接单中。
    check((await page.locator('.lab-status-main strong').innerText()) === '接单中', 'Dashboard 初始接单状态不正确')
    await page.locator('.lab-status').click()
    check((await page.locator('.lab-status-main strong').innerText()) === '忙碌中', '卡片状态未切到忙碌中')
    check((await page.locator('.lab-status-hint').innerText()).includes('暂停派新单'), '卡片状态说明未同步')
    await page.locator('.lab-status').click()
    check((await page.locator('.lab-status-main strong').innerText()) === '休息中', '卡片状态未切到休息中')
    await page.locator('.lab-status').click()
    check((await page.locator('.lab-status-main strong').innerText()) === '接单中', '卡片状态未恢复接单中')

    // 04 悬浮导航交互：底部 Dock 的滑块与内容视图切换。
    await page.locator('.lab-dock button', { hasText: '订单' }).click()
    check((await page.locator('.lab-focus h4').innerText()) === '订单视图', '悬浮导航未切到订单视图')
    check((await page.locator('.lab-focus-list li').count()) === 3, '订单视图应显示三条订单')
    await page.locator('.lab-dock button', { hasText: '收入' }).click()
    check((await page.locator('.lab-focus h4').innerText()) === '收入视图', '悬浮导航未切到收入视图')
    check((await page.locator('.lab-focus').innerText()).includes('技术服务费'), '收入视图缺少技术服务费口径')
    await page.locator('.lab-dock button', { hasText: '总览' }).click()
    check((await page.locator('.lab-focus h4').innerText()) === '总览视图', '悬浮导航未回到总览视图')
    check((await page.locator('.lab-dock button.is-active').innerText()).includes('总览'), '悬浮导航 active 状态未同步')
    check((await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)) <= 1, 'Dashboard Lab 导致桌面横向溢出')
    await page.screenshot({ path: path.join(SHOTS, 'site-18-dashboard-lab.png') })
  })

  await step('手机视口：官网单栏、无横向溢出，CTA 进入工作台', async () => {
    const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
    const mobile = await mobileContext.newPage()
    mobile.on('pageerror', (e) => errors.push(`mobile pageerror: ${e.message}`))
    await openLanding(mobile)
    const overflow = await mobile.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    check(overflow <= 1, `手机官网横向溢出 ${overflow}px`)
    check(await mobile.locator('.site-nav .site-button').isVisible(), '手机端顶部体验按钮不可见')
    check(!(await mobile.locator('.site-links').isVisible()), '手机端应隐藏桌面导航链接')
    await mobile.screenshot({ path: path.join(SHOTS, 'site-16-mobile-landing.png') })
    await mobile.locator('.site-nav .site-button').click()
    await mobile.locator('.web-app .home-screen').waitFor()
    const barBox = await mobile.locator('.web-appbar').boundingBox()
    check(!!barBox && barBox.width <= 390.5, '手机端工作台顶栏超出视口')
    check((await mobile.locator('.web-role-tabs button').count()) === 2, '手机端工作台角色切换缺失')
    await mobile.screenshot({ path: path.join(SHOTS, 'site-17-mobile-webapp.png') })
    await mobileContext.close()
  })
} catch (error) {
  if (!page.isClosed()) {
    try {
      await page.screenshot({ path: path.join(SHOTS, 'site-failure.png') })
    } catch {
      // ignore
    }
  }
  console.error('Site E2E stopped:', error.message)
} finally {
  await browser.close()
}

const failed = results.filter((item) => !item.ok)
console.log(`\n${results.length - failed.length}/${results.length} site steps passed; ${errors.length} browser errors`)
if (errors.length) console.log(errors.join('\n'))
if (failed.length || errors.length) process.exit(1)
