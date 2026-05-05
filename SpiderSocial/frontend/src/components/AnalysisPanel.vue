<template>
  <div class="analysis-panel">
    <el-card title="单条情感分析" shadow="hover">
      <el-form :model="singleForm" label-width="80px">
        <el-form-item label="输入文本">
          <el-input type="textarea" v-model="singleForm.text" placeholder="请输入要分析的文本" rows="3" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="analyzeSingle">分析</el-button>
        </el-form-item>
      </el-form>
      
      <div v-if="singleResult" class="result-card">
        <el-card :title="`分析结果: ${singleResult.sentiment_label}`" :body-style="{ padding: '10px' }">
          <div class="result-item">
            <span>情感得分:</span>
            <span :class="singleResult.sentiment_score > 0 ? 'positive' : singleResult.sentiment_score < 0 ? 'negative' : 'neutral'">
              {{ singleResult.sentiment_score.toFixed(4) }}
            </span>
          </div>
          <div class="result-item">
            <span>正面概率:</span>
            <span>{{ (singleResult.positive_prob * 100).toFixed(2) }}%</span>
          </div>
          <div class="result-item">
            <span>负面概率:</span>
            <span>{{ (singleResult.negative_prob * 100).toFixed(2) }}%</span>
          </div>
          <div class="result-item">
            <span>中性概率:</span>
            <span>{{ (singleResult.neutral_prob * 100).toFixed(2) }}%</span>
          </div>
        </el-card>
      </div>
    </el-card>
    
    <el-card title="批量情感分析" shadow="hover" style="margin-top: 20px;">
      <el-form :model="batchForm" label-width="80px">
        <el-form-item label="输入文本(每行一条)">
          <el-input type="textarea" v-model="batchForm.texts" placeholder="请输入要分析的文本，每行一条" rows="5" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="analyzeBatch">批量分析</el-button>
        </el-form-item>
      </el-form>
      
      <el-table v-if="batchResults.length" :data="batchResults" border style="margin-top: 20px;">
        <el-table-column prop="text" label="文本" />
        <el-table-column prop="sentiment_label" label="情感标签">
          <template #default="scope">
            <el-tag :type="scope.row.sentiment_label === 'positive' ? 'success' : scope.row.sentiment_label === 'negative' ? 'danger' : 'info'">
              {{ scope.row.sentiment_label === 'positive' ? '正面' : scope.row.sentiment_label === 'negative' ? '负面' : '中性' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="sentiment_score" label="情感得分" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import axios from 'axios'

const singleForm = reactive({
  text: ''
})

const batchForm = reactive({
  texts: ''
})

const singleResult = ref(null)
const batchResults = ref([])

const analyzeSingle = async () => {
  if (!singleForm.text) return
  
  try {
    const response = await axios.post('/api/sentiment/analyze', { text: singleForm.text })
    singleResult.value = response.data
  } catch (error) {
    console.error('分析失败:', error)
  }
}

const analyzeBatch = async () => {
  if (!batchForm.texts) return
  
  const texts = batchForm.texts.split('\n').filter(t => t.trim())
  if (texts.length === 0) return
  
  try {
    const response = await axios.post('/api/sentiment/batch', { texts })
    batchResults.value = response.data
  } catch (error) {
    console.error('批量分析失败:', error)
  }
}
</script>

<style scoped>
.analysis-panel {
  max-width: 100%;
}

.result-card {
  margin-top: 20px;
}

.result-item {
  display: flex;
  justify-content: space-between;
  padding: 5px 0;
}

.positive {
  color: #67c23a;
  font-weight: bold;
}

.negative {
  color: #f56c6c;
  font-weight: bold;
}

.neutral {
  color: #909399;
}
</style>