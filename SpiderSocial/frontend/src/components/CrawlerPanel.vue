<template>
  <div class="crawler-panel">
    <el-card title="数据采集" shadow="hover">
      <el-form :model="form" label-width="80px">
        <el-form-item label="平台">
          <el-select v-model="form.platform" placeholder="请选择平台">
            <el-option label="微博" value="weibo" />
            <el-option label="抖音" value="douyin" />
          </el-select>
        </el-form-item>
        <el-form-item label="目标URL">
          <el-input v-model="form.url" placeholder="请输入要爬取的URL" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="startCrawl">开始采集</el-button>
        </el-form-item>
      </el-form>
    </el-card>
    
    <el-card title="采集任务状态" shadow="hover" style="margin-top: 20px;">
      <el-table :data="tasks" border>
        <el-table-column prop="platform" label="平台" />
        <el-table-column prop="url" label="URL" />
        <el-table-column prop="status" label="状态">
          <template #default="scope">
            <el-tag :type="scope.row.status === 'completed' ? 'success' : scope.row.status === 'failed' ? 'danger' : 'warning'">
              {{ scope.row.status === 'completed' ? '已完成' : scope.row.status === 'failed' ? '失败' : '进行中' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="count" label="采集数量" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import axios from 'axios'

const form = reactive({
  platform: 'weibo',
  url: ''
})

const tasks = ref([])

const startCrawl = async () => {
  if (!form.url) {
    return
  }
  
  const task = {
    platform: form.platform,
    url: form.url,
    status: 'pending',
    count: 0
  }
  tasks.value.push(task)
  
  try {
    const response = await axios.post(`/api/crawler/${form.platform}`, { url: form.url })
    task.status = 'completed'
    task.count = response.data.count || 0
  } catch (error) {
    task.status = 'failed'
  }
}
</script>

<style scoped>
.crawler-panel {
  max-width: 800px;
}
</style>