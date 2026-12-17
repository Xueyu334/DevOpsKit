<template>
  <el-row class="payment-tool">
    <el-col :span="24">
      <el-card shadow="never">
        <template #header>
          <div class="heading">
            <strong>微信收款码美化</strong>
            <el-button link size="small" :disabled="reading" @click="resetSelection">重置</el-button>
          </div>
        </template>
        <slot name="upload" />
        <h3>
          选择模板
          <small>左右滑动</small>
          <el-button link type="primary" aria-haspopup="dialog" @click="templatesVisible = true">
            全部模板（{{ templates.length }}）
          </el-button>
        </h3>
        <div ref="templateList" class="templates template-strip">
          <slot name="templates" :choose="selectTemplate" />
        </div>
      </el-card>
    </el-col>
    <el-col :span="24">
      <el-card shadow="never">
        <template #header>
          <div class="heading preview-heading">
            <strong>{{ preview ? '成图预览' : '模板预览' }}</strong>
            <small class="save-hint">
              <span>左右滑动可切换</span>
              <span v-if="preview">长按保存图片</span>
            </small>
            <div class="actions">
              <el-button v-if="canShare" size="small" @click="shareImage">分享</el-button>
              <el-button type="primary" size="small" :disabled="!preview" @click="saveVisible = true">
                保存到相册
              </el-button>
            </div>
          </div>
        </template>
        <div ref="previewArea" v-loading="rendering" class="preview">
          <slot name="preview" />
        </div>
        <el-alert v-if="renderError" type="error" :title="renderError" :closable="false" />
        <p v-else class="caption">1254 × 1254 px · 点击图片放大{{ preview ? ' · 二维码内容比对一致' : '' }}</p>
        <p class="caption">
          {{ preview ? '使用前请用微信扫码确认收款人。' : '请选择只包含一个收款码的图片。' }}
        </p>
      </el-card>
    </el-col>
    <el-dialog
      v-model="templatesVisible"
      title="全部模板"
      width="min(94vw, 560px)"
      align-center
      append-to-body
      @opened="revealSelected(templateGrid)"
    >
      <div ref="templateGrid" class="templates template-grid">
        <slot name="templates" :choose="chooseAndReveal" />
      </div>
    </el-dialog>
    <el-dialog
      v-if="preview"
      v-model="saveVisible"
      title="保存到相册"
      width="min(92vw, 560px)"
      align-center
      append-to-body
    >
      <img class="save-image" :src="preview" :alt="selected.name + '高清收款码'" />
      <p class="save-tip">长按上方图片，选择「保存图片」或「存储图像」</p>
      <template v-if="!isWechat || canShare" #footer>
        <div class="save-actions">
          <el-button v-if="canShare" @click="shareImage">分享</el-button>
          <el-button v-if="!isWechat" type="primary" @click="download">下载高清 PNG</el-button>
        </div>
      </template>
    </el-dialog>
  </el-row>
</template>

<script setup>
const props = defineProps({ payment: { type: Object, required: true } })
const { reading, reset, templates, selected, selectTemplate, preview, outputFile, download, rendering, renderError } =
  props.payment
const templateList = ref()
const previewArea = ref()
const templateGrid = ref()
const templatesVisible = ref(false)
const saveVisible = ref(false)
watch(preview, () => {
  saveVisible.value = false
})
const isWechat = /MicroMessenger/i.test(navigator.userAgent)
const canShare = computed(() =>
  Boolean(outputFile.value && navigator.share && navigator.canShare?.({ files: [outputFile.value] }))
)

onMounted(() => {
  if (selected.value !== templates[0]) revealSelected(templateList.value)
})

function resetSelection() {
  reset()
  if (templateList.value) templateList.value.scrollLeft = 0
}

function revealSelected(container) {
  container?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

async function chooseAndReveal(item) {
  selectTemplate(item)
  templatesVisible.value = false
  await nextTick()
  revealSelected(templateList.value)
}

const { lengthX, lengthY } = useSwipe(previewArea, {
  threshold: 48,
  onSwipeEnd(event, direction) {
    if (event.type !== 'touchend' || event.touches.length) return
    if (Math.abs(lengthX.value) < Math.abs(lengthY.value) * 1.5) return
    if (direction !== 'left' && direction !== 'right') return
    const step = direction === 'left' ? 1 : -1
    const index = (templates.indexOf(selected.value) + step + templates.length) % templates.length
    chooseAndReveal(templates[index])
  }
})

async function shareImage() {
  if (!canShare.value) return
  try {
    await navigator.share({ files: [outputFile.value] })
  } catch (error) {
    if (error.name !== 'AbortError') ElMessage.warning('分享失败，请下载或长按图片保存')
  }
}
</script>

<style scoped src="./payment-layout.css"></style>
<style scoped>
.save-image {
  display: block;
  width: 100%;
  max-height: 60vh;
  max-height: 60dvh;
  object-fit: contain;
  -webkit-touch-callout: default;
}

.save-hint {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  column-gap: 8px;
  margin: 0 8px;
  font-size: 12px;
  line-height: 1.5;
}

.save-hint span {
  white-space: nowrap;
}

.save-tip {
  text-align: center;
  color: var(--el-text-color-primary);
  font-size: 15px;
}

.save-actions {
  display: flex;
  padding-bottom: env(safe-area-inset-bottom);
}

.save-actions .el-button {
  flex: 1;
  min-height: 44px;
}
.preview {
  touch-action: pan-y pinch-zoom;
}

.payment-tool {
  row-gap: 10px;
  padding: 8px 8px max(12px, env(safe-area-inset-bottom));
}

.el-card {
  --el-card-padding: 12px;
}

.payment-tool :deep(.el-card__header) {
  padding: 4px 12px;
}

.payment-tool :deep(.el-upload-dragger) {
  padding: 12px 6px;
}

h3 {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin: 4px 0;
}

h3 small {
  font-weight: 400;
}

h3 .el-button {
  margin-left: auto;
  min-height: 44px;
}

.template-grid {
  grid-template-columns: repeat(auto-fit, minmax(82px, 1fr));
  max-height: 70vh;
  max-height: 70dvh;
  overflow-y: auto;
  overscroll-behavior: contain;
  gap: 8px;
}

.template-strip {
  grid-template-columns: none;
  grid-auto-flow: column;
  grid-auto-columns: 84px;
  overflow-x: auto;
  scroll-snap-type: x proximity;
  gap: 8px;
}

.preview-heading {
  flex-wrap: wrap;
}

.actions {
  display: flex;
  align-items: center;
  margin-left: auto;
  gap: 6px;
}

.actions .el-button {
  margin: 0;
}

.caption {
  margin-top: 6px;
}
</style>
