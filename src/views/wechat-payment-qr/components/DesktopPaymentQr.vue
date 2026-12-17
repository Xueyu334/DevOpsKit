<template>
  <el-row class="payment-tool">
    <el-col :span="11">
      <el-card shadow="never">
        <template #header>
          <div class="heading">
            <strong>微信收款码美化</strong>
            <el-button link :disabled="reading" @click="reset">重置</el-button>
          </div>
        </template>
        <slot name="upload" />
        <h3>选择模板</h3>
        <div class="templates">
          <slot name="templates" :choose="selectTemplate" />
        </div>
        <p>请上传只包含一个收款码的图片。合成后请用微信扫码确认收款人，再对外使用。</p>
      </el-card>
    </el-col>
    <el-col :span="13">
      <el-card shadow="never">
        <template #header>
          <div class="heading">
            <strong>{{ preview ? '成图预览' : '模板预览' }}</strong>
            <el-button type="primary" :disabled="!preview" @click="download">
              <el-icon><IconEpDownload /></el-icon>下载高清 PNG
            </el-button>
          </div>
        </template>
        <div v-loading="rendering" class="preview">
          <slot name="preview" />
        </div>
        <el-alert v-if="renderError" type="error" :title="renderError" :closable="false" />
        <p v-else class="caption">1254 × 1254 px · 点击图片放大{{ preview ? ' · 二维码内容比对一致' : '' }}</p>
      </el-card>
    </el-col>
  </el-row>
</template>

<script setup>
const props = defineProps({ payment: { type: Object, required: true } })
const { reading, reset, selectTemplate, preview, download, rendering, renderError } = props.payment
</script>

<style scoped src="./payment-layout.css"></style>
<style scoped>
.payment-tool {
  row-gap: 20px;
}
.payment-tool > .el-col:first-child {
  padding-right: 10px;
}

.payment-tool > .el-col + .el-col {
  padding-left: 10px;
}
</style>
