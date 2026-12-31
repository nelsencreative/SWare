import QRCode from "qrcode"

const QUIET_ZONE_MODULES = 4

export const generateQrisSvg = (
  payload: string,
  marginModules: number = QUIET_ZONE_MODULES
): string => {
  const qr = QRCode.create(payload, { errorCorrectionLevel: "M" })
  const size = qr.modules.size
  const totalSize = size + marginModules * 2

  let path = ""

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (qr.modules.get(row, col)) {
        const x = col + marginModules
        const y = row + marginModules
        path += `M${x} ${y}h1v1h-1z`
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalSize} ${totalSize}" shape-rendering="crispEdges" role="img" aria-label="QRIS payment QR code" style="display:block;width:100%;height:auto"><path fill="currentColor" d="${path}"/></svg>`
}
