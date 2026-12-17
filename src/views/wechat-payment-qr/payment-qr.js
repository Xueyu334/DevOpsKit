import jsQR from 'jsqr'

const TEMPLATE_CACHE_LIMIT = 6
const templateImageCache = new Map()

// 按 1254 × 1254 原图记录白框内沿，忽略伸进框内的装饰。
export const templates = [
  { id: '01', name: '举牌白猫', x: 481, y: 707, width: 252, height: 226, radius: 12 },
  { id: '02', name: '蝴蝶结猫', x: 230, y: 625, width: 322, height: 334, radius: 10 },
  { id: '03', name: '萌宠伙伴', x: 235, y: 544, width: 396, height: 371, radius: 48 },
  { id: '04', name: '奶茶小狗', x: 190, y: 640, width: 356, height: 356, radius: 0 },
  { id: '05', name: '绒毛小狗', x: 200, y: 579, width: 321, height: 319, radius: 0 },
  { id: '06', name: '举牌小兔', x: 355, y: 864, width: 261, height: 244, radius: 0 },
  { id: '07', name: '求赏小猫', x: 341, y: 783, width: 293, height: 284, radius: 0 },
  { id: '08', name: '元宝小猫', x: 462, y: 409, width: 361, height: 352, radius: 0 },
  { id: '09', name: '蜡笔小猪', x: 556, y: 728, width: 385, height: 330, radius: 5 },
  { id: '10', name: '投喂花猫', x: 177, y: 418, width: 303, height: 304, radius: 18 },
  { id: '11', name: '兔耳掌机', x: 435, y: 560, width: 383, height: 364, radius: 30 },
  { id: '12', name: '爱心白猫', x: 350, y: 515, width: 546, height: 553, radius: 10 },
  { id: '13', name: '星眼小羊', x: 110, y: 452, width: 300, height: 321, radius: 9 },
  { id: '14', name: '暖阳小羊', x: 109, y: 451, width: 302, height: 322, radius: 4 },
  { id: '15', name: '长耳白狗', x: 781, y: 639, width: 314, height: 305, radius: 0 },
  { id: '16', name: '不要不要', x: 803, y: 492, width: 218, height: 216, radius: 0 },
  { id: '17', name: '蓝屏小羊', x: 109, y: 453, width: 301, height: 320, radius: 9 },
  { id: '18', name: '使不得', x: 781, y: 524, width: 228, height: 222, radius: 0 }
].map(item => ({
  ...item,
  src: `${import.meta.env.BASE_URL}payment-qr-templates/${item.id}.png`,
  thumbnail: `${import.meta.env.BASE_URL}payment-qr-templates/thumbnails/${item.id}.webp`
}))

function decode(context, x, y, width, height) {
  const pixels = context.getImageData(x, y, width, height)
  return jsQR(pixels.data, width, height)
}

export async function readPaymentCode(file) {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d', { willReadFrequently: true })
    // 先缩小大截图，二维码占比较小时再以更高分辨率识别。
    for (const limit of [1000, 2400]) {
      const scale = Math.min(1, limit / Math.max(image.naturalWidth, image.naturalHeight))
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      context.fillStyle = '#fff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      const code = decode(context, 0, 0, canvas.width, canvas.height)
      if (code) return code
      if (scale === 1) break
    }
    return null
  } finally {
    URL.revokeObjectURL(url)
  }
}

async function loadTemplateImage(src, signal) {
  const cached = templateImageCache.get(src)
  if (cached) {
    templateImageCache.delete(src)
    templateImageCache.set(src, cached)
    return cached
  }
  const image = new Image()
  signal.addEventListener('abort', () => image.removeAttribute('src'), { once: true })
  image.src = src
  await image.decode()
  if (signal.aborted) return null
  if (templateImageCache.size >= TEMPLATE_CACHE_LIMIT) {
    templateImageCache.delete(templateImageCache.keys().next().value)
  }
  templateImageCache.set(src, image)
  return image
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('图片导出失败，请重试'))
    reader.readAsDataURL(blob)
  })
}

export async function compose(template, qrCanvas, code, signal) {
  if (!qrCanvas) throw new Error('二维码生成失败，请重试')
  const image = await loadTemplateImage(template.src, signal)
  if (signal.aborted || !image) return
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const context = canvas.getContext('2d', { willReadFrequently: true })
  context.drawImage(image, 0, 0)
  const { x, y, width, height, radius } = template
  context.beginPath()
  if (radius && context.roundRect) context.roundRect(x, y, width, height, radius)
  else context.rect(x, y, width, height)
  context.fillStyle = '#fff'
  context.fill()
  context.clip()

  // 二维码画布已包含四个模块的白边，按短边居中铺满，不再额外缩进。
  const size = Math.min(width, height)
  const qrX = x + Math.round((width - size) / 2)
  const qrY = y + Math.round((height - size) / 2)
  context.imageSmoothingEnabled = false
  context.drawImage(qrCanvas, qrX, qrY, size, size)

  // 从成图回读，避免遮挡或重新编码改变收款内容。
  const result = decode(context, qrX, qrY, size, size)
  if (
    !result ||
    result.binaryData.length !== code.binaryData.length ||
    !result.binaryData.every((byte, i) => byte === code.binaryData[i])
  ) {
    throw new Error('二维码校验未通过，请更换模板或上传清晰的微信收款码原图')
  }
  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(pngBlob => (pngBlob ? resolve(pngBlob) : reject(new Error('图片导出失败，请重试'))), 'image/png')
  })
  if (signal.aborted) return
  const dataUrl = await blobToDataUrl(blob)
  if (signal.aborted) return
  return { blob, dataUrl }
}
