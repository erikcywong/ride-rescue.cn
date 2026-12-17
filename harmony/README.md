# 秒到修 · HarmonyOS NEXT 应用

这是一个 **ArkTS 原生 Stage 应用壳**：`EntryAbility` 加载 `pages/Index`，`Index.ets` 用系统 `Web`（ArkWeb）组件载入随包内置的 `entry/src/main/resources/rawfile/index.html`。所有业务与六项交互都来自与 Web/iOS/Android 共享的同一个 Web 核心，**离线可用**。

## 为什么用 ArkWeb 壳

- 与 iOS / Android / 独立站共用一套业务口径与交互，避免四端各自维护报价、抽佣和确认报价规则。
- ArkTS 原生入口、应用图标、启动页、Stage 配置、ArkWeb 容器都是真正 HarmonyOS 工程结构；不是把站外 URL 套壳，`rawfile` 随 HAP 一起分发。
- 当前不申请网络权限：原型不调用真实定位、麦克风、支付或大模型。

## 环境与构建

1. 安装 **DevEco Studio 6.0+**（已含 HarmonyOS SDK、Hvigor、ohpm、hvigorw）；本项目以 `targetSdkVersion 6.0.0(20)`、`compatibleSdkVersion 5.0.4(16)` 为基线，如你的 SDK 版本不同，在 DevEco 打开时同步修改根目录 `build-profile.json5`。
2. 用 DevEco Studio 打开本 `harmony` 目录，等待 Hvigor / ohpm sync；首次会自动生成 `local.properties`、`.hvigor` 等本机文件。
3. 配置自动签名或调试证书（File → Project Structure → Signing Configs；根 `build-profile.json5` 默认不绑定任何签名）。
4. 选择模拟机或真机运行，或执行：

   ```powershell
   hvigorw assembleHap --mode module -p product=default -p buildMode=debug --no-daemon
   ```

   构建产物通常在 `entry/build/default/outputs/default/entry-default-unsigned.hap`（以实际 Hvigor 输出为准）。

> 本仓库在 Windows 环境生成并静态校验了 HarmonyOS 工程配置；当前机器没有 DevEco / Hvigor / SDK，**尚未实际编译 HAP**。首次在 DevEco 打开时请按其提示对齐 SDK 版本并完成签名。

## 同步最新 Web 核心

Web 核心改动后，在仓库根目录执行：

```powershell
npm run build
node scripts/sync-native.mjs
```

`scripts/sync-native.mjs` 会把 `dist/` 的 `index.html`（含内联 JS/CSS）、`manifest.webmanifest`、`icons/`、`splash-2732.png` 复制到 `harmony/entry/src/main/resources/rawfile/`，同时刷新 iOS `App/App/public/` 与 Android 资源目录。

## 体验内容

与 [根 README](../README.md) 一致：车主端 AI 预诊、下单、确认报价、支付、评价、质保、门店、个人中心；师傅端工作台、作业、收入；六项交互（完成反馈按钮、勾选联动、叠卡展开、吸附卡加画线、惯性滚轮、圆形扩散转场）。  
详见 [六大交互落地说明](../docs/六大交互落地说明.md) 与 [多端交付与构建说明](../docs/多端交付与构建说明.md)。
