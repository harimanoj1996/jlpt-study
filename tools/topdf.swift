import AppKit
import WebKit
// usage: topdf  (reads lines "url\toutpath" from stdin)
let jobs = (String(data: FileHandle.standardInput.readDataToEndOfFile(), encoding: .utf8) ?? "")
  .split(separator: "\n").map { $0.split(separator: "\t").map(String.init) }.filter { $0.count == 2 }
let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
class Runner: NSObject, WKNavigationDelegate {
  let web: WKWebView; let win: NSWindow; var i = 0
  override init() {
    let cfg = WKWebViewConfiguration()
    cfg.websiteDataStore = .nonPersistent()
    cfg.userContentController.addUserScript(WKUserScript(source: "localStorage.setItem('jlpt-profile', 'hari'); document.documentElement.classList.add('phone-pdf')", injectionTime: .atDocumentStart, forMainFrameOnly: true))
    web = WKWebView(frame: NSRect(x: 0, y: 0, width: 400, height: 800), configuration: cfg)
    win = NSWindow(contentRect: web.frame, styleMask: [.borderless], backing: .buffered, defer: false)
    super.init(); win.contentView = web; web.navigationDelegate = self
  }
  func next() {
    if i >= jobs.count { NSApp.terminate(nil); return }
    web.load(URLRequest(url: URL(string: jobs[i][0])!))
  }
  func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
    DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) { self.printIt() }
  }
  func printIt() {
    let out = URL(fileURLWithPath: jobs[i][1])
    let pi = NSPrintInfo(dictionary: [.jobSavingURL: out])
    pi.jobDisposition = .save
    pi.paperSize = NSSize(width: 390, height: 780)
    pi.topMargin = 14; pi.bottomMargin = 14; pi.leftMargin = 10; pi.rightMargin = 10
    pi.horizontalPagination = .fit; pi.verticalPagination = .automatic
    pi.isHorizontallyCentered = false; pi.isVerticallyCentered = false
    let op = web.printOperation(with: pi)
    op.showsPrintPanel = false; op.showsProgressPanel = false
    op.view?.frame = web.bounds
    op.runModal(for: win, delegate: self, didRun: #selector(done(_:success:context:)), contextInfo: nil)
  }
  @objc func done(_ op: NSPrintOperation, success: Bool, context: UnsafeMutableRawPointer?) {
    print((success ? "ok  " : "FAIL ") + jobs[i][1]); fflush(stdout)
    i += 1; next()
  }
}
let r = Runner()
r.next()
app.run()
