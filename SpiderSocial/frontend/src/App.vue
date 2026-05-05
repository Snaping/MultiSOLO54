<template>
  <div class="app-container">
    <el-container>
      <el-header class="header">
        <h1>社交媒体情感分析系统</h1>
      </el-header>
      <el-container>
        <el-aside width="200px" class="aside">
          <el-menu :default-active="activeMenu" mode="vertical" @select="handleMenuSelect">
            <el-menu-item index="crawler">数据采集</el-menu-item>
            <el-menu-item index="analysis">情感分析</el-menu-item>
            <el-menu-item index="visualization">可视化</el-menu-item>
          </el-menu>
        </el-aside>
        <el-main class="main">
          <CrawlerPanel v-if="activeMenu === 'crawler'" />
          <AnalysisPanel v-else-if="activeMenu === 'analysis'" />
          <VisualizationPanel v-else-if="activeMenu === 'visualization'" />
        </el-main>
      </el-container>
    </el-container>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import CrawlerPanel from './components/CrawlerPanel.vue'
import AnalysisPanel from './components/AnalysisPanel.vue'
import VisualizationPanel from './components/VisualizationPanel.vue'

const activeMenu = ref('visualization')

const handleMenuSelect = (index) => {
  activeMenu.value = index
}
</script>

<style>
.app-container {
  min-height: 100vh;
}

.header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  text-align: center;
  line-height: 60px;
}

.header h1 {
  margin: 0;
  font-size: 20px;
}

.aside {
  background: #f5f5f5;
}

.main {
  padding: 20px;
}
</style>