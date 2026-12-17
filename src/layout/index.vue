<template>
  <el-container class="layout-wrapper">
    <!-- 全局头部 -->
    <el-header class="app-header">
      <div class="header-inner">
        <template v-if="isMobile">
          <el-button aria-label="打开导航菜单" class="mobile-menu-trigger" text @click="mobileMenuVisible = true">
            <el-icon :size="20">
              <IconEpMenu />
            </el-icon>
          </el-button>
          <router-link class="mobile-header-title" to="/home">{{ mobileHeaderTitle }}</router-link>
        </template>

        <template v-else>
          <router-link class="logo" to="/home">DevOpsKit</router-link>
          <el-menu
            :default-active="route.path"
            :ellipsis="true"
            class="header-menu"
            mode="horizontal"
            @select="handleSelect"
          >
            <el-menu-item index="/home">首页</el-menu-item>
            <el-sub-menu v-for="category in menuCategories" :key="category.id" :index="category.menuKey">
              <template #title>{{ category.name }}</template>
              <el-menu-item v-for="tool in category.tools" :key="tool.id" :index="tool.route">
                {{ tool.menuTitle || tool.name }}
              </el-menu-item>
            </el-sub-menu>
          </el-menu>
        </template>

        <div class="header-actions">
          <el-tooltip :content="themeTooltip" placement="bottom">
            <el-switch
              :aria-label="themeTooltip"
              :before-change="() => false"
              :model-value="isDark"
              class="theme-switch"
              inline-prompt
              @click="toggleTheme"
            >
              <template #active-action>
                <IconEpMoon />
              </template>
              <template #inactive-action>
                <IconEpSunny />
              </template>
            </el-switch>
          </el-tooltip>
        </div>
      </div>
    </el-header>

    <!-- 移动端抽屉导航 -->
    <el-drawer
      v-model="mobileMenuVisible"
      :append-to-body="false"
      class="mobile-nav-drawer"
      direction="ltr"
      size="min(280px, 82vw)"
      title="DevOpsKit"
    >
      <el-scrollbar class="mobile-drawer-scrollbar">
        <el-menu :default-active="route.path" class="mobile-nav-menu" @select="handleMobileSelect">
          <el-menu-item index="/home">首页</el-menu-item>
          <el-sub-menu v-for="category in menuCategories" :key="category.id" :index="category.menuKey">
            <template #title>{{ category.name }}</template>
            <el-menu-item v-for="tool in category.tools" :key="tool.id" :index="tool.route">
              {{ tool.menuTitle || tool.name }}
            </el-menu-item>
          </el-sub-menu>
        </el-menu>
      </el-scrollbar>
    </el-drawer>

    <!-- 中间主要内容区域（路由页面） -->
    <el-main ref="mainRef" class="app-main" style="--el-main-padding: 0">
      <router-view v-slot="{ Component }">
        <transition mode="out-in" name="fade" @after-leave="resetMainScroll">
          <component :is="Component" />
        </transition>
      </router-view>
    </el-main>

    <!-- 全局底部：极简风格 -->
    <el-footer class="app-footer">
      <div class="footer-inner">
        <span>© {{ new Date().getFullYear() }} DevOpsKit</span>
        <span class="divider">/</span>
        <a class="footer-link" href="https://github.com/Xueyu334/DevOpsKit" rel="noopener noreferrer" target="_blank">
          GitHub
        </a>
        <span class="divider">/</span>
        <a
          class="footer-link"
          href="https://github.com/Xueyu334/DevOpsKit/blob/main/LICENSE"
          rel="noopener noreferrer"
          target="_blank"
        >
          许可证
        </a>
        <span class="divider">/</span>
        <a
          class="footer-link"
          href="https://github.com/Xueyu334/DevOpsKit/issues"
          rel="noopener noreferrer"
          target="_blank"
        >
          问题反馈
        </a>
      </div>
    </el-footer>
  </el-container>
</template>

<script setup>
import { toolCategories } from '../config/tool-categories'

const router = useRouter()
const route = useRoute()
const mainRef = ref(null)
const isMobile = useMediaQuery('(max-width: 767px)')
const mobileMenuVisible = ref(false)

const isDark = useDark({
  selector: 'html',
  attribute: 'class',
  valueDark: 'dark',
  valueLight: 'light',
  storageKey: 'devopskit-color-mode'
})
const themeTooltip = computed(() => (isDark.value ? '切换为浅色模式' : '切换为深色模式'))
const mobileHeaderTitle = computed(() => (route.path === '/home' ? 'DevOpsKit' : route.meta.title || 'DevOpsKit'))
let themeTransitionInProgress = false

const toggleTheme = event => {
  if (themeTransitionInProgress) return

  const isAppearanceTransition =
    document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!isAppearanceTransition || !event) {
    isDark.value = !isDark.value
    return
  }

  let x = event.clientX
  let y = event.clientY
  if (x === 0 && y === 0) {
    const rect = event.currentTarget?.getBoundingClientRect?.()
    x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2
    y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2
  }
  const maxDistance = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  const rootStyle = document.documentElement.style
  rootStyle.setProperty('--theme-transition-x', `${x}px`)
  rootStyle.setProperty('--theme-transition-y', `${y}px`)
  rootStyle.setProperty('--theme-transition-radius', `${maxDistance}px`)

  themeTransitionInProgress = true
  const transition = document.startViewTransition(async () => {
    isDark.value = !isDark.value
    await nextTick()

    // 确保 View Transition 捕获新快照前，html 的 dark/light 类已同步更新。
    // 某些响应式更新时序下，仅等待 nextTick 仍可能晚于快照捕获时机。
    document.documentElement.classList.toggle('dark', isDark.value)
    document.documentElement.classList.toggle('light', !isDark.value)
  })

  const finishTransition = () => {
    themeTransitionInProgress = false
  }
  transition.finished.then(finishTransition, finishTransition)
}

const menuCategories = computed(() =>
  toolCategories
    .map(category => ({
      ...category,
      tools: category.tools.filter(tool => tool.route)
    }))
    .filter(category => category.tools.length > 0)
)

const handleSelect = key => {
  router.push(key)
}

const handleMobileSelect = key => {
  mobileMenuVisible.value = false
  router.push(key)
}

const resetMainScroll = () => {
  const el = mainRef.value?.$el ?? mainRef.value
  if (el) el.scrollTop = 0
}

watch(isMobile, mobile => {
  if (!mobile) mobileMenuVisible.value = false
})

watch(
  () => route.fullPath,
  () => {
    mobileMenuVisible.value = false
  }
)
</script>

<style scoped>
.layout-wrapper {
  height: 100vh;
  height: 100dvh;
  width: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background-color: var(--el-bg-color-page);
}

.app-main {
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.app-header {
  padding: 0 24px;
  border-bottom: 1px solid var(--el-border-color-light);
  background-color: var(--el-bg-color);
}

.header-inner {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 100%;
}

.logo {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  font-size: 22px;
  font-weight: bold;
  color: var(--el-color-primary);
  letter-spacing: 1px;
  text-decoration: none;
  white-space: nowrap;
  padding-right: 4px;
}

.logo:focus-visible,
.mobile-header-title:focus-visible {
  outline: 2px solid var(--el-color-primary);
  outline-offset: 2px;
  border-radius: 4px;
}

.header-menu {
  flex: 1;
  min-width: 0;
  --el-menu-horizontal-height: 58px;
  border-bottom: none;
  background-color: transparent;
}

.header-menu :deep(.el-menu-item),
.header-menu :deep(.el-sub-menu__title) {
  height: var(--el-menu-horizontal-height);
  line-height: var(--el-menu-horizontal-height);
}

.header-actions {
  flex-shrink: 0;
  margin-left: auto;
  text-align: right;
}

.mobile-menu-trigger {
  flex-shrink: 0;
  padding: 6px;
  margin-left: -6px;
}

.mobile-header-title {
  flex: 1;
  min-width: 0;
  text-align: center;
  font-size: 16px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  text-decoration: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.mobile-drawer-scrollbar {
  height: 100%;
}

.mobile-nav-menu {
  border-right: none;
}

:deep(.mobile-nav-drawer .el-drawer__body) {
  padding: 0;
}

.theme-switch {
  --el-switch-on-color: var(--el-color-primary);
  --el-switch-off-color: var(--el-border-color-dark);
}

.theme-switch :deep(.el-switch__action) {
  font-size: 14px;
}

.app-footer {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 30px !important;
  border-top: 1px solid var(--el-border-color-lighter);
  background-color: var(--el-bg-color);
  color: var(--el-text-color-placeholder);
  font-size: 11px;
}

.footer-inner {
  display: flex;
  align-items: center;
  gap: 12px;
}

.footer-link {
  color: var(--el-text-color-secondary);
  text-decoration: none;
  transition: color 0.2s ease;
}

.footer-link:hover {
  color: var(--el-color-primary);
}

.divider {
  color: var(--el-border-color);
  font-style: normal;
}

/* 简单的路由切换动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

@media (max-width: 767px) {
  .app-header {
    padding: 0 12px;
  }

  .footer-inner {
    gap: 8px;
    white-space: nowrap;
  }
}
</style>
