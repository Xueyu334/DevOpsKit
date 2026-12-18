<template>
  <div>
    <component :is="compact ? MobilePaymentQr : DesktopPaymentQr" :payment="payment">
      <template #upload>
        <el-upload
          ref="uploader"
          drag
          accept="image/*"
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
      </template>
      <template #templates="{ choose }">
        <button
          v-for="item in templates"
          :key="item.id"
          type="button"
          :aria-pressed="selected.id === item.id"
          @click="choose(item)"
        >
          <img :src="item.thumbnail" alt="" loading="lazy" />
          {{ item.name }}
        </button>
      </template>
      <template #preview>
        <el-image
          :src="rendering || renderError ? selected.thumbnail : preview || selected.src"
          :preview-src-list="rendering || renderError ? [] : [preview || selected.src]"
          :alt="selected.name"
          preview-teleported
          fit="contain"
        >
          <template #placeholder>
            <div v-if="!rendering" class="preview-loading" role="status">
              <el-icon class="is-loading" :size="24"><IconEpLoading /></el-icon>
              图片加载中…
            </div>
          </template>
        </el-image>
      </template>
    </component>
    <div ref="encoder" hidden>
      <QrcodeCanvas v-if="code" :value="code.data" :size="768" :margin="4" level="M" />
    </div>
  </div>
</template>

<script setup>
import { QrcodeCanvas } from 'qrcode.vue'
import DesktopPaymentQr from './components/DesktopPaymentQr.vue'
import MobilePaymentQr from './components/MobilePaymentQr.vue'
import { usePaymentQr } from './composables/usePaymentQr'

const compact = useMediaQuery('(max-width: 991px)')
const payment = usePaymentQr()
const {
  uploader,
  encoder,
  originalFile,
  originalUrl,
  reading,
  code,
  uploadError,
  upload,
  templates,
  selected,
  rendering,
  renderError,
  preview
} = payment
</script>

<style scoped>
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

small {
  color: var(--el-text-color-secondary);
  font-size: 13px;
  line-height: 1.7;
}
button[aria-pressed] {
  position: relative;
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

button[aria-pressed='true']::after {
  content: '';
  position: absolute;
  top: 4px;
  right: 4px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--el-color-primary);
  box-shadow: 0 0 0 2px var(--el-bg-color);
}

button[aria-pressed='true']::before {
  content: '';
  position: absolute;
  z-index: 1;
  top: 8px;
  right: 11px;
  width: 5px;
  height: 9px;
  border: solid white;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
}

button[aria-pressed] img {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  border-radius: 6px;
  margin-bottom: 6px;
}

.el-image {
  width: min(100%, 560px);
  aspect-ratio: 1;
  border-radius: 10px;
}

.preview-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 100%;
  color: var(--el-color-primary);
}

.el-alert {
  margin-top: 14px;
}
@media (max-width: 991px) {
  .original img {
    width: 76px;
    height: 76px;
  }
  button[aria-pressed] {
    scroll-snap-align: start;
    padding: 4px 4px 8px;
  }
}
</style>
