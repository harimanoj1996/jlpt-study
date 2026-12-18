import PDFKit
// usage: mergepdf out.pdf in1.pdf in2.pdf ...  (each input becomes a bookmark named after its file)
let a = CommandLine.arguments
let out = PDFDocument()
let root = PDFOutline()
for path in a.dropFirst(2) {
  guard let d = PDFDocument(url: URL(fileURLWithPath: path)) else { print("skip \(path)"); continue }
  let start = out.pageCount
  for i in 0..<d.pageCount { if let p = d.page(at: i) { out.insert(p, at: out.pageCount) } }
  let o = PDFOutline(); o.label = (path as NSString).lastPathComponent.replacingOccurrences(of: ".pdf", with: "")
  if let p = out.page(at: start) { o.destination = PDFDestination(page: p, at: NSPoint(x: 0, y: p.bounds(for: .mediaBox).height)) }
  root.insertChild(o, at: root.numberOfChildren)
}
out.outlineRoot = root
out.write(to: URL(fileURLWithPath: a[1]))
print("pages \(out.pageCount)")
