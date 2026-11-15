<template>
  <div class="app-container mermaid-editor">
    <el-card class="main-card" shadow="never">
      <template #header>
        <div class="header-content">
          <div>
            <h2 class="section-title">Mermaid 图表渲染</h2>
            <p class="section-subtitle">输入 Mermaid 语法实时渲染流程图、时序图、甘特图等。</p>
          </div>
          <div class="actions">
            <el-button-group>
              <el-button type="primary" plain :disabled="!svgContent" @click="downloadSVG">
                <template #icon>
                  <IconEpDownload />
                </template>
                下载 SVG
              </el-button>
              <el-button type="primary" plain :disabled="!svgContent" :loading="isExportingPng" @click="downloadPNG">
                <template #icon>
                  <IconEpPicture />
                </template>
                下载 PNG
              </el-button>
            </el-button-group>
            <el-button :disabled="!svgContent" @click="handleCopySvg">复制 SVG</el-button>
          </div>
        </div>
      </template>

      <el-row :gutter="16" class="editor-row">
        <el-col :md="10" :xs="24">
          <section class="workspace-panel">
            <div class="panel-header">
              <div class="panel-heading">
                <h3>Mermaid 源码</h3>
                <span class="panel-hint">{{ isRendering ? '正在渲染…' : '编辑后自动渲染' }}</span>
              </div>
              <div class="editor-actions">
                <el-button size="small" type="primary" plain :disabled="!mermaidCode" @click="copyText(mermaidCode)">
                  复制代码
                </el-button>
                <el-button size="small" type="danger" plain :disabled="!mermaidCode" @click="handleClear">
                  一键清空
                </el-button>
              </div>
            </div>
            <div class="editor-container">
              <el-input
                v-model="mermaidCode"
                class="code-input"
                placeholder="在这里输入 Mermaid 代码..."
                resize="none"
                type="textarea"
              />
            </div>
          </section>
        </el-col>
        <el-col :md="14" :xs="24">
          <section ref="previewPanel" class="workspace-panel preview-panel">
            <div class="panel-header">
              <div class="panel-heading">
                <h3>图表预览</h3>
                <span class="panel-hint">Ctrl + 滚轮缩放 · 左键拖动查看</span>
              </div>
              <div class="preview-actions">
                <el-button-group size="small">
                  <el-button :disabled="!svgContent || previewScale >= 8" @click="changeZoom(1.25)">放大</el-button>
                  <el-button :disabled="!svgContent || previewScale <= minZoom" @click="changeZoom(1 / 1.25)">
                    缩小
                  </el-button>
                  <el-button type="primary" :plain="!isAutoFit" :disabled="!svgContent" @click="fitDiagram">
                    自适应
                  </el-button>
                </el-button-group>
                <el-button
                  size="small"
                  type="primary"
                  plain
                  :disabled="!isFullscreenSupported"
                  @click="togglePreviewFullscreen"
                >
                  {{ isFullscreen ? '退出全屏' : '全屏' }}
                </el-button>
                <span class="zoom-label">{{ svgContent ? `${Math.round(previewScale * 100)}%` : '—' }}</span>
              </div>
            </div>
            <div
              ref="previewContainer"
              class="preview-container"
              :class="{ 'is-pannable': canPan, 'is-dragging': isDragging }"
              @pointerdown="startPan"
              @pointermove="movePan"
              @pointerup="stopPan"
              @pointercancel="stopPan"
              @lostpointercapture="stopPan"
              @wheel="handlePreviewWheel"
              @dragstart.prevent
            >
              <el-alert
                v-if="renderError"
                title="Mermaid 渲染失败，请检查代码"
                :description="renderError"
                type="error"
                :closable="false"
                show-icon
              />
              <div v-if="svgContent" class="svg-wrapper" :style="previewStyle" v-html="svgContent"></div>
              <div v-else-if="!renderError" class="preview-empty">
                <el-empty :image-size="100" description="输入 Mermaid 代码后，这里将显示图表" />
              </div>
            </div>
          </section>
        </el-col>
      </el-row>
    </el-card>

    <el-card class="help-card" shadow="never">
      <template #header>
        <h3 class="help-title">常用语法参考</h3>
      </template>
      <el-row :gutter="20">
        <el-col :md="8" :sm="12" :xs="24">
          <div class="help-item">
            <h4>流程图 (Flowchart)</h4>
            <pre><code>graph TD
            A[开始] --> B{判断}
            B -- 是 --> C[执行]
            B -- 否 --> D[结束]</code></pre>
          </div>
        </el-col>
        <el-col :md="8" :sm="12" :xs="24">
          <div class="help-item">
            <h4>时序图 (Sequence)</h4>
            <pre><code>sequenceDiagram
            Alice->>John: Hello John, how are you?
            John-->>Alice: Great!</code></pre>
          </div>
        </el-col>
        <el-col :md="8" :sm="12" :xs="24">
          <div class="help-item">
            <h4>状态图 (State)</h4>
            <pre><code>stateDiagram-v2
            [*] --> Still
            Still --> [*]
            Still --> Moving
            Moving --> Still</code></pre>
          </div>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>
<script setup>
import { useCopyText } from '@/composables/useCopyText'

const mermaidCode = ref(`graph TD
    A[开始] --> B{选择工具}
    B -->|文本| C[文本比对]
    B -->|编码| D[Base64]
    B -->|加密| E[Hash 生成]
    B -->|图表| F[Mermaid 渲染]
    C --> G[结束]
    D --> G
    E --> G
    F --> G`)

const previewContainer = ref(null)
const previewPanel = ref(null)
const {
  isFullscreen,
  isSupported: isFullscreenSupported,
  toggle: toggleFullscreen
} = useFullscreen(previewPanel, { autoExit: true })
const togglePreviewFullscreen = async () => {
  try {
    await toggleFullscreen()
  } catch {
    ElMessage.error('无法切换全屏，请检查浏览器权限')
  }
}
const svgContent = ref('')
const renderError = ref('')
const isRendering = ref(false)
const isExportingPng = ref(false)
const { copyText } = useCopyText()
const { width: previewWidth, height: previewHeight } = useElementSize(previewContainer)
const diagramSize = ref({ width: 800, height: 600 })
const isAutoFit = ref(true)
const zoom = ref(1)
const fitScale = computed(() =>
  Math.min(
    Math.max(1, previewWidth.value - 2) / diagramSize.value.width,
    Math.max(1, previewHeight.value - 2) / diagramSize.value.height,
    1
  )
)
const previewScale = computed(() => (isAutoFit.value ? fitScale.value : zoom.value))
const minZoom = computed(() => Math.min(fitScale.value, 0.1))
const previewStyle = computed(() => ({
  width: `${diagramSize.value.width * previewScale.value}px`,
  height: `${diagramSize.value.height * previewScale.value}px`
}))
const canPan = computed(
  () =>
    !!svgContent.value &&
    (diagramSize.value.width * previewScale.value > previewWidth.value ||
      diagramSize.value.height * previewScale.value > previewHeight.value)
)
const isDragging = ref(false)
let panStart = null

const startPan = event => {
  if (event.button !== 0 || event.pointerType !== 'mouse' || !canPan.value) return
  const container = event.currentTarget
  const bounds = container.getBoundingClientRect()
  if (event.clientX >= bounds.left + container.clientWidth || event.clientY >= bounds.top + container.clientHeight) {
    return
  }
  // 捕获指针，鼠标移出预览区域后仍可继续拖动并正确结束。
  container.setPointerCapture(event.pointerId)
  panStart = {
    pointerId: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    scrollLeft: container.scrollLeft,
    scrollTop: container.scrollTop
  }
  isDragging.value = true
  event.preventDefault()
}

const movePan = event => {
  if (!panStart || event.pointerId !== panStart.pointerId) return
  const container = event.currentTarget
  container.scrollLeft = panStart.scrollLeft - (event.clientX - panStart.x)
  container.scrollTop = panStart.scrollTop - (event.clientY - panStart.y)
}

const stopPan = event => {
  if (!panStart || (event && event.pointerId !== panStart.pointerId)) return
  const { pointerId } = panStart
  panStart = null
  isDragging.value = false
  const container = previewContainer.value
  if (container?.hasPointerCapture(pointerId)) {
    container.releasePointerCapture(pointerId)
  }
}

let zoomRevision = 0

const fitDiagram = async () => {
  stopPan()
  zoomRevision++
  isAutoFit.value = true
  await nextTick()
  previewContainer.value?.scrollTo(0, 0)
}

const changeZoom = async (factor, pointer = null) => {
  const container = previewContainer.value
  const diagram = container?.querySelector('.svg-wrapper')
  if (!diagram) return
  const nextZoom = Math.min(8, Math.max(minZoom.value, previewScale.value * factor))
  if (nextZoom === previewScale.value) return
  stopPan()

  const bounds = diagram.getBoundingClientRect()
  const anchor = pointer && {
    x: (pointer.x - bounds.left) / bounds.width,
    y: (pointer.y - bounds.top) / bounds.height
  }
  const revision = ++zoomRevision
  zoom.value = nextZoom
  isAutoFit.value = false
  await nextTick()
  if (!anchor || revision !== zoomRevision || !diagram.isConnected) return

  // 使用实际位置计算偏移，同时计入内边距、居中留白和已有滚动量。
  const nextBounds = diagram.getBoundingClientRect()
  container.scrollLeft += nextBounds.left + anchor.x * nextBounds.width - pointer.x
  container.scrollTop += nextBounds.top + anchor.y * nextBounds.height - pointer.y
}

const handlePreviewWheel = event => {
  if (!event.ctrlKey) return
  event.preventDefault()
  if (!svgContent.value || event.deltaY === 0) return
  const deltaUnit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? previewContainer.value.clientHeight : 1
  const delta = Math.max(-400, Math.min(400, event.deltaY * deltaUnit))
  changeZoom(Math.exp(-delta * 0.002), { x: event.clientX, y: event.clientY })
}

watch(
  svgContent,
  () => {
    const svg = previewContainer.value?.querySelector('svg')
    if (!svgContent.value || !svg) return
    const box = svg.viewBox.baseVal
    diagramSize.value = {
      width: box.width || svg.clientWidth || 800,
      height: box.height || svg.clientHeight || 600
    }
    fitDiagram()
  },
  { flush: 'post' }
)

// 使用 shallowRef 避免对巨大的 mermaid 实例进行深度响应式处理
const mermaidInstance = shallowRef(null)
let mermaidLoading = null
let renderRevision = 0
let renderTimer = null
let isDisposed = false

const loadMermaid = () => {
  if (!mermaidLoading) {
    mermaidLoading = import('mermaid')
      .then(mod => {
        const m = mod.default || mod
        m.initialize({
          startOnLoad: false,
          theme: 'default',
          securityLevel: 'strict',
          fontFamily: 'Arial, sans-serif',
          suppressErrorRendering: true
        })
        mermaidInstance.value = m
        return m
      })
      .catch(error => {
        mermaidLoading = null
        throw error
      })
  }
  return mermaidLoading
}

const renderDiagram = async () => {
  const revision = ++renderRevision
  const code = mermaidCode.value
  renderError.value = ''
  if (!code.trim()) {
    svgContent.value = ''
    isRendering.value = false
    return
  }
  isRendering.value = true
  try {
    await loadMermaid()
    if (revision !== renderRevision || isDisposed) return
    const id = `mermaid-${Date.now()}-${revision}`
    const { svg } = await mermaidInstance.value.render(id, code)
    if (revision === renderRevision && !isDisposed) {
      svgContent.value = svg
    }
  } catch (error) {
    if (revision === renderRevision && !isDisposed) {
      svgContent.value = ''
      renderError.value = error instanceof Error ? error.message : String(error)
    }
  } finally {
    if (revision === renderRevision && !isDisposed) {
      isRendering.value = false
    }
  }
}

// 立即使旧任务失效，仅渲染短暂停顿后的最新输入。
watch(
  mermaidCode,
  () => {
    renderRevision++
    zoomRevision++
    clearTimeout(renderTimer)
    stopPan()
    renderError.value = ''
    if (!mermaidCode.value.trim()) {
      svgContent.value = ''
      isRendering.value = false
      return
    }
    isRendering.value = true
    renderTimer = setTimeout(renderDiagram, 200)
  },
  { flush: 'sync' }
)

onMounted(() => {
  renderDiagram()
})

onBeforeUnmount(() => {
  isDisposed = true
  renderRevision++
  zoomRevision++
  clearTimeout(renderTimer)
  stopPan()
})

const downloadSVG = () => {
  if (!svgContent.value) {
    return
  }
  const blob = new Blob([svgContent.value], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `mermaid-diagram-${Date.now()}.svg`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 0)
  ElMessage.success('SVG 下载成功')
}

const downloadPNG = async () => {
  if (!svgContent.value || isExportingPng.value) {
    return
  }

  const svgElement = previewContainer.value.querySelector('svg')
  if (!svgElement) {
    return
  }

  isExportingPng.value = true
  try {
    // 使用独立的原始尺寸快照，导出不受预览缩放和随后编辑影响。
    const snapshot = svgElement.cloneNode(true)
    const { width, height } = diagramSize.value
    snapshot.setAttribute('width', String(width))
    snapshot.setAttribute('height', String(height))
    snapshot.style.width = `${width}px`
    snapshot.style.height = `${height}px`
    snapshot.style.maxWidth = 'none'
    const svgData = new XMLSerializer().serializeToString(snapshot)
    const img = new Image()
    await new Promise((resolve, reject) => {
      img.onload = resolve
      img.onerror = () => reject(new Error('SVG 图片加载失败'))
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgData)}`
    })

    const canvas = document.createElement('canvas')
    // 大图限制像素总量，避免一次导出占用过多内存。
    const scale = Math.min(2, 16384 / width, 16384 / height, Math.sqrt(32000000 / (width * height)))
    canvas.width = Math.max(1, Math.ceil(width * scale))
    canvas.height = Math.max(1, Math.ceil(height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('无法创建图片画布')
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
    if (!blob) throw new Error('图片编码失败')
    const pngUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = pngUrl
    link.download = `mermaid-diagram-${Date.now()}.png`
    link.click()
    setTimeout(() => URL.revokeObjectURL(pngUrl), 0)
    ElMessage.success('PNG 下载成功')
  } catch (error) {
    console.error('PNG export error:', error)
    ElMessage.error('PNG 导出失败，请尝试下载 SVG')
  } finally {
    isExportingPng.value = false
  }
}

const handleCopySvg = () => {
  if (svgContent.value) {
    copyText(svgContent.value)
  }
}

const handleClear = () => {
  mermaidCode.value = ''
  svgContent.value = ''
}
</script>
<style scoped>
.mermaid-editor {
  padding: 20px;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}

.section-title {
  margin: 0 0 4px 0;
  font-size: 18px;
  font-weight: 600;
}

.section-subtitle {
  margin: 0;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.editor-row {
  --editor-height: 550px;
  row-gap: 16px;
}

.actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.actions > .el-button,
.editor-actions > .el-button {
  margin-left: 0;
}

.workspace-panel {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
}

.panel-header {
  box-sizing: border-box;
  min-height: 88px;
  padding: 12px 16px;
  background-color: var(--el-fill-color-light);
  border-bottom: 1px solid var(--el-border-color-light);
}

.panel-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}

.panel-heading h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 20px;
  color: var(--el-text-color-primary);
}

.panel-hint {
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 20px;
}

.editor-container,
.preview-container {
  box-sizing: border-box;
  height: var(--editor-height);
}

.editor-actions,
.preview-actions {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.zoom-label {
  min-width: 44px;
  padding: 2px 8px;
  border-radius: 4px;
  background-color: var(--el-fill-color);
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 20px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.code-input {
  height: 100%;
}

.code-input :deep(.el-textarea__inner) {
  height: 100%;
  border-radius: 0;
  padding: 16px;
  box-shadow: none;
  font-family: 'Fira Code', 'Courier New', Courier, monospace;
  font-size: 14px;
  line-height: 1.6;
  background-color: var(--el-fill-color-extra-light);
}

.code-input :deep(.el-textarea__inner:focus) {
  box-shadow: inset 0 0 0 1px var(--el-color-primary);
}

.preview-container {
  background-color: #fff;
  /* Mermaid 图表通常在白色背景下效果最好 */
  overflow: auto;
  overflow-anchor: none;
  padding: 24px;
}

.preview-container.is-pannable {
  cursor: grab;
  user-select: none;
}

.preview-container.is-dragging {
  cursor: grabbing;
}

.preview-panel:fullscreen {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  border: 0;
  border-radius: 0;
  background-color: var(--el-bg-color);
}

.preview-panel:fullscreen .panel-header {
  flex-shrink: 0;
}

.preview-panel:fullscreen .preview-container {
  flex: 1;
  min-height: 0;
  height: auto;
}

.preview-empty {
  display: grid;
  place-items: center;
  min-height: 100%;
}

.svg-wrapper {
  margin: 0 auto;
}

.svg-wrapper :deep(svg) {
  display: block;
  /* 覆盖 Mermaid 的内联尺寸限制，使用预览比例确定的画布大小 */
  max-width: none !important;
  width: 100% !important;
  height: 100% !important;
}

.help-card {
  margin-top: 20px;
}

.help-title {
  margin: 0;
  font-size: 16px;
}

.help-item h4 {
  margin: 0 0 8px 0;
  font-size: 14px;
  color: var(--el-text-color-primary);
}

.help-item pre {
  background-color: var(--el-fill-color-light);
  padding: 12px;
  border-radius: 4px;
  margin: 0;
  font-size: 12px;
  overflow-x: auto;
}

@media (min-width: 992px) {
  .panel-heading {
    flex-wrap: nowrap;
  }

  .panel-hint {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .panel-heading h3 {
    flex-shrink: 0;
  }
}

/* 深色模式适配 */
:root.dark .preview-container {
  background-color: #1a1a1a;
}
</style>
