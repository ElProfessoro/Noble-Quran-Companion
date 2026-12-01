// Generates the Qalam app icon set: cream radial background with faint geometric stars in the
// corners (same look as the previous Kalimat icon) and the word قلم in gold (Noto Nastaliq Urdu, OFL).
// Usage: swift scripts/make-icons.swift assets   (macOS, needs the Noto Nastaliq Urdu font)
// Then run `npx expo prebuild` to regenerate the native iOS/Android icons.
import AppKit
import CoreText

let outDir = CommandLine.arguments[1]
let word = "قلم"
let fontName = "Noto Nastaliq Urdu"
let cs = CGColorSpaceCreateDeviceRGB()

func rgb(_ hex: UInt32, _ a: CGFloat = 1) -> CGColor {
    CGColor(red: CGFloat((hex >> 16) & 0xff) / 255, green: CGFloat((hex >> 8) & 0xff) / 255,
            blue: CGFloat(hex & 0xff) / 255, alpha: a)
}

func makeContext(_ size: Int) -> CGContext {
    CGContext(data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: 0, space: cs,
              bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
}

func save(_ ctx: CGContext, _ name: String, opaque: Bool) {
    var image = ctx.makeImage()!
    if opaque {
        // App Store icons must not have an alpha channel
        let flat = CGContext(data: nil, width: image.width, height: image.height, bitsPerComponent: 8, bytesPerRow: 0,
                             space: cs, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
        flat.draw(image, in: CGRect(x: 0, y: 0, width: image.width, height: image.height))
        image = flat.makeImage()!
    }
    let rep = NSBitmapImageRep(cgImage: image)
    try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "\(outDir)/\(name)"))
}

// Cream radial gradient + faint 8-point stars that fade out towards the centre
func drawBackground(_ ctx: CGContext, _ size: Int) {
    let s = CGFloat(size)
    let center = CGPoint(x: s / 2, y: s / 2)
    let bg = CGGradient(colorsSpace: cs, colors: [rgb(0xFDF8EF), rgb(0xF6EAD5), rgb(0xEAD7B6)] as CFArray,
                        locations: [0, 0.55, 1])!
    ctx.drawRadialGradient(bg, startCenter: center, startRadius: 0, endCenter: center, endRadius: s * 0.75,
                           options: [.drawsAfterEndLocation])

    let layer = makeContext(size)
    layer.setStrokeColor(rgb(0xC9A15A, 0.55))
    layer.setLineWidth(max(1, s / 512))
    let cell = s / 6
    let half = cell * 0.36
    for row in -1...7 {
        for col in -1...7 {
            let c = CGPoint(x: CGFloat(col) * cell + (row % 2 == 0 ? 0 : cell / 2), y: CGFloat(row) * cell * 0.87)
            for rotation in [0.0, Double.pi / 4] { // two overlapping squares = 8-point star
                let path = CGMutablePath()
                for k in 0..<4 {
                    let angle = rotation + Double(k) * Double.pi / 2 + Double.pi / 4
                    let p = CGPoint(x: c.x + half * 1.414 * CGFloat(cos(angle)), y: c.y + half * 1.414 * CGFloat(sin(angle)))
                    k == 0 ? path.move(to: p) : path.addLine(to: p)
                }
                path.closeSubpath()
                layer.addPath(path)
                layer.strokePath()
            }
            layer.addEllipse(in: CGRect(x: c.x - half * 0.45, y: c.y - half * 0.45, width: half * 0.9, height: half * 0.9))
            layer.strokePath()
        }
    }
    // Erase the pattern in the middle so it only shows in the corners
    layer.setBlendMode(.destinationOut)
    let fade = CGGradient(colorsSpace: cs, colors: [rgb(0, 1), rgb(0, 1), rgb(0, 0)] as CFArray, locations: [0, 0.62, 1])!
    layer.drawRadialGradient(fade, startCenter: center, startRadius: 0, endCenter: center, endRadius: s * 0.72, options: [])
    ctx.draw(layer.makeImage()!, in: CGRect(x: 0, y: 0, width: s, height: s))
}

// Outline of the word as a single path (keeps the font's Arabic shaping)
func wordPath() -> CGPath {
    let font = CTFontCreateWithName(fontName as CFString, 400, nil)
    let line = CTLineCreateWithAttributedString(NSAttributedString(string: word, attributes: [.font: font]))
    let path = CGMutablePath()
    for run in CTLineGetGlyphRuns(line) as! [CTRun] {
        let attrs = CTRunGetAttributes(run) as NSDictionary
        let runFont = attrs[kCTFontAttributeName as String] as! CTFont
        let count = CTRunGetGlyphCount(run)
        var glyphs = [CGGlyph](repeating: 0, count: count)
        var positions = [CGPoint](repeating: .zero, count: count)
        CTRunGetGlyphs(run, CFRange(location: 0, length: count), &glyphs)
        CTRunGetPositions(run, CFRange(location: 0, length: count), &positions)
        for i in 0..<count {
            var t = CGAffineTransform(translationX: positions[i].x, y: positions[i].y)
            if let g = CTFontCreatePathForGlyph(runFont, glyphs[i], &t) { path.addPath(g) }
        }
    }
    return path
}

enum Style { case gold, white }

// Draws the word so that its bounding-box diagonal equals `diagonal`, centred (optically raised a bit)
func drawWord(_ ctx: CGContext, _ size: Int, diagonal: CGFloat, style: Style) {
    let s = CGFloat(size)
    let raw = wordPath()
    let b = raw.boundingBoxOfPath
    let scale = diagonal / hypot(b.width, b.height)
    var t = CGAffineTransform(translationX: s / 2, y: s / 2 + s * 0.01)
        .scaledBy(x: scale, y: scale)
        .translatedBy(x: -b.midX, y: -b.midY)
    let path = raw.copy(using: &t)!

    switch style {
    case .white:
        ctx.addPath(path)
        ctx.setFillColor(rgb(0xFFFFFF))
        ctx.fillPath()
    case .gold:
        ctx.saveGState()
        ctx.setShadow(offset: CGSize(width: 0, height: -s * 0.008), blur: s * 0.02, color: rgb(0x6B4513, 0.35))
        ctx.addPath(path)
        ctx.setFillColor(rgb(0xB8862F))
        ctx.fillPath()
        ctx.restoreGState()

        ctx.saveGState()
        ctx.addPath(path)
        ctx.clip()
        let gold = CGGradient(colorsSpace: cs,
                              colors: [rgb(0xE6C27A), rgb(0xC8963E), rgb(0xA06C22), rgb(0xC99A48), rgb(0x8A5A1A)] as CFArray,
                              locations: [0, 0.3, 0.55, 0.75, 1])!
        let box = path.boundingBoxOfPath
        ctx.drawLinearGradient(gold, start: CGPoint(x: box.minX, y: box.maxY), end: CGPoint(x: box.maxX, y: box.minY), options: [])
        ctx.restoreGState()
    }
}

func fullIcon(_ size: Int, _ name: String) {
    let ctx = makeContext(size)
    drawBackground(ctx, size)
    drawWord(ctx, size, diagonal: CGFloat(size) * 0.80, style: .gold)
    save(ctx, name, opaque: true)
}

// iOS / generic icon, Play Store listing icons, web favicon
fullIcon(1024, "icon.png")
fullIcon(512, "android-icon-512.png")
fullIcon(500, "android-icon-500.png")
fullIcon(48, "favicon.png")

// Android adaptive icon: background layer + transparent foreground kept inside the 66% safe circle
let background = makeContext(1024)
drawBackground(background, 1024)
save(background, "adaptive-icon-background.png", opaque: true)

let foreground = makeContext(1024)
drawWord(foreground, 1024, diagonal: 1024 * 0.60, style: .gold)
save(foreground, "adaptive-icon.png", opaque: false)

// Android 13+ themed (monochrome) icon
let mono = makeContext(1024)
drawWord(mono, 1024, diagonal: 1024 * 0.60, style: .white)
save(mono, "adaptive-icon-monochrome.png", opaque: false)

print("done")
