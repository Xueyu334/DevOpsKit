<template>
  <el-row class="payment-tool">
    <el-col :xs="24" :md="11">
      <el-card shadow="never">
        <template #header>
          <div class="heading">
            <strong>微信收款码美化</strong>
            <el-button link :disabled="reading" @click="reset">重置</el-button>
          </div>
        </template>
        <el-upload
          ref="uploader"
          drag
          accept="image/png,image/jpeg,image/webp"
          :auto-upload="false"
          :show-file-list="false"
          :disabled="reading"
          :on-change="upload"
        >
          <div v-if="originalFile" class="original">
            <img :src="originalUrl" alt="已选择的收款码原图" draggable="false" />
            <div class="file-info">
              <div class="filename" :title="originalFile.name">{{ originalFile.name }}</div>
              <div role="status">{{ reading ? '正在识别…' : code ? '已识别收款码' : '识别失败' }}</div>
              <small v-if="!reading">{{ compact ? '轻触更换图片' : '点击或拖入图片替换' }}</small>
            </div>
          </div>
          <template v-else>
            <el-icon :size="32" color="var(--el-color-primary)"><IconEpUploadFilled /></el-icon>
            <div>{{ compact ? '轻触选择微信收款码图片' : '点击上传或拖入微信收款码' }}</div>
            <small>支持 PNG、JPG、WebP · 仅在本机处理</small>
          </template>
        </el-upload>
        <el-alert v-if="uploadError" type="error" :title="uploadError" :closable="false" />
        <h3>
          选择模板 <small v-if="compact">左右滑动 · {{ templates.length }} 款</small>
        </h3>
        <div ref="templateList" class="templates">
          <button
            v-for="item in templates"
            :key="item.id"
            type="button"
            :aria-pressed="selected.id === item.id"
            @click="selected = item"
          >
            <img :src="item.src" alt="" loading="lazy" />
            {{ item.name }}
          </button>
        </div>
        <p v-if="!compact">请上传只包含一个收款码的图片。合成后请用微信扫码确认收款人，再对外使用。</p>
      </el-card>
    </el-col>
    <el-col :xs="24" :md="13">
      <el-card shadow="never">
        <template #header>
          <div class="heading">
            <strong>{{ preview ? '成图预览' : '模板预览' }}</strong>
            <div class="actions">
              <el-button v-if="canShare" @click="shareImage">分享</el-button>
              <el-button type="primary" :disabled="!preview" @click="download">
                <el-icon><IconEpDownload /></el-icon>{{ compact ? '下载' : '下载高清 PNG' }}
              </el-button>
            </div>
          </div>
        </template>
        <div v-loading="rendering" class="preview">
          <el-image
            :src="preview || selected.src"
            :preview-src-list="[preview || selected.src]"
            :alt="selected.name"
            preview-teleported
            fit="contain"
          />
        </div>
        <el-alert v-if="renderError" type="error" :title="renderError" :closable="false" />
        <p v-else class="caption">1254 × 1254 px · 点击图片放大{{ preview ? ' · 二维码内容比对一致' : '' }}</p>
        <p v-if="compact" class="caption">
          {{ preview ? '也可尝试长按图片保存，使用前请用微信扫码确认收款人。' : '请选择只包含一个收款码的图片。' }}
        </p>
      </el-card>
    </el-col>
    <div ref="encoder" hidden>
      <QrcodeCanvas v-if="code" :value="code.data" :size="768" :margin="4" level="M" />
    </div>
  </el-row>
</template>

<script setup>
import { QrcodeCanvas } from 'qrcode.vue'
import { compose, readPaymentCode, templates } from './payment-qr'

const uploader = ref()
const compact = useMediaQuery('(max-width: 991px)')
const templateList = ref()
const originalFile = shallowRef()
const originalUrl = useObjectUrl(originalFile)
const encoder = ref()
const selected = shallowRef(templates[0])
const code = shallowRef(null)
const reading = ref(false)
const rendering = ref(false)
const uploadError = ref('')
const renderError = ref('')
const outputFile = shallowRef()
const preview = useObjectUrl(outputFile)
const canShare = computed(() =>
  Boolean(compact.value && outputFile.value && navigator.share && navigator.canShare?.({ files: [outputFile.value] }))
)

function reset() {
  originalFile.value = undefined
  code.value = null
  selected.value = templates[0]
  templateList.value.scrollLeft = 0
  uploadError.value = ''
}

async function upload({ raw }) {
  uploader.value.clearFiles()
  if (reading.value) return
  originalFile.value = raw
  code.value = null
  uploadError.value = ''
  reading.value = true
  try {
    const result = await readPaymentCode(raw)
    if (!result) {
      uploadError.value = '未识别到二维码，请上传清晰原图或裁剪至二维码附近'
    } else if (!/^(wxp:\/\/|weixin:\/\/wxpay\/)[!-~]+$/i.test(result.data) || result.data.length > 1024) {
      uploadError.value = '未识别为常见微信收款码，请使用微信「二维码收款」中保存的图片'
    } else {
      code.value = result
    }
  } catch {
    originalFile.value = undefined
    uploadError.value = '图片读取失败，请使用 PNG、JPG 或 WebP 图片'
  } finally {
    reading.value = false
  }
}

// 等二维码组件完成绘制；快速切换模板时丢弃旧结果。
watch(
  [selected, code],
  async ([template, source], _, onCleanup) => {
    outputFile.value = undefined
    renderError.value = ''
    rendering.value = !!source
    if (!source) return
    let stale = false
    onCleanup(() => {
      stale = true
    })
    try {
      const blob = await compose(template, encoder.value.querySelector('canvas'), source)
      if (stale) return
      outputFile.value = new File([blob], `微信收款码-${template.name}.png`, { type: 'image/png' })
    } catch (error) {
      if (!stale) renderError.value = error.name === 'Error' ? error.message : '模板加载失败，请刷新后重试'
    } finally {
      if (!stale) rendering.value = false
    }
  },
  { flush: 'post' }
)

async function shareImage() {
  if (!canShare.value) return
  try {
    await navigator.share({ files: [outputFile.value] })
  } catch (error) {
    if (error.name !== 'AbortError') ElMessage.warning('分享失败，请下载或长按图片保存')
  }
}

function download() {
  if (!preview.value || !outputFile.value) return
  const link = document.createElement('a')
  link.href = preview.value
  link.download = outputFile.value.name
  link.click()
}
</script>

<style scoped>
.payment-tool {
  row-gap: 20px;
}

@media (min-width: 992px) {
  .payment-tool > .el-col:first-child {
    padding-right: 10px;
  }

  .payment-tool > .el-col + .el-col {
    padding-left: 10px;
  }
}

.original {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
}

.original img {
  width: min(38%, 132px);
  height: 132px;
  object-fit: contain;
}

.file-info {
  min-width: 0;
  text-align: left;
  line-height: 1.8;
}

.filename {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
}

.heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 32px;
}

small,
p {
  color: var(--el-text-color-secondary);
  font-size: 13px;
  line-height: 1.7;
}

p {
  margin: 16px 0 0;
}

h3 {
  margin: 24px 0 12px;
  font-size: 15px;
}

.templates {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
  gap: 10px;
}

button[aria-pressed] {
  border: 2px solid var(--el-border-color-lighter);
  border-radius: 10px;
  background: var(--el-bg-color);
  color: var(--el-text-color-regular);
  padding: 5px 5px 9px;
  cursor: pointer;
}

@media (hover: hover) {
  button[aria-pressed]:hover {
    border-color: var(--el-color-primary);
  }
}

button[aria-pressed='true'] {
  border-color: var(--el-color-primary);
  color: var(--el-color-primary);
  background: var(--el-color-primary-light-9);
}

.templates img {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  border-radius: 6px;
  margin-bottom: 6px;
}

.preview,
.caption {
  text-align: center;
}

.el-image {
  width: min(100%, 560px);
  aspect-ratio: 1;
  border-radius: 10px;
}

.el-alert {
  margin-top: 14px;
}

@media (max-width: 991px) {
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

  .original img {
    width: 76px;
    height: 76px;
  }

  h3 {
    display: flex;
    justify-content: space-between;
    margin: 12px 0 6px;
  }

  h3 small {
    font-weight: 400;
  }

  .templates {
    grid-template-columns: none;
    grid-auto-flow: column;
    grid-auto-columns: 84px;
    overflow-x: auto;
    scroll-snap-type: x proximity;
    gap: 8px;
  }

  .templates button {
    scroll-snap-align: start;
    padding: 4px;
  }

  .heading .el-button {
    min-height: 42px;
    min-width: 44px;
    padding-inline: 10px;
  }

  .actions {
    display: flex;
    gap: 6px;
  }

  .actions .el-button {
    margin: 0;
  }

  .caption {
    margin-top: 6px;
  }
}
</style>
