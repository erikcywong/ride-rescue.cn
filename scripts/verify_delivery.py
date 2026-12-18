"""Static and artifact checks for the multi-platform delivery. Standard library only."""

from __future__ import annotations

import hashlib
import json
import plistlib
import re
import sys
import zipfile
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
FAILED: list[str] = []


def check(condition: bool, message: str) -> None:
    if condition:
        print(f"PASS  {message}")
    else:
        print(f"FAIL  {message}")
        FAILED.append(message)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def load_json5(path: Path):
    text = path.read_text(encoding="utf-8")
    text = re.sub(r"//[^\n]*", "", text)
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    text = re.sub(r",(\s*[}\]])", r"\1", text)
    return json.loads(text)


def main() -> int:
    core = ROOT / "dist" / "index.html"
    core_hash = sha256(core)
    copies = [
        ROOT / "秒到修-可交互原型.html",
        ROOT / "ios/App/App/public/index.html",
        ROOT / "android/app/src/main/assets/public/index.html",
        ROOT / "harmony/entry/src/main/resources/rawfile/index.html",
        ROOT / "website/downloads/miaodaoxiu-web-standalone-v1.1.0.html",
    ]
    for path in copies:
        check(path.exists() and sha256(path) == core_hash, f"共享 Web 核心一致：{path.relative_to(ROOT)}")

    # iOS
    plist_path = ROOT / "ios/App/App/Info.plist"
    with plist_path.open("rb") as fh:
        plist = plistlib.load(fh)
    check(plist.get("CFBundleDisplayName") == "秒到修", "iOS 显示名为 秒到修")
    check(plist.get("UISupportedInterfaceOrientations") == ["UIInterfaceOrientationPortrait"], "iOS 仅竖屏")
    check(plist.get("ITSAppUsesNonExemptEncryption") is False, "iOS 出口合规键存在")
    pbx = (ROOT / "ios/App/App.xcodeproj/project.pbxproj").read_text(encoding="utf-8")
    for token, label in [
        ("IPHONEOS_DEPLOYMENT_TARGET = 16.0;", "iOS 最低版本 16.0"),
        ("MARKETING_VERSION = 1.1.0;", "iOS 版本 1.1.0"),
        ("CURRENT_PROJECT_VERSION = 2;", "iOS 构建号 2"),
        ("TARGETED_DEVICE_FAMILY = 1;", "iOS 仅 iPhone"),
        ("PRODUCT_BUNDLE_IDENTIFIER = com.miaodaoxiu.app;", "iOS bundle id"),
    ]:
        check(token in pbx, label)
    package_swift = (ROOT / "ios/App/CapApp-SPM/Package.swift").read_text(encoding="utf-8")
    check('path: "../../../node_modules/@capacitor/ios"' in package_swift, "iOS SPM 本地 Capacitor 依赖")
    check(".iOS(.v16)" in package_swift, "iOS SPM 平台版本")
    check((ROOT / "ios/App/App/AppDelegate.swift").exists(), "iOS AppDelegate 存在")
    check((ROOT / "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png").stat().st_size > 50_000, "iOS 品牌图标存在")
    check((ROOT / "ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732.png").stat().st_size > 100_000, "iOS 品牌启动图存在")

    # HarmonyOS
    harmony = ROOT / "harmony"
    app = load_json5(harmony / "AppScope/app.json5")["app"]
    check(app["bundleName"] == "com.miaodaoxiu.app", "HarmonyOS bundleName")
    check(app["versionName"] == "1.1.0", "HarmonyOS versionName 1.1.0")
    check(app["icon"] == "$media:layered_image", "HarmonyOS 应用使用分层图标")
    profile = load_json5(harmony / "build-profile.json5")
    product = profile["app"]["products"][0]
    check(product["targetSdkVersion"] == "6.0.0(20)" and product["compatibleSdkVersion"] == "5.0.4(16)", "HarmonyOS SDK 版本")
    module = load_json5(harmony / "entry/src/main/module.json5")["module"]
    check(module["mainElement"] == "EntryAbility" and module["type"] == "entry", "HarmonyOS Stage 模块")
    ability = module["abilities"][0]
    for ref in [ability["srcEntry"], "src/main/ets/pages/Index.ets", "src/main/resources/base/profile/main_pages.json"]:
        check((harmony / "entry" / ("src/main/" + ref if not ref.startswith("src/") else ref)).exists(), f"HarmonyOS 文件存在：{ref}")
    for folder in [harmony / "AppScope/resources/base/media", harmony / "entry/src/main/resources/base/media"]:
        layered = load_json5(folder / "layered_image.json")["layered-image"]
        for key in ["background", "foreground"]:
            name = layered[key].split(":", 1)[1]
            check((folder / (name + ".png")).exists(), f"HarmonyOS 分层图标资源：{folder.relative_to(harmony)}/{name}.png")
    strings = load_json5(harmony / "entry/src/main/resources/base/element/string.json")["string"]
    check(any(s["name"] == "EntryAbility_label" and s["value"] == "秒到修" for s in strings), "HarmonyOS 中文应用名")
    colors = load_json5(harmony / "entry/src/main/resources/base/element/color.json")["color"]
    check(any(c["name"] == "start_window_background" for c in colors), "HarmonyOS 启动窗口背景色")
    index_ets = (harmony / "entry/src/main/ets/pages/Index.ets").read_text(encoding="utf-8")
    check("$rawfile('index.html')" in index_ets and "domStorageAccess(true)" in index_ets and "javaScriptAccess(true)" in index_ets, "HarmonyOS ArkWeb 离线加载配置")

    # Android source + APK
    gradle = (ROOT / "android/app/build.gradle").read_text(encoding="utf-8")
    check("versionCode 2" in gradle and 'versionName "1.1.0"' in gradle, "Android 版本配置")
    strings_xml = (ROOT / "android/app/src/main/res/values/strings.xml").read_text(encoding="utf-8")
    check('<string name="app_name">秒到修</string>' in strings_xml, "Android 中文应用名")
    check((ROOT / "android/app/src/main/res/values/colors.xml").exists(), "Android 品牌颜色资源")
    apk = ROOT / "releases/miaodaoxiu-android-debug-v1.1.0.apk"
    check(apk.exists() and apk.stat().st_size > 5_000_000, "Android 调试 APK 产物存在")
    with zipfile.ZipFile(apk) as z:
        check("AndroidManifest.xml" in z.namelist(), "APK 内含 AndroidManifest")
        embedded = z.read("assets/public/index.html")
        check(hashlib.sha256(embedded).hexdigest() == core_hash, "APK 内 Web 核心与 dist 一致")
    check((ROOT / "releases/miaodaoxiu-android-debug-v1.1.0.apk").stat().st_size == 6_203_776, "APK 文件大小与文档一致")

    # Website + downloads
    site = ROOT / "website/index.html"
    html = site.read_text(encoding="utf-8")
    check("<title>秒到修" in html and "完整工作台" in html, "独立站单文件含官网与工作台")
    check("https://weixin.qq.com/sph/AXpTxQX0rh" in html and "我叫-西瓜同学" in html, "独立站六项交互含视频来源与作者署名")
    check(
        "https://weixin.qq.com/sph/AGqweMwnB3" in html
        and "https://weixin.qq.com/sph/ABcx0EQkK4" in html
        and "叨叨AI是我" in html
        and "Dashboard 实验室" in html,
        "独立站 Dashboard Lab 含两条新视频来源与作者署名",
    )
    check("--brand: #1d9bf0" in (ROOT / "src/styles.css").read_text(encoding="utf-8"), "共享核心主品牌色为 X 风电光蓝 #1d9bf0")
    manifest = json.loads((ROOT / "public/manifest.webmanifest").read_text(encoding="utf-8"))
    check(manifest["theme_color"] == "#0F1419" and manifest["background_color"] == "#F7F9FB", "PWA 主题色/背景色为蓝色主题冷白与墨黑")
    downloads = ROOT / "website/downloads"
    for name in [
        "miaodaoxiu-ios-xcode-v1.1.0.zip",
        "miaodaoxiu-harmonyos-project-v1.1.0.zip",
        "miaodaoxiu-android-debug-v1.1.0.apk",
        "miaodaoxiu-web-standalone-v1.1.0.html",
        "miaodaoxiu-business-diagnosis-zh.md",
        "miaodaoxiu-multi-platform-delivery-zh.md",
    ]:
        check((downloads / name).exists(), f"站点下载文件存在：{name}")
    for name, must in {
        "miaodaoxiu-ios-xcode-v1.1.0.zip": "ios/App/App.xcodeproj/project.pbxproj",
        "miaodaoxiu-harmonyos-project-v1.1.0.zip": "harmony/entry/src/main/module.json5",
        "miaodaoxiu-android-project-v1.1.0.zip": "android/app/src/main/AndroidManifest.xml",
    }.items():
        with zipfile.ZipFile(downloads / name) as z:
            check(z.testzip() is None and must in z.namelist(), f"源码压缩包完整：{name}")
    check((ROOT / "website/icons/icon-512.png").exists() and (ROOT / "website/manifest.webmanifest").exists(), "独立站 PWA 资源存在")
    check('rel="canonical" href="https://www.ride-rescue.cn/"' in html, "独立站 canonical 指向正式域名")
    check('property="og:url" content="https://www.ride-rescue.cn/"' in html, "独立站 og:url 指向正式域名")
    check((ROOT / "website/CNAME").read_text(encoding="utf-8").strip() == "www.ride-rescue.cn", "GitHub Pages CNAME 正确")
    check((ROOT / "website/.nojekyll").exists(), "GitHub Pages .nojekyll 存在")
    check("Sitemap: https://www.ride-rescue.cn/sitemap.xml" in (ROOT / "website/robots.txt").read_text(encoding="utf-8"), "robots.txt 指向正式域名 sitemap")
    check('https://www.ride-rescue.cn/' in (ROOT / "website/sitemap.xml").read_text(encoding="utf-8"), "sitemap 含正式域名")
    check((ROOT / "tests/site.e2e.mjs").exists() and (ROOT / "tests/e2e.mjs").exists(), "E2E 测试文件存在")

    print()
    if FAILED:
        print(f"{len(FAILED)} checks failed")
        return 1
    print("All delivery checks passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
