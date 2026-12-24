// Reads lines of "input<TAB>output<TAB>longest side" from stdin and writes each photo as an
// sRGB JPEG, turned upright, with no metadata (no camera details, no location).
// Prints "width height" for each photo written.
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

let srgb = CGColorSpace(name: CGColorSpace.sRGB)!

func write(_ input: String, _ output: String, _ side: Int) -> (Int, Int)? {
    guard let source = CGImageSourceCreateWithURL(URL(fileURLWithPath: input) as CFURL, nil) else { return nil }
    let options: [CFString: Any] = [
        kCGImageSourceCreateThumbnailFromImageAlways: true,
        kCGImageSourceCreateThumbnailWithTransform: true,
        kCGImageSourceThumbnailMaxPixelSize: side,
    ]
    guard let image = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary) else { return nil }
    let w = image.width, h = image.height
    guard let ctx = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0, space: srgb,
                              bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { return nil }
    ctx.interpolationQuality = .high
    ctx.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h))
    guard let flat = ctx.makeImage(),
          let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: output) as CFURL,
                                                     UTType.jpeg.identifier as CFString, 1, nil)
    else { return nil }
    let props: [CFString: Any] = [
        kCGImageDestinationLossyCompressionQuality: 0.8,
        kCGImagePropertyJFIFDictionary: [kCGImagePropertyJFIFIsProgressive: true],
    ]
    CGImageDestinationAddImage(dest, flat, props as CFDictionary)
    return CGImageDestinationFinalize(dest) ? (w, h) : nil
}

while let line = readLine() {
    let f = line.split(separator: "\t").map(String.init)
    guard f.count == 3, let side = Int(f[2]), let size = write(f[0], f[1], side) else {
        FileHandle.standardError.write("failed: \(line)\n".data(using: .utf8)!)
        exit(1)
    }
    print(size.0, size.1)
}
