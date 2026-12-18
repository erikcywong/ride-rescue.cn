# 秒到修 · 多端交付与构建说明

> 版本：v1.1.0（2026-12-17）  
> 共享 Web 核心 + 三端原生壳 + 独立站。三端使用同一个业务核心：报价、抽佣、预约、AI 预诊、六项交互与师傅作业口径不在各端重复实现。

## 1. 交付总览

| 端 | 目录 / 产物 | 技术路线 | 当前状态 |
|---|---|---|---|
| **iOS** | `ios/App/App.xcodeproj`；`assets/ios/`；PWA 图标/清单 | Capacitor 9.2.0（SwiftUI + SPM / WKWebView），iOS 16+，包名 `com.miaodaoxiu.app`，iPhone 竖屏 | **Xcode 工程已生成、Web 核心/图标/启动图已写入、配置已静态校验；当前 Windows 没有 Xcode，尚未编译签名 ipa** |
| **HarmonyOS NEXT** | `harmony/`；`harmony/entry/src/main/resources/rawfile/` | ArkTS Stage 模型 + EntryAbility + 内置 `Web`（ArkWeb）加载离线 rawfile；bundleName `com.miaodaoxiu.app`，versionName 1.1.0 | **DevEco 工程已生成、离线核心与图标已写入、配置已静态校验；当前环境没有 DevEco/Hvigor，尚未编译 hap** |
| **Android** | `android/`；`releases/miaodaoxiu-android-debug-v1.1.0.apk` | Capacitor 9.2.0 + Gradle 9.8.2 / AGP 9.4.1；applicationId `com.miaodaoxiu.app`；versionCode 2 / versionName 1.1.0；minSdk 26 / targetSdk 37 | **已实际构建调试 APK（6,203,776 字节，2026-12-18 蓝色主题重建），v2 调试签名验证通过，包信息经 aapt2 校验** |
| **独立站** | `website/index.html` + `website/icons/` + `website/downloads/`；源码 `site/` | React 19 + Vite 6 单文件；官网 + 完整在线工作台 + Dashboard 实验室；hash `#/app`；响应式；PWA manifest | **已构建并通过桌面/手机浏览器验证；专项 E2E 6/6 通过，0 个浏览器错误** |
| 共享 Web 核心 | `dist/index.html`、`秒到修-可交互原型.html` | React 19 + TypeScript + Vite 6 + `vite-plugin-singlefile` | **14/14 步 Playwright E2E 通过，0 个浏览器错误；离线 file:// 验证 0 外部请求** |

> 说明：iOS / HarmonyOS 的“完整工程源码”不等于“已上架应用”。在当前环境能如实完成的是工程生成、共享核心打包、品牌资源、静态校验，以及 Android 的实际 APK 构建。要得到 TestFlight / App Store 的 ipa、华为应用市场的 hap，需要对应 macOS/Xcode 与 DevEco Studio 以及开发者账号签名。

## 2. 三端如何共享同一核心

- Web 核心构建产物是 `dist/index.html`：JS/CSS 全部内联，应用本身不依赖外网；`manifest.webmanifest`、`icons/`、`splash-2732.png` 作为同目录静态资源。
- `scripts/sync-native.mjs` 把 `dist/` 原样同步到三处：
  - `ios/App/App/public/`：Capacitor iOS 的离线 Web 资源目录；
  - `android/app/src/main/assets/public/`：Capacitor Android 的离线 Web 资源目录；
  - `harmony/entry/src/main/resources/rawfile/`：ArkWeb `$rawfile('index.html')` 读取的随包资源。
- 因此新增功能、业务文案、六项交互只改 `src/`，重新构建并同步即可影响四端；原生壳只负责窗口、状态栏/安全区、入口与打包。
- AndroidMainActivity 启用 `EdgeToEdge`，Web CSS 已使用 `env(safe-area-inset-top/bottom)` 适配刘海与手势条；iOS `Info.plist` 限定 iPhone 竖屏，禁用预览链接与不必要权限；HarmonyOS `Index.ets` 关闭缩放/概览/在线图片并开启 JS + DOM Storage（`localStorage` 需要）。

### 2.1 常用命令（仓库根目录）

```powershell
npm install
npm run build            # 共享 Web 核心 -> dist/index.html
npm run sync:native      # 复制到 iOS / Android / HarmonyOS，同时更新根目录 PWA 资源
npm run build:site       # 独立站 -> website/index.html（会做 site + src 类型检查）
npm run build:all        # 以上三步串联
npm run test:e2e         # 先启动一个本地静态服务；默认地址见 tests/e2e.mjs 的 APP_URL
```

> 如果 Windows 上构建时 esbuild 报系统临时目录 `EPERM / Access is denied`，把 `TEMP`、`TMP` 指向工作区内一个可写目录再构建即可。这是本机沙箱/临时目录权限问题，不是工程代码问题。

### 2.2 品牌资源

`scripts/generate_app_assets.py` 以 Pillow 生成统一的品牌资源：闪电图标（1024 位图母版）、Splash 2732、Android 自适应前景/背景、PWA 192/512/maskable/apple-touch 等。  
`scripts/apply_platform_assets.py` 把母版落到 iOS AppIcon / Splash 图集、Android 各密度 mipmap 与 splash drawable、HarmonyOS layered_image 背景/前景/启动图标。重新生成与落地：

```powershell
npm run assets:generate    # 需要带 Pillow、numpy 的 Python（以及 Windows 字体 msyh*.ttc）
```

品牌资源不是在线占位：iOS 1024 图标、Splash 2732、Android 512 旧版图标/自适应前景背景、HarmonyOS `app_icon.png`、`startIcon.png` 均已替换为「秒到修」自己的闪电标。

## 3. iOS 版本（首先交付）

### 已完成

- 用 Capacitor CLI 9.2.0 生成官方 iOS 工程模板：`ios/App/App.xcodeproj`、`App.swift`、`AppDelegate.swift`、`SceneDelegate.swift`、`CapApp-SPM`、`Assets.xcassets`、`LaunchScreen.storyboard`。
- `capacitor.config.json`：`appId = com.miaodaoxiu.app`、`appName = 秒到修`、`webDir = dist`、背景 `#f7f9fb`（X 风电光蓝主题冷白）。
- Xcode 工程设置：`IPHONEOS_DEPLOYMENT_TARGET = 16.0`、`PRODUCT_BUNDLE_IDENTIFIER = com.miaodaoxiu.app`、`MARKETING_VERSION = 1.1.0`、`CURRENT_PROJECT_VERSION = 2`、`TARGETED_DEVICE_FAMILY = 1`（iPhone）。
- `Info.plist`：`CFBundleDisplayName = 秒到修`；仅竖屏；`UIRequiredDeviceCapabilities = arm64`；`ITSAppUsesNonExemptEncryption = false`（当前无自研/第三方加密）；无定位/麦克风/相机/相册权限声明（原型不调用真实硬件能力）。
- AppIcon 图集已替换为 1024 秒到修电光蓝底白色闪电标；Splash 图集的三张占位已替换为 2732 冷白品牌启动图。
- `ios/App/App/public/` 已打入最新单文件 Web 核心与 PWA 资源（与 `dist/` 同哈希）。
- 验证：`Info.plist` 用 Python `plistlib` 可解析；`project.pbxproj` 关键字段存在；Swift 源文件与 SPM `Package.swift` 匹配 Capacitor 9。

### 尚需在 macOS / Xcode 完成

1. 安装 Xcode 16+ / 命令行工具；从仓库根目录执行 `npm install && npm run build && npm run sync:native`。
2. 打开 `ios/App/App.xcodeproj` 或使用命令行：
   ```bash
   cd ios/App
   xcodebuild -project App.xcodeproj -scheme App -sdk iphonesimulator \
     -configuration Debug -derivedDataPath build CODE_SIGNING_ALLOWED=NO build
   ```
   模拟器无需签名；真机/上架需在 Xcode 的 Signing & Capabilities 选择 Apple Developer Team，Bundle Identifier 如冲突可改为自己的反向域名。
3. 真机运行或 Product → Archive → Organizer → Distribute App → TestFlight / App Store。首次启动需接受 Xcode 解析 SPM 包的网络请求。
4. 上架前补充：App Privacy 问卷、隐私政策 URL、客服支持 URL、App Review 备注（说明演示 AI/支付——若上架，请先接真实合规后端并移除“原型”文案）。

> 在 Windows 下运行 `npx cap sync ios` 会在创建 `CapApp-SPM/symlinks` 时提示 EPERM（Windows 符号链接权限限制）；本项目采用 `scripts/sync-native.mjs` 直接复制 Web 资源，`Package.swift` 已正确指向 `../../../node_modules/@capacitor/ios`，在 macOS 上正常执行 `npx cap sync ios` 即可补齐插件链接。

### 更快的 iPhone 体验路径

独立站 `website/index.html` 附完整 PWA manifest、apple-touch-icon 和 `viewport-fit=cover` 安全区。用 iPhone Safari 打开站点 → 分享 → 「添加到主屏幕」，即可像 App 一样全屏启动，无需等待 ipa 签名。原生 iOS 壳仍是后续上架/离线分发的正式路线。

## 4. HarmonyOS NEXT 版本

### 已完成

- 标准 Stage 工程结构：`AppScope/app.json5`、根与 `entry` 的 `build-profile.json5`、`hvigorfile.ts`、`hvigor/hvigor-config.json5`、`oh-package.json5`、`entry/src/main/module.json5`。
- `EntryAbility.ets` 使用 `@kit.AbilityKit` / `@kit.ArkUI` 加载 `pages/Index`；`Index.ets` 使用 `@kit.ArkWeb` 的 `webview.WebviewController` + `Web({ src: $rawfile('index.html') })`，开启 `javaScriptAccess`、`domStorageAccess`、`fileAccess`、`imageAccess`，关闭缩放与在线图片，背景 `#F7F9FB`。
- 资源：`AppScope` 与 `entry` 均有 `layered_image.json`、`background.png`、`foreground.png`、`app_icon.png`；`entry` 有 `startIcon.png`、字符串、启动窗口背景色、`main_pages.json`。
- `rawfile/` 已随包打入最新 Web 核心、`manifest.webmanifest`、`icons/`、`splash-2732.png`，完全离线，不需要 INTERNET 权限。
- 应用信息：bundleName `com.miaodaoxiu.app`、vendor `miaodaoxiu`、versionCode `1001000`、versionName `1.1.0`；targetSdkVersion `6.0.0(20)`、compatibleSdkVersion `5.0.4(16)`、runtimeOS `HarmonyOS`。
- 验证：所有 JSON/JSON5 文件可解析；关键资源引用检查通过；Web 核心哈希与 `dist/index.html` 一致。

### 尚需在 DevEco Studio 完成

1. 安装 **DevEco Studio 6.0+**，用 File → Open 打开 `harmony` 目录，等待 ohpm / Hvigor Sync。
2. 若本机 SDK 不是 API 20/16，按提示在根 `build-profile.json5` 对齐 `targetSdkVersion` / `compatibleSdkVersion`。
3. 打开 Project Structure → Signing Configs，配置自动签名或调试证书（当前工程不绑定任何团队签名）。
4. 连接真机 / 模拟器运行；或命令行：
   ```powershell
   hvigorw assembleHap --mode module -p product=default -p buildMode=debug --no-daemon
   ```
   生成 HAP 后可在 DevEco 安装到设备；上架 AppGallery 还需华为开发者账号、隐私声明、软件包签名与审核。

> 本机没有 DevEco / hvigorw / hdc，**未实际编译 HAP**。若首次 Sync 对 hvigor 版本/模型版本有提示，以 DevEco 自动迁移为准；业务代码只依赖内置 ArkWeb，无第三方 ohpm 依赖。

## 5. Android 版本

### 已实际完成并验证

- Capacitor 9.2.0 官方 Android 模板：`android/app`、Gradle Wrapper 9.8.2、AGP 9.4.1、Kotlin 版本由模板管理。
- 包信息（`aapt2 dump badging`）：`package: com.miaodaoxiu.app`、`versionCode=2`、`versionName=1.1.0`、`minSdkVersion=26`、`targetSdkVersion=37`、`compileSdkVersion=37`、`application-label: 秒到修`。
- 主题：`AppTheme.NoActionBar` 关闭 ActionBar、冷白窗口背景；`AppTheme.NoActionBarLaunch` 使用 SplashScreen 背景 `#F7F9FB`、`@mipmap/ic_launcher` 与 `postSplashScreenTheme`；`MainActivity` 启用 EdgeToEdge；Web CSS 处理安全区。
- 品牌资源：mipmap 五档密度 `ic_launcher.png`、`ic_launcher_round.png`、`ic_launcher_foreground.png` 已替换；全部方向/密度的 `splash.png` 已用新 Splash 按原尺寸生成；`ic_launcher_background` 颜色改为 `#1D9BF0`（X 风电光蓝），theme-primary 同步 `#1D9BF0`、`colorPrimaryDark #0F1419`。
- 资源版本：`build.gradle` versionCode 2 / versionName 1.1.0；`colors.xml` 定义 colorPrimary/brand 与 `splash_background`；包名 `com.miaodaoxiu.app`。
- 实际构建命令（本机临时工具链）：Java 21.0.13.1（Microsoft OpenJDK）、Android SDK Platform 37.0 + Build-tools 37.0.0 + Platform-tools 37.0.4、Gradle 9.8.2，`gradlew.bat assembleDebug --no-daemon` 成功（62 tasks）。
- 产物：`android/app/build/outputs/apk/debug/app-debug.apk`，已复制为 **`releases/miaodaoxiu-android-debug-v1.1.0.apk`**（6,203,776 字节，SHA-256 `23C7D5D2ED0C552126110072E29E1ADD346F39D95287C3ABEE46BD5208E1A931`；2026-12-18 用 X 风电光蓝图标与 Web 核心重建）。APK 内 `assets/public/index.html` 与 `dist/index.html` 的 SHA-256 均为 `d0154d31edfd7696d51a759fb406c04a91e4265be8b5714c00b1a6d5a57259e8`（513,391 字节）。
- 签名校验：`apksigner verify --verbose --print-certs` 显示 `Verifies`，APK Signature Scheme v2：true，签名者 `CN=Android Debug`（调试签名，不可用于应用商店发布）。

> 本机没有 Android 模拟器/真机，**没有做安装后的运行验证**；已做 aapt2 包信息检查、签名校验、APK 内容与 Web 资源哈希校验。

### 在开发机重编

要求：JDK 21+、Android SDK Platform 37.0、Build-tools 37.0.0、Platform-tools，环境变量 `JAVA_HOME`、`ANDROID_HOME` 指向对应目录。

```powershell
npm install
npm run build
npm run sync:native
cd android
.\gradlew.bat assembleDebug --no-daemon
```

正式发布：生成自己的 keystore，在 `android/app/build.gradle` 的 `signingConfigs`/`buildTypes` 配置 release 签名，执行 `assembleRelease` / App Bundle（`bundleRelease`），在 Google Play / 国内应用商店补隐私政策、数据安全表单、权限说明、软著/备案等（按发行地区要求）。

> 权限提示：模板默认声明了 `android.permission.INTERNET`（Capacitor WebView 常用）。当前原型不发起真实网络请求、不调用真实定位/相机/麦克风/支付；正式上线前请按实际接入能力最小化权限并更新隐私声明。

## 6. 独立站

### 结构

- 源码：`site/index.html`、`site/main.tsx`、`site/site.css`、`site/blueprint-lab.tsx`、`site/vite-env.d.ts`；构建配置 `vite.site.config.ts`。
- 产物：`website/index.html`（单文件，约 800 KB / 799,793 字节，含 JS/CSS/内联截图）、`website/icons/`、`website/manifest.webmanifest`、`website/downloads/`、`CNAME`、`robots.txt`、`sitemap.xml`。
- 官网区块：Header/导航、Hero、6 个产品能力、车主/师傅角色卡、六项交互、**Dashboard 实验室（两期新视频参考：6 种 Dashboard 排版 + 4 个高级交互）**、商业/定价模型、四端下载、FAQ、Footer。
- 完整工作台：点击任一「在线体验 / 进入完整工作台 / 以车主身份体验 / 以师傅身份体验」进入 `#/app`；`App` 使用 `variant="web"` 渲染——不显示原型手机框和展示侧栏，而是有工作台顶栏（返回官网、车主/师傅切换、六项交互亮点）、完整功能页与底部导航，宽屏内容自适应居中，≤900px 转为移动布局。
- 工作台共享全部 App 功能：车主端 AI 预诊、手动选故障、下单/预约滚轮、订单追踪、确认报价、只检测、验收支付、评价、电子质保、订单列表、到店目录、个人中心、规则/隐私弹层；师傅端工作台、作业全流程、收入规则；六项交互全部可用。
- 下载区链接（均位于 `website/downloads/`）：
  - `miaodaoxiu-ios-xcode-v1.1.0.zip`：完整 iOS Xcode 工程源码；
  - `miaodaoxiu-harmonyos-project-v1.1.0.zip`：完整 HarmonyOS DevEco 工程源码；
  - `miaodaoxiu-android-debug-v1.1.0.apk`：已构建的 Android 调试安装包；
  - `miaodaoxiu-web-standalone-v1.1.0.html`：可离线打开的单文件原型；
  - `miaodaoxiu-business-diagnosis-zh.md`、`miaodaoxiu-multi-platform-delivery-zh.md`：商业诊断与本说明。
- 路由：首页区块用原生锚点 `#features`、`#downloads` 等；进入工作台 `history.pushState('#/app')`，返回用 `history.pushState` 回首页并回顶部；直接打开 `index.html#/app` 也可进入工作台；浏览器 Back 会还原。
- 移动端：官网从双栏变单栏；工作台隐藏桌面内容边距、使用全屏高度与安全区；下载卡/角色卡/交互卡单列。

### 正式域名与 GitHub Pages

- **正式站点网址**：<https://www.ride-rescue.cn/>；进入工作台：<https://www.ride-rescue.cn/#/app>。根域 <https://ride-rescue.cn/> 指向同一 GitHub Pages 站点（由 GitHub 重定向到 www 主域名）。
- **GitHub 仓库**：<https://github.com/erikcywong/ride-rescue.cn>（public）。`main` 分支保存全部源码、文档、三端工程和 `website/` 产物；`gh-pages` 分支根目录是用于发布的 `website/` 内容（含 `CNAME`、`.nojekyll`、`icons/`、`downloads/`）。
- **GitHub 仓库更名**：2026-12-18 从 `rider-rescue.cn` 更名为 `ride-rescue.cn`；旧仓库 URL 由 GitHub 自动 301 重定向，本地 `origin` 已更新为新 URL。
- **GitHub Pages 配置**：source = `gh-pages` `/`，legacy 构建，无需 Actions / Node 服务端；自定义域名 `cname = www.ride-rescue.cn`，最新构建 `status = built`、无 error。默认地址 <https://erikcywong.github.io/ride-rescue.cn/> 会重定向到正式自定义域名，不单独作为发布入口。
- **canonical / Open Graph / Twitter / sitemap / robots** 均已指向 `https://www.ride-rescue.cn/`；manifest 的 `start_url` 为 `./index.html#/app`。`public/CNAME` 内容为 `www.ride-rescue.cn`，`public/.nojekyll` 阻止 Jekyll 处理带下划线的静态资源。
- **DNS 已生效（2026-12-18 查询）**：
  - `www.ride-rescue.cn` → CNAME `erikcywong.github.io`（Google DoH Status 0）。
  - `ride-rescue.cn` → A `185.199.108.153`、`185.199.109.153`、`185.199.110.153`、`185.199.111.153`（Google DoH Status 0）。
  - 该配置与此前 `riderbank.space` 的 www 主域名 + apex 四条 A 记录模式一致。
- **HTTPS 已生效**：2026-12-18 查询 GitHub Pages API：`https_certificate.state = approved`，证书域名含 `www.ride-rescue.cn`、`ride-rescue.cn`，`expires_at = 2027-03-18`；`https_enforced = true`。正式域名可打开官网并进入 `#/app` 完整工作台；`https://ride-rescue.cn/` 301 → `https://www.ride-rescue.cn/`；`http://` 访问也 301 到 HTTPS www。2026-12-18 蓝色主题改版与 Dashboard 实验室均已同步重建并推送 deployment；详见 `docs/Dashboard实验室落地说明.md`。

### 本地打开与部署

由于浏览器对 `file://` 的 manifest/下载行为有限制，建议用任意静态服务器：

```powershell
# 在仓库根目录
python -m http.server 4174 --bind 127.0.0.1 --directory website
# 打开 http://127.0.0.1:4174/
# 直接进入工作台：http://127.0.0.1:4174/#/app
```

部署到任意静态托管（Cloudflare Pages / Vercel / 对象存储 + CDN / Nginx）时，把 `website/` 整个目录作为站点根目录上传即可；不需要 Node 服务端。建议给站点配置 HTTPS（PWA 安装与安全上下文所需）。哈希路由无需 Nginx rewrite；若部署在子路径，请保持 `./` 相对资源路径，`vite.site.config.ts` 默认相对 base。

### 站点验证

- 桌面 1440×1000：Hero、六区块、FAQ、Footer 与 Dashboard 实验室截图无控制台错误；页面滚动高度约 8519px（包含新增区块）。
- 从 Hero CTA 进入 `#/app` 后 `.home-screen` 渲染；切换师傅端进入 `.tech-home-screen`；点「返回官网」hash 清空、官网恢复。
- 站点专项 E2E：`tests/site.e2e.mjs` 在 4174 静态服务上 **6/6 步通过，0 个浏览器 console/pageerror**：
  1. 桌面官网内容完整（6 能力卡、2 角色卡、6 交互卡、4 下载卡、5 FAQ），锚点区块存在、无横向溢出；
  2. 下载区 4 个平台产物链接 HTTP 200、文件大小合理；iOS/HarmonyOS 未完成构建状态如实标注、Android 实际构建状态已标注；
  3. 从官网 CTA 进入工作台，完整走通车端 AI 预诊 → 预约滚轮（今天 18:30）→ 下单 → 超预估 ¥60 确认 → 维修 → 验收支付 → 评价 → 质保；返回官网 hash 清空；
  4. 以师傅身份直达 `.tech-home-screen`；全新页面打开 `#/app` 默认进入车主端工作台，六项交互亮点索引含 6 条；
  5. **Dashboard 实验室**：两个新视频链接与标题/作者、6 种排版预览、多组件数据联动（今日→本周：128→794 单、96.4%→96.2%、首柱 32→212）、跨区域同步（深圳→成都：794→533 单、94.9%、首柱 160、队列/师傅更新）、状态切换（接单中→忙碌中→休息中→接单中）、悬浮导航（总览/订单/收入内容与 active 同步）；
  6. 手机 390×844：官网单栏、无横向溢出、顶部 CTA 进入工作台，工作台顶栏/角色切换不超视口。
- `tests/offline-check.mjs`：根目录 `秒到修-可交互原型.html` 与 `website/downloads/miaodaoxiu-web-standalone-v1.1.0.html` 均在 Chrome `file://` 下渲染首页，**外部网络请求 0，page error 0**。

## 7. 验证矩阵

| 验证项 | 状态 | 说明 |
|---|---|---|
| Web 核心主流程 E2E（14 步） | 通过 | 多端改动完成后最终回归：14/14 passed，0 browser errors；见 `tests/e2e.mjs` 与 `screenshots/` |
| 六项交互（正常动效 + reduced-motion） | 通过 | 含 View Transition 动画、FeedbackButton 状态机、滚轮写入 ETA |
| 独立站官网（桌面/手机）截图与锚点 | 通过 | 静态单文件、无 console errors |
| 独立站 E2E（6 步） | 通过 | 官网、下载链接、站内完整车主流程、师傅直达与深链、Dashboard 实验室六个排版与四个交互、手机视口；6/6 passed，0 browser errors |
| 离线单文件 file:// 校验 | 通过 | 根 HTML + 站点下载 HTML：外部网络请求 0，page error 0 |
| 交付包静态校验（verify_delivery.py） | 通过 | 共享核心哈希、iOS/HarmonyOS/Android 配置、APK 内容、站点下载文件、zip 完整性全部 PASS |
| iOS 工程静态校验 | 通过 | plist 可解析、bundle id/版本/方向/图标/离线资源存在；未编译（无 Xcode） |
| HarmonyOS 工程静态校验 | 通过 | JSON5 可解析、资源引用/包名/rawfile 存在；未编译（无 DevEco） |
| Android Gradle 构建 | 通过 | 调试 APK 生成；v2 签名 Verifies；aapt2 包信息核对 |
| Android 真机 / 模拟器安装运行 | 待设备 | 本机无 adb 设备/模拟器 |
| iOS/鸿蒙签名上架 | 待账号与专用 IDE | 需 macOS/Xcode、Apple Developer、DevEco、华为签名 |

## 8. 关键文件索引

```text
capacitor.config.json         Capacitor 共享配置（com.miaodaoxiu.app）
vite.config.ts                共享 Web 核心构建（单文件）
vite.site.config.ts           独立站构建（site/ → website/）
tsconfig.site.json            站点类型检查
ios/                          Xcode 工程（Capacitor 9）
harmony/                      DevEco Stage 工程（ArkTS + ArkWeb）
android/                      Gradle Android 工程
site/                         独立站源码
website/                      独立站静态产物（index.html + icons + downloads）
releases/                     Android 调试 APK
assets/                       图标/Splash 设计母版
public/                       PWA manifest、icons、splash
scripts/sync-native.mjs       共享核心 → 三端 + 根目录同步
scripts/generate_app_assets.py 生成品牌资源
scripts/apply_platform_assets.py 落到各端资源目录
docs/多端交付与构建说明.md    本文件
```

## 9. 上线前必须补齐的生产项（不因“多端”而改变）

- 真实后端、账号/登录、师傅与门店实名/资质审核、订单状态与支付分账（持牌支付机构）、风控与反作弊；
- 真实 AI 模型与人工兜底、成本上限、素材隐私与删除策略、模型评测；
- 真实定位/地图/虚拟号/消息/发票/电子质保与售后工单；责任险、产品责任险、电池安全与回收合规；
- Apple / 华为 / Google / 国内应用商店的上架材料、隐私政策、用户协议、权限最小化与地区合规；
- 独立站域名、HTTPS、ICP/公安备案（按部署地区）、SEO 与监控；PWA 可后续加 Service Worker 做离线缓存与推送。

> 当前交付是“可用、可评审、可继续开发的多端原型体系”：Android 已有可安装调试包，iOS / HarmonyOS 有可导入官方 IDE 的完整工程，独立站已包含全部功能并且不需要构建后端即可运行。
