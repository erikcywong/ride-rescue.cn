import { webview } from '@kit.ArkWeb';

@Entry
@Component
struct Index {
  private controller: webview.WebviewController = new webview.WebviewController();

  aboutToAppear(): void {
    // 正式包不建议开启 Web 调试；本地预览排查时可临时改为 true。
    webview.WebviewController.setWebDebuggingAccess(false);
  }

  build() {
    Column() {
      Web({ src: $rawfile('index.html'), controller: this.controller })
        .width('100%')
        .height('100%')
        .javaScriptAccess(true)
        .domStorageAccess(true)
        .fileAccess(true)
        .imageAccess(true)
        .onlineImageAccess(false)
        .zoomAccess(false)
        .overviewModeAccess(false)
        .horizontalScrollBarAccess(false)
        .verticalScrollBarAccess(false)
        .backgroundColor('#F6F4ED')
    }
    .width('100%')
    .height('100%')
    .backgroundColor('#F6F4ED')
  }
}
