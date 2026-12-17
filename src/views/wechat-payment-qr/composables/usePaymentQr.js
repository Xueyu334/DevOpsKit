import { compose, readPaymentCode, templates } from '../payment-qr'

export function usePaymentQr() {
  const uploader = ref()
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
  const downloadUrl = useObjectUrl(outputFile)
  const preview = shallowRef('')

  function selectTemplate(item) {
    selected.value = item
  }

  function reset() {
    originalFile.value = undefined
    outputFile.value = undefined
    preview.value = ''
    code.value = null
    selected.value = templates[0]
    uploadError.value = ''
    renderError.value = ''
  }

  async function upload({ raw }) {
    uploader.value?.clearFiles()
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

  // 首次识别立即合成，连续切换时只处理停留的模板。
  watch(
    [selected, code],
    ([template, source], [, previousSource], onCleanup) => {
      outputFile.value = undefined
      preview.value = ''
      renderError.value = ''
      rendering.value = !!source
      if (!source) return
      const controller = new AbortController()
      const { signal } = controller
      const delay = source === previousSource ? 150 : 0
      const timer = setTimeout(async () => {
        try {
          const composed = await compose(template, encoder.value?.querySelector('canvas'), source, signal)
          if (signal.aborted || !composed) return
          outputFile.value = new File([composed.blob], `微信收款码-${template.name}.png`, { type: 'image/png' })
          preview.value = composed.dataUrl
        } catch (error) {
          if (!signal.aborted) {
            renderError.value =
              error instanceof Error && error.name === 'Error' ? error.message : '模板加载失败，请刷新后重试'
          }
        } finally {
          if (!signal.aborted) rendering.value = false
        }
      }, delay)
      onCleanup(() => {
        clearTimeout(timer)
        controller.abort()
      })
    },
    { flush: 'post' }
  )

  function download() {
    if (!downloadUrl.value || !outputFile.value) return
    const link = document.createElement('a')
    link.href = downloadUrl.value
    link.download = outputFile.value.name
    link.click()
  }

  return {
    uploader,
    encoder,
    originalFile,
    originalUrl,
    selected,
    code,
    reading,
    rendering,
    uploadError,
    renderError,
    outputFile,
    preview,
    templates,
    selectTemplate,
    reset,
    upload,
    download
  }
}
