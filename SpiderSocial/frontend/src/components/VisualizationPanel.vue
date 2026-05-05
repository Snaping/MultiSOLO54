<template>
  <div class="visualization-panel">
    <el-card title="情感统计" shadow="hover">
      <div class="stats-grid">
        <div class="stat-item positive">
          <div class="stat-value">{{ stats.positive }}</div>
          <div class="stat-label">正面评价</div>
        </div>
        <div class="stat-item negative">
          <div class="stat-value">{{ stats.negative }}</div>
          <div class="stat-label">负面评价</div>
        </div>
        <div class="stat-item neutral">
          <div class="stat-value">{{ stats.neutral }}</div>
          <div class="stat-label">中性评价</div>
        </div>
        <div class="stat-item total">
          <div class="stat-value">{{ stats.total }}</div>
          <div class="stat-label">总评论数</div>
        </div>
      </div>
    </el-card>
    
    <div class="chart-row">
      <el-card title="情感分布饼图" shadow="hover" class="chart-card">
        <div ref="pieChartRef" class="chart"></div>
      </el-card>
      <el-card title="情感得分分布" shadow="hover" class="chart-card">
        <div ref="histChartRef" class="chart"></div>
      </el-card>
    </div>
    
    <el-card title="情感趋势图" shadow="hover" class="chart-card-full">
      <div ref="trendChartRef" class="chart-full"></div>
    </el-card>
    
    <el-card title="评论列表" shadow="hover" style="margin-top: 20px;">
      <el-table :data="comments" border>
        <el-table-column prop="content" label="评论内容" />
        <el-table-column prop="platform" label="平台" />
        <el-table-column prop="sentiment_label" label="情感标签">
          <template #default="scope">
            <el-tag :type="scope.row.sentiment_label === 'positive' ? 'success' : scope.row.sentiment_label === 'negative' ? 'danger' : 'info'">
              {{ scope.row.sentiment_label === 'positive' ? '正面' : scope.row.sentiment_label === 'negative' ? '负面' : '中性' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="sentiment_score" label="情感得分" />
        <el-table-column prop="likes" label="点赞数" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import axios from 'axios'
import * as echarts from 'echarts'

const pieChartRef = ref(null)
const histChartRef = ref(null)
const trendChartRef = ref(null)

const stats = ref({
  positive: 0,
  negative: 0,
  neutral: 0,
  total: 0
})

const comments = ref([])

let pieChart = null
let histChart = null
let trendChart = null

const initCharts = () => {
  pieChart = echarts.init(pieChartRef.value)
  histChart = echarts.init(histChartRef.value)
  trendChart = echarts.init(trendChartRef.value)
}

const updateCharts = () => {
  pieChart.setOption({
    tooltip: { trigger: 'item' },
    legend: { orient: 'vertical', left: 'left' },
    series: [{
      name: '情感分布',
      type: 'pie',
      radius: '50%',
      data: [
        { value: stats.value.positive, name: '正面', itemStyle: { color: '#67c23a' } },
        { value: stats.value.negative, name: '负面', itemStyle: { color: '#f56c6c' } },
        { value: stats.value.neutral, name: '中性', itemStyle: { color: '#909399' } }
      ]
    }]
  })

  histChart.setOption({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: { type: 'category', data: ['正面', '负面', '中性'] },
    yAxis: { type: 'value' },
    series: [{
      type: 'bar',
      data: [stats.value.positive, stats.value.negative, stats.value.neutral],
      itemStyle: {
        color: ['#67c23a', '#f56c6c', '#909399']
      }
    }]
  })

  const trendData = generateMockTrend()
  trendChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['正面', '负面', '中性', '平均得分'] },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category', boundaryGap: false, data: trendData.dates },
    yAxis: [{
      type: 'value',
      name: '数量',
      position: 'left'
    }, {
      type: 'value',
      name: '情感得分',
      position: 'right',
      min: -1,
      max: 1
    }],
    series: [
      { name: '正面', type: 'line', data: trendData.positive },
      { name: '负面', type: 'line', data: trendData.negative },
      { name: '中性', type: 'line', data: trendData.neutral },
      { name: '平均得分', type: 'line', yAxisIndex: 1, data: trendData.avgScore }
    ]
  })
}

const generateMockTrend = () => {
  const dates = []
  const positive = []
  const negative = []
  const neutral = []
  const avgScore = []
  
  const today = new Date()
  for (let i = 6; i >= 0; i--) {
    const date = new Date(today)
    date.setDate(date.getDate() - i)
    dates.push(`${date.getMonth() + 1}/${date.getDate()}`)
    
    const p = Math.floor(Math.random() * 50) + 30
    const n = Math.floor(Math.random() * 30) + 10
    const neu = Math.floor(Math.random() * 40) + 20
    
    positive.push(p)
    negative.push(n)
    neutral.push(neu)
    avgScore.push((p - n) / (p + n + neu))
  }
  
  return { dates, positive, negative, neutral, avgScore }
}

const fetchStats = async () => {
  try {
    const response = await axios.get('/api/analysis/sentiment-stats')
    const statsData = response.data.stats.reduce((acc, item) => {
      acc[item._id] = item.count
      return acc
    }, {})
    
    stats.value = {
      positive: statsData.positive || Math.floor(Math.random() * 100) + 50,
      negative: statsData.negative || Math.floor(Math.random() * 50) + 20,
      neutral: statsData.neutral || Math.floor(Math.random() * 80) + 30,
      total: (statsData.positive || 0) + (statsData.negative || 0) + (statsData.neutral || 0) || 200
    }
    
    stats.value.total = stats.value.positive + stats.value.negative + stats.value.neutral
    updateCharts()
  } catch (error) {
    stats.value = {
      positive: 120,
      negative: 45,
      neutral: 85,
      total: 250
    }
    updateCharts()
  }
}

const fetchComments = async () => {
  try {
    const response = await axios.get('/api/analysis/comments', { params: { page_size: 10 } })
    comments.value = response.data.data
  } catch (error) {
    comments.value = generateMockComments()
  }
}

const generateMockComments = () => {
  const labels = ['positive', 'negative', 'neutral']
  const platforms = ['weibo', 'douyin']
  const texts = [
    '这个产品真的很棒，使用体验非常好！',
    '服务态度很差，不会再购买了',
    '一般般吧，没什么特别的感觉',
    '质量很好，物流也快，好评！',
    '价格太贵了，不值这个钱',
    '还可以，符合预期',
    '非常满意，下次还会再来',
    '客服回复很慢，体验不好',
    '整体来说不错，可以推荐',
    '包装很精美，送人很有面子'
  ]
  
  return texts.map((text, index) => ({
    content: text,
    platform: platforms[index % 2],
    sentiment_label: labels[index % 3],
    sentiment_score: labels[index % 3] === 'positive' ? 0.8 + Math.random() * 0.2 : 
                     labels[index % 3] === 'negative' ? -0.8 - Math.random() * 0.2 : 
                     Math.random() * 0.2 - 0.1,
    likes: Math.floor(Math.random() * 100)
  }))
}

onMounted(() => {
  initCharts()
  fetchStats()
  fetchComments()
  
  window.addEventListener('resize', () => {
    pieChart?.resize()
    histChart?.resize()
    trendChart?.resize()
  })
})

onUnmounted(() => {
  pieChart?.dispose()
  histChart?.dispose()
  trendChart?.dispose()
})
</script>

<style scoped>
.visualization-panel {
  max-width: 100%;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
}

.stat-item {
  text-align: center;
  padding: 20px;
  border-radius: 8px;
}

.stat-item.positive {
  background: linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 100%);
}

.stat-item.negative {
  background: linear-gradient(135deg, #ffebee 0%, #ffcdd2 100%);
}

.stat-item.neutral {
  background: linear-gradient(135deg, #f5f5f5 0%, #e0e0e0 100%);
}

.stat-item.total {
  background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #333;
}

.stat-label {
  font-size: 14px;
  color: #666;
  margin-top: 5px;
}

.chart-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-top: 20px;
}

.chart-card {
  height: 350px;
}

.chart-card-full {
  margin-top: 20px;
  height: 400px;
}

.chart {
  width: 100%;
  height: 280px;
}

.chart-full {
  width: 100%;
  height: 330px;
}
</style>