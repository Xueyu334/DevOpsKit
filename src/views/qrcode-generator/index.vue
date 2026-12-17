<template>
  <div class="qrcode-view-container">
    <el-row :gutter="24" class="qrcode-main-row">
      <el-col :md="14" :xs="24">
        <el-card class="box-card-custom" shadow="never">
          <template #header>
            <div class="card-header">
              <span class="title">
                <el-icon>
                  <IconEpPicture />
                </el-icon>
                生成配置
              </span>
              <el-button link type="info" @click="resetConfig">
                <el-icon>
                  <IconEpRefresh />
                </el-icon>
                重置
              </el-button>
            </div>
          </template>

          <el-form :model="config" label-position="top">
            <el-form-item label="内容文本 / URL">
              <el-input
                v-model="config.value"
                :clearable="true"
                :maxlength="MAX_INPUT_LENGTH"
                :rows="4"
                placeholder="请输入要生成二维码的内容..."
                resize="none"
                type="textarea"
              />
              <div :class="{ 'is-over': isContentTooLong }" class="content-limit-tip">
                {{ valueByteLength }} / {{ currentMaxBytes }} 字节（{{ config.level }} 级上限）
              </div>
              <el-alert
                v-if="isContentTooLong"
                :closable="false"
                :title="`当前内容共 ${valueByteLength} 字节，已超过 ${config.level} 级纠错容量上限 (${currentMaxBytes} 字节)，请精简内容或调低纠错等级。`"
                class="mt-2"
                show-icon
                type="error"
              />
              <el-alert
                v-else-if="isContentDense"
                :closable="false"
                class="mt-2"
                show-icon
                title="内容较长，生成的二维码点阵较密，建议适当增大尺寸以保证扫码识别率。"
                type="warning"
              />
            </el-form-item>

            <el-row :gutter="20">
              <el-col :sm="12" :xs="24">
                <el-form-item label="尺寸 (px)">
                  <el-slider v-model="config.size" :max="800" :min="100" :step="10" show-input />
                </el-form-item>
              </el-col>
              <el-col :sm="12" :xs="24">
                <el-form-item label="外边距 (Margin)">
                  <el-input-number v-model="config.margin" :max="10" :min="0" />
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="20">
              <el-col :sm="12" :xs="24">
                <el-form-item label="纠错等级">
                  <el-select v-model="config.level" style="width: 100%">
                    <el-option v-for="item in levelOptions" :key="item.value" :label="item.label" :value="item.value" />
                  </el-select>
                </el-form-item>
              </el-col>
              <el-col :sm="12" :xs="24">
                <el-form-item label="渲染方式">
                  <el-select v-model="config.renderAs" style="width: 100%">
                    <el-option
                      v-for="item in renderOptions"
                      :key="item.value"
                      :label="item.label"
                      :value="item.value"
                    />
                  </el-select>
                </el-form-item>
              </el-col>
            </el-row>

            <el-divider content-position="left">外观样式</el-divider>

            <el-form-item label="配色预设">
              <div class="preset-list">
                <button
                  v-for="preset in colorPresets"
                  :key="preset.key"
                  :class="{ 'is-active': isPresetActive(preset) }"
                  class="preset-chip"
                  type="button"
                  @click="applyColorPreset(preset)"
                >
                  <span :style="{ background: preset.preview }" class="preset-swatch"></span>
                  <span>{{ preset.label }}</span>
                </button>
              </div>
            </el-form-item>

            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="背景颜色">
                  <div class="color-picker-wrapper">
                    <el-color-picker v-model="config.background" show-alpha />
                    <span class="color-value">{{ config.background }}</span>
                  </div>
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="前景颜色">
                  <div class="color-picker-wrapper">
                    <el-color-picker v-model="config.foreground" :disabled="config.gradient" />
                    <span class="color-value">{{ config.foreground }}</span>
                  </div>
                </el-form-item>
              </el-col>
            </el-row>

            <el-form-item label="启用渐变色">
              <div class="flex-center-between w-full">
                <el-switch v-model="config.gradient" />
                <div v-if="config.gradient" class="gradient-controls">
                  <el-radio-group v-model="config.gradientType" size="small">
                    <el-radio-button value="linear">线性</el-radio-button>
                    <el-radio-button value="radial">径向</el-radio-button>
                  </el-radio-group>
                  <div class="gradient-pickers">
                    <el-color-picker v-model="config.gradientStartColor" />
                    <el-color-picker v-model="config.gradientEndColor" />
                  </div>
                </div>
              </div>
            </el-form-item>

            <el-divider content-position="left">Logo 设置 (可选)</el-divider>

            <el-form-item label="中心 Logo">
              <div class="logo-upload-row">
                <div v-if="config.imageSettings.src" class="logo-preview-box">
                  <img :src="config.imageSettings.src" alt="Logo 预览" class="logo-preview-img" />
                </div>
                <span v-else class="logo-empty-tip">未上传 Logo</span>

                <div class="logo-upload-actions">
                  <el-upload
                    :auto-upload="false"
                    :on-change="handleLogoUpload"
                    :show-file-list="false"
                    accept="image/*"
                    action="#"
                  >
                    <el-button plain size="small" type="primary">
                      {{ config.imageSettings.src ? '更换 Logo' : '上传 Logo' }}
                    </el-button>
                  </el-upload>
                  <el-button v-if="config.imageSettings.src" link size="small" type="danger" @click="removeLogo">
                    移除
                  </el-button>
                </div>
              </div>
            </el-form-item>

            <div v-if="config.imageSettings.src" class="logo-config-box">
              <el-row :gutter="20">
                <el-col :sm="8" :xs="12">
                  <el-form-item label="Logo 宽度">
                    <el-input-number
                      v-model="config.imageSettings.width"
                      :max="Math.floor(config.size * 0.35)"
                      :min="10"
                    />
                  </el-form-item>
                </el-col>
                <el-col :sm="8" :xs="12">
                  <el-form-item label="Logo 高度">
                    <el-input-number
                      v-model="config.imageSettings.height"
                      :max="Math.floor(config.size * 0.35)"
                      :min="10"
                    />
                  </el-form-item>
                </el-col>
                <el-col :sm="8" :xs="24">
                  <el-form-item label="背景挖掘">
                    <el-switch v-model="config.imageSettings.excavate" />
                  </el-form-item>
                </el-col>
              </el-row>
              <el-alert
                v-if="config.imageSettings.width > config.size * 0.25"
                class="mt-2"
                show-icon
                title="Logo 尺寸较大，可能会影响部分扫描器的识别率，建议保持在 25% 以内。"
                type="warning"
              />
            </div>

            <el-divider content-position="left">文本备注 (可选)</el-divider>

            <el-form-item label="备注文本内容">
              <el-input v-model="config.text.content" clearable placeholder="在二维码上方或下方添加辅助文字..." />
            </el-form-item>

            <div v-if="config.text.content" class="text-config-box">
              <el-row :gutter="20">
                <el-col :sm="12" :xs="24">
                  <el-form-item label="文本位置">
                    <el-radio-group v-model="config.text.position">
                      <el-radio-button value="top">上方</el-radio-button>
                      <el-radio-button value="bottom">下方</el-radio-button>
                    </el-radio-group>
                  </el-form-item>
                </el-col>
                <el-col :sm="12" :xs="24">
                  <el-form-item label="文本颜色">
                    <div class="color-picker-wrapper">
                      <el-color-picker v-model="config.text.color" />
                      <span class="color-value">{{ config.text.color }}</span>
                    </div>
                  </el-form-item>
                </el-col>
              </el-row>
              <el-row :gutter="20">
                <el-col :sm="12" :xs="24">
                  <el-form-item label="字体大小 (px)">
                    <el-input-number v-model="config.text.fontSize" :max="40" :min="10" />
                  </el-form-item>
                </el-col>
              </el-row>
            </div>
          </el-form>
        </el-card>
      </el-col>

      <el-col :md="10" :xs="24">
        <div class="preview-sticky">
          <el-card class="box-card-custom" shadow="hover">
            <template #header>
              <div class="card-header">
                <span class="title">实时预览</span>
                <div class="actions preview-actions">
                  <el-button :disabled="!canRenderQr" :loading="copyingImage" plain @click="copyQRImage">
                    <el-icon>
                      <IconEpCopyDocument />
                    </el-icon>
                    复制图片
                  </el-button>
                  <el-button :disabled="!canRenderQr" type="primary" @click="downloadQR">
                    <el-icon>
                      <IconEpDownload />
                    </el-icon>
                    下载图片
                  </el-button>
                </div>
              </div>
            </template>

            <div ref="qrcodeContainerRef" class="qrcode-container">
              <div v-if="canRenderQr" :style="{ backgroundColor: config.background }" class="qrcode-wrapper">
                <div
                  class="qrcode-inner-container"
                  :style="{ flexDirection: config.text.position === 'top' ? 'column-reverse' : 'column' }"
                >
                  <qrcode-vue
                    :background="config.background"
                    :foreground="config.foreground"
                    :gradient="config.gradient"
                    :gradient-end-color="config.gradientEndColor"
                    :gradient-start-color="config.gradientStartColor"
                    :gradient-type="config.gradientType"
                    :image-settings="computedImageSettings"
                    :level="config.level"
                    :margin="config.margin"
                    :render-as="config.renderAs"
                    :size="config.size"
                    :value="config.value"
                  />
                  <div
                    v-if="config.text.content"
                    class="qrcode-text-preview"
                    :style="{
                      color: config.text.color,
                      fontSize: config.text.fontSize + 'px',
                      [config.text.position === 'top' ? 'marginBottom' : 'marginTop']: '10px'
                    }"
                  >
                    {{ config.text.content }}
                  </div>
                </div>
              </div>
              <el-empty v-else-if="isContentTooLong" description="内容超出当前纠错等级容量上限，无法生成二维码" />
              <el-empty v-else description="请输入内容以生成二维码" />

              <div v-if="canRenderQr" class="qrcode-info">
                <p>内容容量: {{ valueByteLength }} / {{ currentMaxBytes }} 字节 ({{ config.value.length }} 字符)</p>
                <p>当前渲染: {{ config.renderAs.toUpperCase() }}</p>
              </div>
            </div>
          </el-card>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import QrcodeVue from 'qrcode.vue'

const qrcodeContainerRef = ref(null)
const copyingImage = ref(false)

// QR Version 40 UTF-8 字节容量上限（按纠错等级）
const LEVEL_MAX_BYTES = {
  L: 2953,
  M: 2331,
  Q: 1663,
  H: 1273
}
const MAX_INPUT_LENGTH = LEVEL_MAX_BYTES.L
const textEncoder = new TextEncoder()

// 二维码配置
const config = reactive({
  value: '',
  size: 256,
  level: 'M',
  renderAs: 'canvas',
  background: '#ffffff',
  foreground: '#000000',
  margin: 1,
  gradient: false,
  gradientType: 'linear',
  gradientStartColor: '#000000',
  gradientEndColor: '#38bdf8',
  imageSettings: {
    src: '',
    width: 50,
    height: 50,
    excavate: true,
    borderRadius: 8
  },
  // 附加文本配置
  text: {
    content: '',
    position: 'bottom',
    fontSize: 14,
    color: '#000000'
  }
})

// 自动调整 Logo 尺寸上限和纠错等级
watch(
  () => config.size,
  newSize => {
    const maxSafe = Math.floor(newSize * 0.3)
    if (config.imageSettings.width > maxSafe) config.imageSettings.width = maxSafe
    if (config.imageSettings.height > maxSafe) config.imageSettings.height = maxSafe
  }
)

watch(
  () => config.imageSettings.src,
  newVal => {
    if (newVal && config.level !== 'H') {
      config.level = 'H'
      ElMessage({
        message: '检测到已开启 Logo，已自动将纠错等级提升至 H (30%) 以保证识别率',
        type: 'success',
        duration: 3000
      })
    }
  }
)

const levelOptions = [
  { label: 'L (Low - 7%)', value: 'L' },
  { label: 'M (Medium - 15%)', value: 'M' },
  { label: 'Q (Quartile - 25%)', value: 'Q' },
  { label: 'H (High - 30%)', value: 'H' }
]

const renderOptions = [
  { label: 'Canvas (推荐)', value: 'canvas' },
  { label: 'SVG', value: 'svg' }
]

const colorPresets = [
  {
    key: 'classic',
    label: '经典黑白',
    background: '#ffffff',
    foreground: '#000000',
    gradient: false,
    preview: '#000000'
  },
  {
    key: 'wechat',
    label: '微信绿',
    background: '#ffffff',
    foreground: '#07c160',
    gradient: false,
    preview: '#07c160'
  },
  {
    key: 'tech-blue',
    label: '科技蓝',
    background: '#ffffff',
    foreground: '#2563eb',
    gradient: false,
    preview: '#2563eb'
  },
  {
    key: 'aurora',
    label: '极光渐变',
    background: '#ffffff',
    gradient: true,
    gradientType: 'linear',
    gradientStartColor: '#2563eb',
    gradientEndColor: '#06b6d4',
    preview: 'linear-gradient(135deg, #2563eb, #06b6d4)'
  },
  {
    key: 'sunset',
    label: '落日渐变',
    background: '#ffffff',
    gradient: true,
    gradientType: 'linear',
    gradientStartColor: '#f97316',
    gradientEndColor: '#ec4899',
    preview: 'linear-gradient(135deg, #f97316, #ec4899)'
  }
]

const applyColorPreset = preset => {
  config.background = preset.background
  config.gradient = preset.gradient
  if (preset.gradient) {
    config.gradientType = preset.gradientType
    config.gradientStartColor = preset.gradientStartColor
    config.gradientEndColor = preset.gradientEndColor
  } else {
    config.foreground = preset.foreground
  }
}

const isPresetActive = preset => {
  if (config.background.toLowerCase() !== preset.background || config.gradient !== preset.gradient) {
    return false
  }
  if (preset.gradient) {
    return (
      config.gradientStartColor.toLowerCase() === preset.gradientStartColor &&
      config.gradientEndColor.toLowerCase() === preset.gradientEndColor
    )
  }
  return config.foreground.toLowerCase() === preset.foreground
}

// 解决子属性变化不触发更新的问题
const computedImageSettings = computed(() => {
  if (!config.imageSettings.src) return undefined
  return {
    src: config.imageSettings.src,
    width: Number(config.imageSettings.width),
    height: Number(config.imageSettings.height),
    excavate: config.imageSettings.excavate,
    borderRadius: config.imageSettings.borderRadius
  }
})

const valueByteLength = computed(() => (config.value ? textEncoder.encode(config.value).length : 0))
const currentMaxBytes = computed(() => LEVEL_MAX_BYTES[config.level] || LEVEL_MAX_BYTES.M)
const isContentTooLong = computed(() => valueByteLength.value > currentMaxBytes.value)
const isContentDense = computed(() => !isContentTooLong.value && valueByteLength.value > 500)
const canRenderQr = computed(() => Boolean(config.value) && !isContentTooLong.value)

const getQrcodeElement = () => {
  return qrcodeContainerRef.value?.querySelector('canvas, svg')
}

const wrapTextLines = (ctx, text, maxWidth) => {
  const paragraphs = text.split('\n')
  const lines = []
  for (const paragraph of paragraphs) {
    if (!paragraph) {
      lines.push('')
      continue
    }
    let currentLine = ''
    for (const char of paragraph) {
      const testLine = currentLine + char
      if (currentLine && ctx.measureText(testLine).width > maxWidth) {
        lines.push(currentLine)
        currentLine = char
      } else {
        currentLine = testLine
      }
    }
    if (currentLine) {
      lines.push(currentLine)
    }
  }
  return lines.length ? lines : ['']
}

const exportFontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'

const renderExportCanvas = originalCanvas => {
  const hasText = Boolean(config.text.content)
  if (!hasText) return originalCanvas

  const sourceWidth = originalCanvas.width
  const sourceHeight = originalCanvas.height
  const scale = sourceWidth / config.size
  const fontSize = config.text.fontSize * scale
  const lineHeight = fontSize * 1.35
  const margin = 10 * scale
  const padding = 20 * scale

  const measureCtx = document.createElement('canvas').getContext('2d')
  measureCtx.font = `500 ${fontSize}px ${exportFontFamily}`
  const lines = wrapTextLines(measureCtx, config.text.content, sourceWidth)
  const textBlockHeight = lines.length * lineHeight

  const canvas = document.createElement('canvas')
  canvas.width = sourceWidth + padding * 2
  canvas.height = sourceHeight + textBlockHeight + margin + padding * 2
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = config.background
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const qrX = padding
  const qrY = config.text.position === 'top' ? padding + textBlockHeight + margin : padding
  ctx.drawImage(originalCanvas, qrX, qrY)

  ctx.fillStyle = config.text.color
  ctx.font = `500 ${fontSize}px ${exportFontFamily}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const textX = canvas.width / 2
  const firstLineY =
    config.text.position === 'top' ? padding + lineHeight / 2 : qrY + sourceHeight + margin + lineHeight / 2

  lines.forEach((line, index) => {
    ctx.fillText(line, textX, firstLineY + index * lineHeight)
  })

  return canvas
}

const buildExportSvgString = originalSvg => {
  const hasText = Boolean(config.text.content)
  if (!hasText) {
    return new XMLSerializer().serializeToString(originalSvg)
  }

  const svgNs = 'http://www.w3.org/2000/svg'
  const fontSize = config.text.fontSize
  const lineHeight = fontSize * 1.35
  const margin = 10
  const padding = 20

  const measureCtx = document.createElement('canvas').getContext('2d')
  measureCtx.font = `500 ${fontSize}px ${exportFontFamily}`
  const lines = wrapTextLines(measureCtx, config.text.content, config.size)
  const textBlockHeight = lines.length * lineHeight

  const totalWidth = config.size + padding * 2
  const totalHeight = config.size + textBlockHeight + margin + padding * 2

  const newSvg = document.createElementNS(svgNs, 'svg')
  newSvg.setAttribute('width', totalWidth.toString())
  newSvg.setAttribute('height', totalHeight.toString())
  newSvg.setAttribute('viewBox', `0 0 ${totalWidth} ${totalHeight}`)
  newSvg.setAttribute('xmlns', svgNs)

  const bg = document.createElementNS(svgNs, 'rect')
  bg.setAttribute('width', '100%')
  bg.setAttribute('height', '100%')
  bg.setAttribute('fill', config.background)
  newSvg.appendChild(bg)

  const qrGroup = document.createElementNS(svgNs, 'g')
  const qrY = config.text.position === 'top' ? padding + textBlockHeight + margin : padding
  qrGroup.setAttribute('transform', `translate(${padding}, ${qrY})`)

  const clonedContent = originalSvg.cloneNode(true)
  clonedContent.removeAttribute('width')
  clonedContent.removeAttribute('height')
  clonedContent.removeAttribute('x')
  clonedContent.removeAttribute('y')

  qrGroup.appendChild(clonedContent)
  newSvg.appendChild(qrGroup)

  const textEl = document.createElementNS(svgNs, 'text')
  const firstLineY =
    config.text.position === 'top' ? padding + lineHeight / 2 : qrY + config.size + margin + lineHeight / 2

  textEl.setAttribute('x', (totalWidth / 2).toString())
  textEl.setAttribute('fill', config.text.color)
  textEl.setAttribute('font-size', fontSize.toString())
  textEl.setAttribute('font-family', exportFontFamily)
  textEl.setAttribute('text-anchor', 'middle')
  textEl.setAttribute('dominant-baseline', 'middle')

  lines.forEach((line, index) => {
    const tspan = document.createElementNS(svgNs, 'tspan')
    tspan.setAttribute('x', (totalWidth / 2).toString())
    tspan.setAttribute('y', (firstLineY + index * lineHeight).toString())
    tspan.textContent = line
    textEl.appendChild(tspan)
  })
  newSvg.appendChild(textEl)

  return new XMLSerializer().serializeToString(newSvg)
}

const canvasToPngBlob = canvas => {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve(blob)
      else reject(new Error('图片生成失败'))
    }, 'image/png')
  })
}

const buildPngBlob = async () => {
  const qrcodeElement = getQrcodeElement()
  if (!canRenderQr.value || !qrcodeElement) {
    throw new Error('内容为空或超出容量上限，无法生成二维码')
  }

  if (config.renderAs === 'canvas') {
    const exportCanvas = renderExportCanvas(qrcodeElement)
    return canvasToPngBlob(exportCanvas)
  }

  const svgData = buildExportSvgString(qrcodeElement)
  const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(svgBlob)
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () => reject(new Error('SVG 转换图片失败'))
      image.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth || config.size
    canvas.height = img.naturalHeight || config.size
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0)
    return canvasToPngBlob(canvas)
  } finally {
    URL.revokeObjectURL(url)
  }
}

// 复制图片到剪贴板
const copyQRImage = async () => {
  const qrcodeElement = getQrcodeElement()
  if (!canRenderQr.value || !qrcodeElement) {
    ElMessage.warning('内容为空或超出容量上限，无法复制二维码')
    return
  }

  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
    ElMessage.warning('当前浏览器环境不支持复制图片，请使用“下载图片”')
    return
  }

  copyingImage.value = true
  try {
    const blob = await buildPngBlob()
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
    ElMessage.success('二维码图片已复制到剪贴板')
  } catch (error) {
    console.error('复制图片失败:', error)
    ElMessage.warning('复制图片失败，请尝试使用“下载图片”')
  } finally {
    copyingImage.value = false
  }
}

// 下载二维码
const downloadQR = () => {
  const qrcodeElement = getQrcodeElement()
  if (!canRenderQr.value || !qrcodeElement) {
    ElMessage.warning('内容为空或超出容量上限，无法生成和下载二维码')
    return
  }

  const hasText = Boolean(config.text.content)
  const timestamp = Date.now()

  if (config.renderAs === 'svg') {
    const svgData = buildExportSvgString(qrcodeElement)
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(svgBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${hasText ? 'qrcode-with-text' : 'qrcode'}-${timestamp}.svg`
    link.click()
    URL.revokeObjectURL(url)
    return
  }

  const exportCanvas = renderExportCanvas(qrcodeElement)
  const url = exportCanvas.toDataURL('image/png')
  const link = document.createElement('a')
  link.href = url
  link.download = `${hasText ? 'qrcode-with-text' : 'qrcode'}-${timestamp}.png`
  link.click()
}

const removeLogo = () => {
  config.imageSettings.src = ''
  ElMessage.info('已移除 Logo')
}

// 重置配置
const resetConfig = () => {
  config.value = ''
  config.size = 256
  config.level = 'M'
  config.renderAs = 'canvas'
  config.background = '#ffffff'
  config.foreground = '#000000'
  config.margin = 1
  config.gradient = false
  config.gradientType = 'linear'
  config.gradientStartColor = '#000000'
  config.gradientEndColor = '#38bdf8'
  config.imageSettings.src = ''
  config.imageSettings.width = 50
  config.imageSettings.height = 50
  config.imageSettings.excavate = true
  config.imageSettings.borderRadius = 8
  config.text.content = ''
  config.text.position = 'bottom'
  config.text.fontSize = 14
  config.text.color = '#000000'
  ElMessage.info('配置已重置')
}

// 处理 Logo 上传
const handleLogoUpload = async file => {
  const isImage = file.raw.type.startsWith('image/')

  if (!isImage) {
    ElMessage.error('只能上传图片文件！')
    return false
  }

  try {
    // 预处理图片：1:1 裁剪 + 尺寸标准化并转为 Data URI，确保 SVG 导出不裂图
    const processImage = rawFile => {
      return new Promise((resolve, reject) => {
        const tempUrl = URL.createObjectURL(rawFile)
        const img = new Image()
        img.crossOrigin = 'anonymous'

        img.onload = () => {
          try {
            // 智能分辨率策略：在 [128, 512] 范围内自适应
            const minRes = 128
            const maxRes = 512
            const { width, height } = img
            const originalMinSide = Math.min(width, height)
            const targetSize = Math.max(minRes, Math.min(maxRes, originalMinSide))

            const canvas = document.createElement('canvas')
            canvas.width = targetSize
            canvas.height = targetSize
            const ctx = canvas.getContext('2d', { alpha: true })

            // 计算居中裁剪比例
            const sx = (width - originalMinSide) / 2
            const sy = (height - originalMinSide) / 2

            // 绘制到 Canvas
            ctx.imageSmoothingEnabled = true
            ctx.imageSmoothingQuality = 'high'
            ctx.clearRect(0, 0, targetSize, targetSize)
            ctx.drawImage(img, sx, sy, originalMinSide, originalMinSide, 0, 0, targetSize, targetSize)

            resolve(canvas.toDataURL('image/png'))
          } catch {
            reject(new Error('图片处理失败'))
          } finally {
            URL.revokeObjectURL(tempUrl)
          }
        }

        img.onerror = () => {
          URL.revokeObjectURL(tempUrl)
          reject(new Error('图片加载失败，请检查文件是否损坏'))
        }

        img.src = tempUrl
      })
    }

    const processedUrl = await processImage(file.raw)
    config.imageSettings.src = processedUrl

    // 设置初始建议尺寸 (20%)
    const recommendedSize = Math.floor(config.size * 0.2)
    config.imageSettings.width = recommendedSize
    config.imageSettings.height = recommendedSize

    ElMessage.success('Logo 已自动处理为 1:1 高清比例')
  } catch (error) {
    console.error('Logo 处理错误:', error)
    ElMessage.error(error.message || '图片处理失败')
  }

  return false // 阻止自动上传
}
</script>

<style scoped>
.qrcode-view-container {
  padding: 0 20px;
  max-width: 1280px;
  margin: 20px auto;
  box-sizing: border-box;
}

.box-card-custom {
  border-radius: 12px;
  border: 1px solid var(--el-border-color-lighter);
  transition: all 0.3s ease;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.card-header .title {
  font-weight: 600;
  font-size: 1.1rem;
  display: flex;
  align-items: center;
  gap: 8px;
}

.preview-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.color-picker-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
}

.color-value {
  font-family: monospace;
  font-size: 0.9rem;
  color: var(--el-text-color-secondary);
}

.content-limit-tip {
  width: 100%;
  margin-top: 4px;
  text-align: right;
  font-size: 12px;
  line-height: 1.4;
  color: var(--el-text-color-secondary);
  font-variant-numeric: tabular-nums;
}

.content-limit-tip.is-over {
  color: var(--el-color-danger);
  font-weight: 600;
}

.preset-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.preset-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 999px;
  border: 1px solid var(--el-border-color-light);
  background: var(--el-bg-color);
  color: var(--el-text-color-regular);
  font-size: 12.5px;
  line-height: 1.2;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    color 0.2s ease,
    background-color 0.2s ease;
}

.preset-chip:hover {
  border-color: var(--el-color-primary-light-3);
  color: var(--el-color-primary);
}

.preset-chip.is-active {
  border-color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
  color: var(--el-color-primary);
  font-weight: 600;
}

.preset-chip:focus-visible {
  outline: 2px solid var(--el-color-primary);
  outline-offset: 2px;
}

.preset-swatch {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 1px solid rgba(0, 0, 0, 0.12);
  flex-shrink: 0;
}

.gradient-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.gradient-pickers {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.logo-upload-row {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  flex-wrap: wrap;
}

.logo-preview-box {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  border: 1px solid var(--el-border-color-light);
  background: var(--el-fill-color-light);
  overflow: hidden;
  flex-shrink: 0;
}

.logo-preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.logo-empty-tip {
  font-size: 13px;
  color: var(--el-text-color-placeholder);
}

.logo-upload-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.text-config-box {
  background-color: var(--el-fill-color-light);
  padding: 16px;
  border-radius: 8px;
  margin-top: 10px;
}

.qrcode-inner-container {
  display: flex;
  align-items: center;
  justify-content: center;
}

.qrcode-text-preview {
  font-weight: 500;
  text-align: center;
  word-break: break-all;
  max-width: 100%;
}

.preview-sticky {
  position: sticky;
  top: 20px;
}

.qrcode-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 400px;
  gap: 20px;
}

.qrcode-wrapper {
  padding: 20px;
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.05);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.3s ease;
  max-width: 100%;
}

.qrcode-wrapper:hover {
  transform: scale(1.02);
}

.qrcode-wrapper :deep(canvas),
.qrcode-wrapper :deep(svg) {
  max-width: 100% !important;
  height: auto !important;
}

.qrcode-info {
  text-align: center;
  font-size: 0.85rem;
  color: var(--el-text-color-secondary);
}

.flex-center-between {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.w-full {
  width: 100%;
}

.mr-2 {
  margin-right: 8px;
}

.mt-2 {
  margin-top: 8px;
}

/* 响应式调整：平板与手机端预览置顶 */
@media (max-width: 991px) {
  .qrcode-view-container {
    margin: 0 auto;
    padding: 12px;
    overflow-x: hidden;
  }

  .qrcode-main-row {
    flex-direction: column-reverse;
  }

  .preview-sticky {
    position: static;
    margin-bottom: 12px;
  }
}

@media (max-width: 767px) {
  .box-card-custom :deep(.el-card__header),
  .box-card-custom :deep(.el-card__body) {
    padding: 12px 14px;
  }

  .preview-actions {
    gap: 6px;
  }

  .preview-actions :deep(.el-button + .el-button) {
    margin-left: 0;
  }

  .qrcode-container {
    min-height: 200px;
    gap: 12px;
  }

  .qrcode-wrapper {
    padding: 12px;
  }

  .qrcode-wrapper:hover {
    transform: none;
  }

  /* 16px 可避免 iOS Safari 聚焦输入框时自动放大页面 */
  .box-card-custom :deep(.el-input__inner),
  .box-card-custom :deep(.el-textarea__inner) {
    font-size: 16px;
  }
}
</style>
