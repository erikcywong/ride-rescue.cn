import { chromium } from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'

const BASE = process.env.APP_URL ?? 'http://127.0.0.1:4173'
const CHROME =
  process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const SHOTS = path.resolve('screenshots')
fs.mkdirSync(SHOTS, { recursive: true })

const results = []
function check(condition, message) {
  if (!condition) throw new Error(message)
}

async function runStep(name, fn) {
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

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox'],
})

const errors = []
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  reducedMotion: 'reduce',
})
const page = await context.newPage()
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console: ${message.text()}`)
})
page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))

const app = page.locator('.app')

async function storedOrders() {
  return page.evaluate(() => JSON.parse(localStorage.getItem('miaodaoxiu-orders-v1') ?? '[]'))
}

async function waitForOrderStatus(id, status) {
  await page.waitForFunction(
    ({ id, status }) => {
      const orders = JSON.parse(localStorage.getItem('miaodaoxiu-orders-v1') ?? '[]')
      return orders.some((order) => order.id === id && order.status === status)
    },
    { id, status },
    { timeout: 7000 },
  )
}

try {
  await runStep('桌面端首页渲染与单均经济模型数字一致', async () => {
    await page.goto(BASE, { waitUntil: 'networkidle' })
    await page.waitForTimeout(350)
    await page.addStyleTag({
      content:
        '*, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; } ::view-transition-old(root), ::view-transition-new(root) { animation-duration: 0s !important; } .toast { visibility: hidden !important; }',
    })
    check((await app.locator('.home-hero h1').innerText()).includes('先诊断'), '首页主标题未出现')
    const pitch = await page.locator('.pitch').innerText()
    check(pitch.includes('一笔电池更换单') && pitch.includes('¥344'), '经营示例金额未渲染')
    check(pitch.includes('¥34.40') && pitch.includes('平台收入 = 技术服务费 ¥8.40 + 配件毛利 ¥26.00'), '平台收入拆分示例不正确')
    check((await page.locator('.category-card').count()) === 6, '常见故障入口应为 6 个')
    await page.screenshot({ path: path.join(SHOTS, '01-home-desktop.png') })
  })

  await runStep('首页六项交互索引 + 叠卡展开 + 吸附卡描线', async () => {
    // 交互亮点索引：桌面左侧按钮打开，6 项一一对应
    await page.locator('.interaction-entry').click()
    await app.locator('.interaction-guide').waitFor()
    check((await app.locator('.interaction-guide li').count()) === 6, '交互亮点索引应有 6 项')
    const guideText = await app.locator('.interaction-guide').innerText()
    for (const title of ['完成反馈按钮', '勾选联动', '叠卡展开', '吸附卡加画线', '惯性滚轮', '圆形扩散转场']) {
      check(guideText.includes(title), `交互亮点索引缺少 ${title}`)
    }
    check(
      (await app.locator('.video-source-card').getAttribute('href')) === 'https://weixin.qq.com/sph/AXpTxQX0rh',
      '交互亮点索引缺少视频来源链接',
    )
    check(guideText.includes('我叫-西瓜同学'), '交互亮点索引缺少视频作者署名')
    check(
      (await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--brand').trim().toLowerCase())) === '#1d9bf0',
      '主品牌色应为 X 风电光蓝 #1d9bf0',
    )
    await page.screenshot({ path: path.join(SHOTS, '21-interaction-guide.png') })
    await app.locator('.sheet-head .icon-button').click()

    // 叠卡展开：默认第 1 张展开，点第 2 张后它滑到最前并展开
    check((await app.locator('.promise-card').count()) === 3, '价格保障叠卡应为 3 张')
    check((await app.locator('.promise-card.is-open').innerText()).includes('先报价'), '默认应展开第 1 张保障卡')
    await app.locator('.promise-card').nth(1).click()
    await page.waitForFunction(
      () => document.querySelector('.promise-card.is-open')?.textContent?.includes('不修只付 ¥44'),
      undefined,
      { timeout: 3000 },
    )
    check((await app.locator('.promise-card.is-open').getAttribute('aria-expanded')) === 'true', '点开的叠卡应 aria-expanded=true')
    await app.locator('.promise-card.is-open').scrollIntoViewIfNeeded()
    await page.waitForTimeout(150)
    await page.screenshot({ path: path.join(SHOTS, '22-home-promise-deck.png') })

    // 吸附卡 + 画线：横向吸附切换，当前卡的手绘线描出
    await app.locator('.snap-tech-section').scrollIntoViewIfNeeded()
    check((await app.locator('.snap-tech-card').count()) === 3, '附近认证师傅吸附卡应为 3 张')
    check((await app.locator('.snap-tech-card.is-active').innerText()).includes('陈师傅'), '默认吸附应停在陈师傅')
    await app.locator('.snap-dots button').nth(1).click()
    await page.waitForFunction(
      () => document.querySelectorAll('.snap-tech-card')[1]?.classList.contains('is-active'),
      undefined,
      { timeout: 5000 },
    )
    check((await app.locator('.snap-tech-card.is-active').innerText()).includes('李师傅'), '吸附卡应切换到李师傅')
    await page.waitForTimeout(260)
    const dashOffset = await app.locator('.snap-tech-card.is-active .snap-draw-line').evaluate(
      (el) => Number.parseFloat(getComputedStyle(el).strokeDashoffset) || 0,
    )
    check(dashOffset === 0, '吸附卡的认证→责任险连线应描出完成')
    const railScroll = await app.locator('.snap-rail').evaluate((el) => el.scrollLeft)
    check(railScroll > 30, '横向滚动应真实移动到第二张卡')
    await page.waitForTimeout(300)
    await page.screenshot({ path: path.join(SHOTS, '23-home-snap-tech.png') })
  })

  await runStep('AI 预诊：未同意时禁用，选择样例并同意后可分析', async () => {
    await app.locator('.hero-ai-button').click()
    await app.locator('.triage-intro').waitFor()
    const startButton = app.locator('.primary-button', { hasText: '开始 AI 预诊' })
    check(await startButton.isDisabled(), '未选择/未同意时按钮应禁用')
    await app.locator('.preset-card').first().click()
    check(await startButton.isDisabled(), '仅选择样例、未勾选同意时按钮仍应禁用')
    await page.screenshot({ path: path.join(SHOTS, '02-ai-triage.png') })
    await app.locator('.consent-line input').check()
    check((await app.locator('.link-consent').getAttribute('class'))?.includes('is-checked'), '勾选后应进入联动状态')
    check((await app.locator('.flow-pill.target.is-on').innerText()).includes('已解锁'), '勾选后目标按钮应显示解锁')
    check((await startButton.getAttribute('class'))?.includes('is-linked-ready'), '勾选后 CTA 应获得解锁高亮')
    check(await startButton.isEnabled(), '同意后按钮应可用')
    await page.screenshot({ path: path.join(SHOTS, '02b-ai-consent-linked.png') })
    await startButton.click()
    await app.locator('.ai-loading-card').waitFor()
    await app.locator('.ai-result-hero').waitFor({ timeout: 5000 })
    check((await app.locator('.confidence-ring').innerText()).includes('82%'), '预诊置信度应为 82%')
    check((await app.locator('.ai-price-range').innerText()).replace(/\s/g, '').includes('164–284'), '参考价应为 ¥164–284')
    await page.screenshot({ path: path.join(SHOTS, '03-ai-result.png') })
  })

  await runStep('下单：预估、加急与协议门禁一致', async () => {
    await app.locator('.primary-button', { hasText: '按此参考' }).click()
    await app.locator('.selected-sku-card').waitFor()
    check((await app.locator('.estimate-card').innerText()).includes('164–284'), '普通单预估价应显示 ¥164–284')
    // 加急 +¥10 后应变为 ¥174–294
    await app.locator('.segmented button').nth(1).click()
    check((await app.locator('.estimate-card').innerText()).includes('174–294'), '加急后预估价应显示 ¥174–294')
    check((await app.locator('.segmented-note').innerText()).includes('师傅 ¥4 / 平台调度 ¥6'), '加急费分配说明缺失')
    await app.locator('.segmented button').nth(0).click()
    const publish = app.locator('.primary-button', { hasText: '发布需求' })
    check(await publish.isDisabled(), '未同意协议时不应可发布')
    await page.screenshot({ path: path.join(SHOTS, '04-create-order.png') })
    await app.locator('#order-consent').check()
    check((await app.locator('.consent-linkage').getAttribute('class'))?.includes('is-checked'), '下单同意后应进入联动状态')
    check((await app.locator('.consent-flow .flow-pill.target').innerText()).includes('已解锁 · 发布需求'), '下单同意后应显示发布已解锁')
    check((await publish.getAttribute('class'))?.includes('is-linked-ready'), '下单同意后发布按钮应解锁高亮')
    check(await publish.isEnabled(), '勾选协议后应可发布')
    await page.screenshot({ path: path.join(SHOTS, '04b-create-consent-linked.png') })
    await publish.click()
    await app.locator('.matching-card').waitFor()
    check((await storedOrders()).length === 3, '发布后应有 3 笔订单（2 笔种子 + 1 笔新单）')
    await page.screenshot({ path: path.join(SHOTS, '05-order-matching.png') })
    await app.locator('.eta-card').waitFor({ timeout: 6000 })
    const active = (await storedOrders()).find((order) => order.status !== 'completed')
    check(active?.status === 'accepted', '1.8 秒后应自动接单')
    check((await app.locator('.eta-head').innerText()).includes('8–15'), 'ETA 应显示 8–15 分钟')
    await page.screenshot({ path: path.join(SHOTS, '06-order-accepted.png') })
  })

  let activeId = ''
  await runStep('报价：用户端看到超预估 ¥60 且确认后进入维修', async () => {
    activeId = (await storedOrders()).find((order) => order.status !== 'completed').id
    await app.locator('.demo-action .secondary-button').click()
    await app.locator('.status-spotlight').waitFor()
    check((await storedOrders()).find((order) => order.id === activeId).status === 'inspecting', '应进入检测中状态')
    await app.locator('.demo-action .secondary-button').click()
    await app.locator('.quote-callout').waitFor()
    check((await storedOrders()).find((order) => order.id === activeId).status === 'quote_pending', '应进入待确认报价状态')
    const calloutText = await app.locator('.quote-callout').innerText()
    check(calloutText.includes('上限 ¥284') && calloutText.includes('现场报价 ¥344'), '报价上限/现场价口径不正确')
    const notice = await app.locator('.amber-notice').first().innerText()
    check(notice.includes('超出预估上限 ¥60'), '超预估差额应为 ¥60')
    const bill = await app.locator('.bill-card').innerText()
    for (const token of ['上门服务费', '¥29.00', '检测费', '¥15.00', '检测费减免（确认维修）', '−¥15.00', '维修工时费', '¥55.00', '¥260.00', '待确认合计', '344']) {
      check(bill.includes(token), `报价单缺少 ${token}`)
    }
    await page.screenshot({ path: path.join(SHOTS, '07-quote-confirm.png') })
    await app.locator('.primary-button', { hasText: '确认维修 · 同意报价 ¥344' }).click()
    await app.locator('.repairing-card').waitFor()
    check((await storedOrders()).find((order) => order.id === activeId).status === 'repairing', '确认报价后应进入维修中')
    await page.screenshot({ path: path.join(SHOTS, '08-repairing.png') })
  })

  await runStep('验收支付：旧件、支付方式、金额、评价与质保闭环', async () => {
    await app.locator('.demo-action .secondary-button').click()
    await app.locator('.payment-success-preview').waitFor()
    check((await app.locator('.bill-card').innerText()).includes('应付合计'), '验收页应显示应付合计')
    check((await app.locator('.bill-card').innerText()).includes('344'), '验收页应付应为 ¥344')
    await app.locator('.segmented.compact button', { hasText: '我自己带走' }).click()
    await app.locator('.pay-methods button', { hasText: '支付宝' }).click()
    await page.screenshot({ path: path.join(SHOTS, '09-acceptance-payment.png') })
    await app.locator('.pay-button').click()
    await app.locator('.review-hero').waitFor({ timeout: 5000 })
    const paid = (await storedOrders()).find((order) => order.id === activeId)
    check(paid.status === 'paid' && paid.paymentMethod === 'alipay' && paid.oldPart === 'keep', '支付状态/方式/旧件处置未写入')
    const submit = app.locator('.primary-button', { hasText: '先选择星级再提交' })
    check(await submit.isDisabled(), '未选星级时评价按钮应禁用')
    await app.locator('.stars.is-input button').nth(4).click()
    await app.locator('.review-tags button', { hasText: '准时到达' }).click()
    await app.locator('.review-textarea').fill('响应很快，先报价再维修，旧电池也让我自己带走。')
    await page.screenshot({ path: path.join(SHOTS, '10-review.png') })
    await app.locator('.primary-button', { hasText: '提交评价' }).click()
    await app.locator('.receipt-hero').waitFor()
    const done = (await storedOrders()).find((order) => order.id === activeId)
    check(done.status === 'completed' && done.rating === 5, '评价后订单应完成并保存 5 星')
    const warranty = await app.locator('.warranty-card').innerText()
    check(warranty.includes('电子质保凭证') && warranty.includes('90') && warranty.includes('天剩余'), '电子质保凭证未展示')
    await page.screenshot({ path: path.join(SHOTS, '11-receipt-warranty.png') })
  })

  await runStep('订单、门店、个人中心正常渲染且无充值钱包', async () => {
    await app.locator('.primary-button', { hasText: '返回首页' }).click()
    await app.locator('.home-screen').waitFor()
    await app.locator('.bottom-nav .nav-item', { hasText: '订单' }).click()
    await app.locator('.orders-screen').waitFor()
    check((await app.locator('.order-list-card').count()) === 3, '订单列表应有 3 笔订单')
    check((await app.locator('.order-list-card').first().innerText()).includes('已完成'), '新订单应显示已完成')
    await page.screenshot({ path: path.join(SHOTS, '12-orders-list.png') })
    await app.locator('.bottom-nav .nav-item', { hasText: '门店' }).click()
    await app.locator('.stores-screen').waitFor()
    check((await app.locator('.store-card').count()) === 3, '到店目录应有 3 家门店')
    check(!(await app.locator('.stores-screen').innerText()).includes('推广\n'), '本期目录不应出现已开放推广位')
    await page.screenshot({ path: path.join(SHOTS, '13-stores.png') })
    await app.locator('.merchant-entry-card .secondary-button').click()
    await app.locator('.sheet-panel').waitFor()
    const merchant = await app.locator('.sheet-panel').innerText()
    check(merchant.includes('基础入驻') && merchant.includes('¥69') && merchant.includes('不卖自然排名'), '门店合作口径未完整展示')
    await page.screenshot({ path: path.join(SHOTS, '14-merchant-sheet.png') })
    await app.locator('.sheet-head .icon-button').click()
    await app.locator('.bottom-nav .nav-item', { hasText: '我的' }).click()
    await app.locator('.profile-screen').waitFor()
    const profile = await app.locator('.profile-screen').innerText()
    check(profile.includes('不设充值钱包'), '个人中心应明示不设充值钱包')
    check(profile.includes('有效质保'), '应显示有效质保统计')
    await page.screenshot({ path: path.join(SHOTS, '15-profile.png') })
  })

  await runStep('师傅端：回到工作台显示无进行中作业并可切换身份', async () => {
    await app.locator('.role-switch-inline').click()
    await app.locator('.tech-home-screen').waitFor()
    check((await app.locator('.tech-home-head').innerText()).includes('陈师傅'), '师傅端应显示陈师傅')
    const income = await app.locator('.tech-income-card').innerText()
    check(income.includes('444.00'), '师傅端今日收入应在基础 ¥368.40 上增加本单 ¥75.60')
    await page.screenshot({ path: path.join(SHOTS, '16-tech-home.png') })
    // 桌面左侧切回车主端，为下一轮师傅端流程做准备
    await page.locator('.role-switch button').first().click()
    await app.locator('.home-screen').waitFor()
  })

  await runStep('第二条订单走师傅端：接单→打卡→报价→验收（跨角色）', async () => {
    // 首页直接手动选择“补胎换胎”，无需 AI
    const categories = app.locator('.category-card')
    await categories.filter({ hasText: '补胎换胎' }).click()
    await app.locator('.selected-sku-card').waitFor()
    check((await app.locator('.estimate-card').innerText()).includes('99–124'), '补胎预估价应为 ¥99–124')
    await app.locator('#order-consent').check()
    await app.locator('.primary-button', { hasText: '发布需求' }).click()
    await app.locator('.eta-card').waitFor({ timeout: 6000 })
    const second = (await storedOrders()).find((order) => order.status === 'accepted')
    check(!!second, '新补胎订单应已被接单')
    // 切换到师傅端
    await page.locator('.role-switch button').nth(1).click()
    await app.locator('.tech-home-screen').waitFor()
    check((await app.locator('.tech-job-card').innerText()).includes('轮胎没气'), '工作台应出现补胎作业')
    await app.locator('.tech-job-card').click()
    await app.locator('.tech-customer-card').waitFor()
    check((await app.locator('.status-pill').first().innerText()).includes('师傅正在赶来'), '作业页状态应为已接单')
    await page.screenshot({ path: path.join(SHOTS, '17-tech-job-accepted.png') })
    await app.locator('.primary-button', { hasText: '到达打卡并开始检测' }).click()
    await app.locator('.tech-quote-card').waitFor()
    const quoteText = await app.locator('.tech-quote-card').innerText()
    check(quoteText.includes('待提交') && quoteText.includes('¥40.00'), '师傅现场报价应含配件实价 ¥40')
    check((await app.locator('.tech-quote-card').innerText()).includes('待确认合计'), '师傅报价应有合计')
    await page.screenshot({ path: path.join(SHOTS, '18-tech-job-quote.png') })
    await app.locator('.primary-button', { hasText: '提交报价，等待车主确认' }).click()
    await app.locator('.tech-wait-card').waitFor()
    await page.locator('.pitch .role-switch button').first().click()
    await app.locator('.home-screen').waitFor()
    await app.locator('.bottom-nav .nav-item', { hasText: '订单' }).click()
    const secondId = (await storedOrders()).find((order) => order.skuId === 'T01' && order.status === 'quote_pending').id
    await app.locator('.order-list-card').filter({ hasText: secondId }).click()
    await app.locator('.quote-callout').waitFor()
    const pendingBill = await app.locator('.bill-card').innerText()
    check(pendingBill.includes('124') && !(await app.locator('.amber-notice').count()), '补胎应无超预估，合计 ¥124')
    await app.locator('.primary-button', { hasText: '确认维修 · 同意报价 ¥124' }).click()
    await app.locator('.repairing-card').waitFor()
    await page.locator('.pitch .role-switch button').nth(1).click()
    await app.locator('.tech-home-screen').waitFor()
    await app.locator('.tech-job-card').click()
    await app.locator('.primary-button', { hasText: '维修完成，提交验收' }).click()
    await app.locator('.tech-wait-card').waitFor()
    const settleText = await app.locator('.tech-payout-card').innerText()
    check(settleText.includes('75.60') && settleText.includes('不垫资'), '补胎单师傅到手应为 ¥75.60 且说明配件不抽佣')
    await page.locator('.pitch .role-switch button').first().click()
    await app.locator('.home-screen').waitFor()
    await app.locator('.bottom-nav .nav-item', { hasText: '订单' }).click()
    await app.locator('.order-list-card').filter({ hasText: secondId }).click()
    await app.locator('.payment-success-preview').waitFor()
    await app.locator('.pay-button').click()
    await app.locator('.review-hero').waitFor()
    await app.locator('.text-button', { hasText: '跳过评价' }).click()
    await app.locator('.receipt-hero').waitFor()
    const finalOrders = await storedOrders()
    check(finalOrders.filter((order) => order.status === 'completed').length === 4, '全部 4 笔订单应完成')
  })

  await runStep('AI 预诊页的“手动选择故障”可带入下单', async () => {
    await app.locator('.primary-button', { hasText: '返回首页' }).click()
    await app.locator('.home-screen').waitFor()
    await app.locator('.hero-ai-button').click()
    await app.locator('.triage-intro').waitFor()
    await app.locator('.text-button', { hasText: '不想用 AI？手动选择故障' }).click()
    await app.locator('.sku-picker-list').waitFor()
    await app.locator('.sku-picker-row', { hasText: '电机无力 / 异响' }).click()
    await app.locator('.selected-sku-card').waitFor()
    check((await app.locator('.selected-sku-card').innerText()).includes('电机无力 / 异响'), '手动选择后应带入对应故障')
    check((await app.locator('.estimate-card').innerText()).includes('164–274'), '电机控制器预估价应为 ¥164–274')
    await app.locator('.top-bar .icon-button').click()
    await app.locator('.home-screen').waitFor()
  })

  await runStep('只检测不维修：应付 ¥44、无配件出库、无电子质保', async () => {
    await app.locator('.category-card', { hasText: '电池故障' }).click()
    await app.locator('.selected-sku-card').waitFor()
    await app.locator('#order-consent').check()
    await app.locator('.primary-button', { hasText: '发布需求' }).click()
    await app.locator('.eta-card').waitFor({ timeout: 6000 })
    const declinedId = (await storedOrders()).find((order) => order.status === 'accepted').id
    await app.locator('.demo-action .secondary-button').click()
    await app.locator('.status-spotlight').waitFor()
    await app.locator('.demo-action .secondary-button').click()
    await app.locator('.quote-callout').waitFor()
    await app.locator('.text-button', { hasText: '只检测，不维修' }).click()
    await app.locator('.inline-confirm-card').waitFor()
    check((await app.locator('.inline-confirm-card').innerText()).includes('¥44'), '只检测确认卡应写明应付 ¥44')
    await app.locator('.primary-button', { hasText: '确认只检测 · 付 ¥44' }).click()
    await app.locator('.payment-success-preview').waitFor()
    const inspectionBill = await app.locator('.bill-card').innerText()
    check(inspectionBill.includes('应付合计') && inspectionBill.includes('44'), '仅检测应付金额应为 ¥44')
    check(!(await app.locator('.parts-card').count()), '仅检测不应出现配件质保卡')
    await app.locator('.pay-button').click()
    await app.locator('.review-hero').waitFor()
    check((await app.locator('.review-hero').innerText()).includes('本次仅检测'), '仅检测评价页文案应正确')
    await app.locator('.text-button', { hasText: '跳过评价' }).click()
    await app.locator('.receipt-hero').waitFor()
    check((await app.locator('.receipt-hero').innerText()).includes('检测已完成'), '仅检测凭证应显示检测已完成')
    check(!(await app.locator('.warranty-card').count()), '仅检测不应生成配件质保')
    const declined = (await storedOrders()).find((order) => order.id === declinedId)
    check(declined.inspectionOnly && declined.status === 'completed' && declined.paidTotal === 44, '仅检测订单应关单且实付 ¥44')
    await page.screenshot({ path: path.join(SHOTS, '20-inspection-only-receipt.png') })
  })

  await runStep('惯性滚轮：滑动吸附选择上门时间，写入订单 ETA', async () => {
    await app.locator('.primary-button', { hasText: '返回首页' }).click()
    await app.locator('.home-screen').waitFor()
    await app.locator('.category-card', { hasText: '补胎换胎' }).click()
    await app.locator('.selected-sku-card').waitFor()
    await app.locator('.appointment-row').click()
    await app.locator('.wheel-shell').waitFor()
    check((await app.locator('.wheel-item').count()) === 7, '滚轮应有 7 个上门时间选项')
    check((await app.locator('.wheel-item.is-selected').innerText()).includes('尽快上门'), '滚轮默认应选中尽快上门')
    // 直接把滚轮滚动到第 4 项；onScroll 应与吸附位置联动更新选中项
    await app.locator('.wheel-viewport').evaluate((el) => {
      el.scrollTop = 46 * 3
    })
    await page.waitForFunction(
      () => document.querySelector('.wheel-item.is-selected')?.textContent?.includes('今天 18:30'),
      undefined,
      { timeout: 3000 },
    )
    check((await app.locator('.wheel-selected-row').innerText()).includes('今天 18:30'), '滚轮选中项应联动到底部已选时间')
    await page.waitForTimeout(300)
    await page.screenshot({ path: path.join(SHOTS, '24-wheel-sheet.png') })
    await app.locator('.wheel-sheet .primary-button').click()
    await app.locator('.appointment-row').waitFor()
    check((await app.locator('.appointment-row').innerText()).includes('今天 18:30'), '确认时间后下单页应回显预约时间')
    await app.locator('#order-consent').check()
    await app.locator('.primary-button', { hasText: '发布需求' }).click()
    await app.locator('.eta-card').waitFor({ timeout: 7000 })
    const scheduledOrder = (await storedOrders()).find(
      (order) => order.status === 'accepted' && order.appointment === '今天 18:30',
    )
    check(!!scheduledOrder, '预约时间应随订单持久化保存')
    check((await app.locator('.eta-head h2.is-scheduled').innerText()).includes('今天 18:30'), '接单后的 ETA 区应显示预约时间')
    check((await app.locator('.eta-head').innerText()).includes('按时上门'), '预约订单不应显示“动态预估”')
    await page.screenshot({ path: path.join(SHOTS, '25-order-scheduled.png') })
  })

  await runStep('手机视口：全屏布局与底部导航可用', async () => {
    const mobile = await context.newPage()
    await mobile.setViewportSize({ width: 390, height: 844 })
    await mobile.goto(BASE, { waitUntil: 'networkidle' })
    await mobile.waitForTimeout(250)
    await mobile.addStyleTag({
      content:
        '*, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; } .toast { visibility: hidden !important; }',
    })
    check(await mobile.locator('.mobile-rolebar').isVisible(), '手机视口应显示身份切换条')
    check(!(await mobile.locator('.pitch').isVisible()), '手机视口应隐藏桌面侧栏')
    await mobile.screenshot({ path: path.join(SHOTS, '18-mobile-home.png') })
    await mobile.locator('.bottom-nav .nav-item', { hasText: '我的' }).click()
    await mobile.locator('.profile-screen').waitFor()
    await mobile.locator('.profile-row', { hasText: '交互亮点' }).click()
    await mobile.locator('.interaction-guide').waitFor()
    check((await mobile.locator('.interaction-guide li').count()) === 6, '手机端交互亮点应同样可打开 6 项')
    await mobile.locator('.sheet-head .icon-button').click()
    await mobile.locator('.mobile-role-switch button').nth(1).click()
    await mobile.locator('.tech-home-screen').waitFor()
    await mobile.screenshot({ path: path.join(SHOTS, '19-mobile-tech.png') })
    await mobile.close()
  })

  await runStep('动效验证（正常动效）：圆形扩散转场 + 完成反馈按钮状态机', async () => {
    const motionContext = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'no-preference',
    })
    const motionPage = await motionContext.newPage()
    motionPage.on('console', (message) => {
      if (message.type() === 'error') errors.push(`motion console: ${message.text()}`)
    })
    motionPage.on('pageerror', (error) => errors.push(`motion pageerror: ${error.message}`))
    await motionPage.goto(BASE, { waitUntil: 'networkidle' })
    const mapp = motionPage.locator('.app')
    check(await motionPage.evaluate(() => typeof document.startViewTransition === 'function'), 'Chrome 应支持 View Transitions API')

    // 06 · 圆形扩散：从点击位置 clip-path 揭开新页面
    await mapp.locator('.hero-ai-button').click()
    await motionPage.waitForFunction(
      () => document.documentElement.classList.contains('circle-transition-running'),
      undefined,
      { timeout: 1500 },
    )
    await motionPage.screenshot({ path: path.join(SHOTS, '25-circle-transition-mid.png') })
    await mapp.locator('.triage-intro').waitFor()
    await motionPage.waitForFunction(
      () => !document.documentElement.classList.contains('circle-transition-running'),
      undefined,
      { timeout: 3000 },
    )

    // 回首页，从品类入口进入下单页，同样是圆形扩散
    await mapp.locator('.top-bar .icon-button').click()
    await mapp.locator('.home-screen').waitFor()
    await mapp.locator('.category-card', { hasText: '电池故障' }).click()
    await motionPage.waitForFunction(
      () => document.documentElement.classList.contains('circle-transition-running'),
      undefined,
      { timeout: 1500 },
    )
    await motionPage.waitForFunction(
      () => !document.documentElement.classList.contains('circle-transition-running'),
      undefined,
      { timeout: 3000 },
    )
    await mapp.locator('.selected-sku-card').waitFor()

    // 01 · 完成反馈按钮：监听 data-state，确认 loading → success → 下一屏
    await motionPage.evaluate(() => {
      window.__feedbackStates = []
      const observer = new MutationObserver(() => {
        const el = document.querySelector('.feedback-button')
        if (!el) return
        const state = el.getAttribute('data-state')
        if (state && window.__feedbackStates[window.__feedbackStates.length - 1] !== state) {
          window.__feedbackStates.push(state)
        }
      })
      observer.observe(document.getElementById('app-shell'), {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['data-state'],
      })
    })
    await mapp.locator('#order-consent').check()
    await mapp.locator('.primary-button', { hasText: '发布需求' }).click()
    await motionPage.waitForFunction(
      () => window.__feedbackStates?.includes('success'),
      undefined,
      { timeout: 2200 },
    )
    const feedbackStates = await motionPage.evaluate(() => window.__feedbackStates)
    check(feedbackStates.includes('loading') && feedbackStates.includes('success'), '按钮应依次经历 loading → success 状态')
    const fb = mapp.locator('.feedback-button')
    check((await fb.getAttribute('data-state')) === 'success', '成功态应保持约 0.64 秒再进入下一步')
    check((await fb.innerText()).includes('已发布，正在匹配'), '成功态按钮应展示成功文案')
    check((await fb.locator('.fb-success-mark').count()) === 1, '成功态应出现绘制勾子图标')
    await motionPage.waitForTimeout(180)
    await motionPage.screenshot({ path: path.join(SHOTS, '26-feedback-button-success.png') })
    await mapp.locator('.matching-card').waitFor({ timeout: 4000 })
    await motionContext.close()
  })
} catch (error) {
  if (!page.isClosed()) {
    try {
      await page.screenshot({ path: path.join(SHOTS, 'failure.png') })
    } catch {
      // ignore
    }
  }
  console.error('E2E stopped:', error.message)
} finally {
  await browser.close()
}

const failed = results.filter((item) => !item.ok)
console.log(`\n${results.length - failed.length}/${results.length} steps passed; ${errors.length} browser errors`)
if (errors.length) console.log(errors.join('\n'))
if (failed.length || errors.length) process.exit(1)
