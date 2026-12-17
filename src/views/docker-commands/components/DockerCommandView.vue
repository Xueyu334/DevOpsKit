<script setup>
import DockerCommandCatalog from './DockerCommandCatalog.vue'
import { dockerCommandSections } from '../docker-commands'

const sectionCount = computed(() => dockerCommandSections.length)
const commandCount = computed(() =>
  dockerCommandSections.reduce((total, section) => total + section.commands.length, 0)
)
</script>

<template>
  <div class="docker-command-view">
    <el-card class="hero-card" shadow="never">
      <div class="hero-card__content">
        <div class="hero-card__copy">
          <h1 class="hero-card__title">Docker 命令大全备查</h1>
          <p class="hero-card__desc">
            覆盖镜像、容器、网络、数据卷、系统和 Docker Compose，支持搜索、高亮、复制与详情展开。
          </p>
        </div>
        <div class="hero-card__metrics">
          <div class="metric-card">
            <span class="metric-card__label">分类</span>
            <strong class="metric-card__value">{{ sectionCount }}</strong>
          </div>
          <div class="metric-card">
            <span class="metric-card__label">命令</span>
            <strong class="metric-card__value">{{ commandCount }}</strong>
          </div>
          <div class="metric-card">
            <span class="metric-card__label">范围</span>
            <strong class="metric-card__value">Docker + Compose</strong>
          </div>
        </div>
      </div>
    </el-card>
    <DockerCommandCatalog :sections="dockerCommandSections" />
  </div>
</template>

<style scoped>
.docker-command-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  gap: 14px;
  padding: 12px 20px 18px;
  box-sizing: border-box;
  overflow: hidden;
}

.hero-card {
  flex-shrink: 0;
  border: none;
  border-radius: 20px;
  background: linear-gradient(135deg, var(--el-color-primary) 0%, var(--el-color-primary-light-3) 100%);
  position: relative;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(64, 158, 255, 0.2);
}

.hero-card::before {
  content: '';
  position: absolute;
  top: -50%;
  right: -10%;
  width: 300px;
  height: 300px;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.2) 0%, transparent 70%);
  border-radius: 50%;
  pointer-events: none;
}

.docker-command-view :deep(.catalog-layout) {
  flex: 1;
  min-height: 0;
}

.hero-card__content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.hero-card__copy {
  max-width: 720px;
}

.hero-card__title {
  margin: 0 0 10px;
  color: #ffffff;
  font-size: 32px;
  font-weight: 800;
  letter-spacing: -0.02em;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.hero-card__desc {
  margin: 0;
  color: rgba(255, 255, 255, 0.9);
  font-size: 14px;
  line-height: 1.6;
}

.hero-card__metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(96px, 1fr));
  gap: 10px;
  min-width: 312px;
}

.metric-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 14px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(8px);
  transition:
    transform 0.3s ease,
    background 0.3s ease;
}

.metric-card:hover {
  transform: translateY(-2px);
  background: rgba(255, 255, 255, 0.2);
}

.metric-card__label {
  color: rgba(255, 255, 255, 0.8);
  font-size: 11px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.metric-card__value {
  color: #ffffff;
  font-size: 22px;
  font-weight: 700;
  line-height: 1;
}

:deep(.hero-card .el-card__body) {
  padding: 24px 30px;
}

@media (max-width: 991px) {
  .docker-command-view {
    height: auto;
    overflow: visible;
    padding: 10px 12px 16px;
    gap: 12px;
  }

  .hero-card__content {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .hero-card__metrics {
    width: 100%;
    min-width: 0;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
  }
}

@media (max-width: 767px) {
  .hero-card {
    border-radius: 14px;
  }

  :deep(.hero-card .el-card__body) {
    padding: 14px 16px;
  }

  .hero-card__title {
    font-size: 20px;
    margin-bottom: 6px;
  }

  .hero-card__desc {
    font-size: 12.5px;
    line-height: 1.5;
  }

  .metric-card {
    padding: 8px 10px;
    border-radius: 10px;
  }

  .metric-card__value {
    font-size: 15px;
    line-height: 1.2;
    word-break: break-word;
  }
}
</style>
