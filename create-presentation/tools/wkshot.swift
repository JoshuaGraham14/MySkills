// wkshot <url> <out.png> [wait seconds] [js file to run after load]: render a page in a plain
// WKWebView (Safari's engine, no extensions, no content blockers), print every image's src,
// `complete` and natural size, and save a PNG of the window (1600 x 900 points).
// Build: swiftc -O -o /tmp/wkshot tools/wkshot.swift
import AppKit
import WebKit

let args = CommandLine.arguments
let url = URL(string: args[1])!
let out = args[2]
let wait = args.count > 3 ? Double(args[3])! : 5
let js = args.count > 4 ? (try! String(contentsOfFile: args[4], encoding: .utf8)) : ""

class D: NSObject, WKNavigationDelegate {
  var view: WKWebView!
  func webView(_ w: WKWebView, didFinish _: WKNavigation!) {
    DispatchQueue.main.asyncAfter(deadline: .now() + wait) {
      let go = {
        w.evaluateJavaScript("[...document.images].map(i=>i.getAttribute('src')+' '+i.complete+' '+i.naturalWidth+'x'+i.naturalHeight).join('\\n') + '\\nHITS:\\n' + (window.__hits||[]).join('\\n')") { r, e in
          print(r ?? e ?? "")
          let c = WKSnapshotConfiguration()
          w.takeSnapshot(with: c) { img, err in
            guard let img = img, let t = img.tiffRepresentation, let b = NSBitmapImageRep(data: t),
              let png = b.representation(using: .png, properties: [:])
            else { print("snapshot failed", err as Any); exit(1) }
            try! png.write(to: URL(fileURLWithPath: out))
            exit(0)
          }
        }
      }
      if js.isEmpty { go() } else { w.evaluateJavaScript(js) { _, _ in DispatchQueue.main.asyncAfter(deadline: .now() + wait) { go() } } }
    }
  }
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let win = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1600, height: 900), styleMask: [.titled], backing: .buffered, defer: false)
let wv = WKWebView(frame: win.contentView!.bounds, configuration: WKWebViewConfiguration())
let d = D()
wv.navigationDelegate = d
win.contentView!.addSubview(wv)
win.orderFrontRegardless()
wv.load(URLRequest(url: url))
DispatchQueue.main.asyncAfter(deadline: .now() + 60) { print("timeout"); exit(2) }
app.run()
