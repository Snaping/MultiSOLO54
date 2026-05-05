<template>
  <div class="orders-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>订单管理</span>
          <div class="header-actions">
            <el-button type="primary" @click="handleCreateOrder">
              <el-icon><Plus /></el-icon>
              创建订单
            </el-button>
            <el-button type="success" @click="handleExportExcel">
              <el-icon><Download /></el-icon>
              导出 Excel
            </el-button>
          </div>
        </div>
      </template>

      <div class="filter-section">
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          value-format="YYYY-MM-DD"
          @change="fetchOrders"
        />
        <el-button @click="resetFilter">重置</el-button>
      </div>

      <el-table :data="orders" style="width: 100%" v-loading="loading" row-key="id">
        <el-table-column prop="id" label="订单ID" width="80" />
        <el-table-column prop="username" label="用户名" width="120" />
        <el-table-column prop="email" label="邮箱" width="200" />
        <el-table-column prop="total_amount" label="订单总额" width="120">
          <template #default="{ row }">
            <span style="font-weight: bold; color: #409eff">¥{{ row.total_amount.toFixed(2) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="订单状态" width="120">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180" />
        <el-table-column label="操作" width="350" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" @click="handleViewDetail(row)">查看</el-button>
            <el-button 
              v-if="row.status === 'pending'" 
              type="success" 
              size="small" 
              @click="handlePay(row)">
              支付
            </el-button>
            <el-button type="warning" size="small" @click="handleUpdateStatus(row)">状态</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="detailDialogVisible" title="订单详情" width="800px">
      <div v-if="currentOrder" class="order-detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="订单ID">{{ currentOrder.id }}</el-descriptions-item>
          <el-descriptions-item label="用户名">{{ currentOrder.username }}</el-descriptions-item>
          <el-descriptions-item label="邮箱">{{ currentOrder.email }}</el-descriptions-item>
          <el-descriptions-item label="订单状态">
            <el-tag :type="getStatusType(currentOrder.status)">
              {{ getStatusText(currentOrder.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="订单总额">
            <span style="font-weight: bold; color: #409eff; font-size: 18px">¥{{ currentOrder.total_amount.toFixed(2) }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ currentOrder.created_at }}</el-descriptions-item>
        </el-descriptions>

        <el-divider content-position="left">商品明细</el-divider>
        <el-table :data="currentOrderItems" style="width: 100%">
          <el-table-column prop="product_id" label="商品ID" width="100" />
          <el-table-column prop="price" label="单价" width="120">
            <template #default="{ row }">¥{{ row.price.toFixed(2) }}</template>
          </el-table-column>
          <el-table-column prop="quantity" label="数量" width="100" />
          <el-table-column label="小计" width="120">
            <template #default="{ row }">¥{{ (row.price * row.quantity).toFixed(2) }}</template>
          </el-table-column>
        </el-table>
      </div>
    </el-dialog>

    <el-dialog v-model="createDialogVisible" title="创建订单" width="600px">
      <el-form :model="orderForm" label-width="100px">
        <el-form-item label="选择商品">
          <el-table
            ref="productTableRef"
            :data="products"
            @selection-change="handleSelectionChange"
            style="width: 100%"
            max-height="300"
          >
            <el-table-column type="selection" width="55" />
            <el-table-column prop="name" label="商品名称" />
            <el-table-column prop="category" label="分类" width="100" />
            <el-table-column prop="price" label="价格" width="100">
              <template #default="{ row }">¥{{ row.price.toFixed(2) }}</template>
            </el-table-column>
            <el-table-column prop="stock" label="库存" width="80" />
            <el-table-column label="购买数量" width="150">
              <template #default="{ row }">
                <el-input-number
                  v-model="row.selectedQuantity"
                  :min="1"
                  :max="row.stock"
                  size="small"
                  :disabled="!selectedProducts.some(p => p.id === row.id)"
                />
              </template>
            </el-table-column>
          </el-table>
        </el-form-item>
        <el-form-item label="订单总额">
          <span style="font-size: 20px; font-weight: bold; color: #409eff">¥{{ calculateTotal().toFixed(2) }}</span>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitOrder" :loading="submitLoading">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="statusDialogVisible" title="更新订单状态" width="400px">
      <el-form :model="statusForm" label-width="100px">
        <el-form-item label="订单状态">
          <el-select v-model="statusForm.status" placeholder="选择状态">
            <el-option label="待支付" value="pending" />
            <el-option label="已支付" value="paid" />
            <el-option label="已发货" value="shipped" />
            <el-option label="已送达" value="delivered" />
            <el-option label="已取消" value="cancelled" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="statusDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitStatus" :loading="statusLoading">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="payDialogVisible" title="订单支付" width="500px" :close-on-click-modal="false">
      <div v-if="currentOrder" class="pay-container">
        <div class="pay-summary">
          <div class="pay-label">订单金额</div>
          <div class="pay-amount">¥{{ currentOrder.total_amount.toFixed(2) }}</div>
        </div>

        <el-divider>选择支付方式</el-divider>

        <el-radio-group v-model="payForm.payment_method" class="pay-methods">
          <el-radio value="bank_card">
            <div class="method-option">
              <el-icon><CreditCard /></el-icon>
              <span>银行卡</span>
            </div>
          </el-radio>
          <el-radio value="wechat">
            <div class="method-option">
              <el-icon><ChatDotRound /></el-icon>
              <span>微信支付</span>
            </div>
          </el-radio>
          <el-radio value="alipay">
            <div class="method-option">
              <el-icon><Promotion /></el-icon>
              <span>支付宝</span>
            </div>
          </el-radio>
        </el-radio-group>

        <el-divider v-if="payAccounts.length > 0">选择支付账户</el-divider>
        <div v-if="payAccounts.length > 0" class="pay-accounts">
          <el-radio-group v-model="payForm.account_id">
            <div v-for="account in filteredPayAccounts" :key="account.id" class="account-option">
              <el-radio :label="account.id">
                <span>{{ getAccountTypeName(account.type) }} - {{ getAccountDisplay(account) }}</span>
                <el-tag v-if="account.is_default" type="success" size="small">默认</el-tag>
              </el-radio>
            </div>
          </el-radio-group>
        </div>
        <el-button v-else type="primary" text @click="$router.push('/accounts')">
          前往绑定支付账户 →
        </el-button>

        <div v-if="payProcessing" class="pay-processing">
          <el-icon class="is-loading"><Loading /></el-icon>
          <span>正在处理支付...</span>
        </div>

        <div v-if="paySuccess" class="pay-success">
          <el-icon color="#67c23a"><SuccessFilled /></el-icon>
          <span>支付成功！</span>
        </div>
      </div>

      <template #footer>
        <el-button @click="closePayDialog" :disabled="payProcessing">取消</el-button>
        <el-button 
          type="primary" 
          @click="handleSubmitPay" 
          :loading="payProcessing"
          :disabled="paySuccess">
          {{ paySuccess ? '支付完成' : '立即支付' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, Download, CreditCard, ChatDotRound, Promotion, Loading, SuccessFilled } from '@element-plus/icons-vue'
import request from '@/utils/request'
import { useUserStore } from '@/stores/user'

const orders = ref([])
const orderItems = ref([])
const loading = ref(false)
const dateRange = ref(null)

const detailDialogVisible = ref(false)
const currentOrder = ref(null)
const currentOrderItems = ref([])

const createDialogVisible = ref(false)
const products = ref([])
const selectedProducts = ref([])
const productTableRef = ref(null)
const submitLoading = ref(false)

const statusDialogVisible = ref(false)
const statusForm = ref({ status: '' })
const statusLoading = ref(false)
const currentOrderId = ref(null)

const payDialogVisible = ref(false)
const payForm = ref({ payment_method: 'alipay', account_id: null })
const payAccounts = ref([])
const payProcessing = ref(false)
const paySuccess = ref(false)

const userStore = useUserStore()

const getStatusType = (status) => {
  const typeMap = {
    pending: 'warning',
    paid: 'primary',
    shipped: 'info',
    delivered: 'success',
    cancelled: 'danger'
  }
  return typeMap[status] || 'info'
}

const getStatusText = (status) => {
  const textMap = {
    pending: '待支付',
    paid: '已支付',
    shipped: '已发货',
    delivered: '已送达',
    cancelled: '已取消'
  }
  return textMap[status] || status
}

const getAccountTypeName = (type) => {
  const map = {
    bank_card: '银行卡',
    wechat: '微信支付',
    alipay: '支付宝'
  };
  return map[type] || type;
};

const getAccountDisplay = (account) => {
  const info = account.account_info;
  if (account.type === 'bank_card') {
    return `${info.bankName || ''} ${(info.cardNumber || '').slice(-4).padStart((info.cardNumber || '').length, '*')}`;
  } else if (account.type === 'wechat') {
    return `微信号: ${info.wechatId || ''}`;
  } else {
    return `支付宝: ${info.alipayId || ''}`;
  }
};

const filteredPayAccounts = computed(() => {
  return payAccounts.value.filter(a => a.type === payForm.value.payment_method);
});

const fetchPayAccounts = async () => {
  try {
    const res = await request.get('/accounts');
    payAccounts.value = res.accounts;
    if (res.accounts.length > 0) {
      const defaultAccount = res.accounts.find(a => a.is_default) || res.accounts[0];
      payForm.value.account_id = defaultAccount.id;
      payForm.value.payment_method = defaultAccount.type;
    }
  } catch (error) {
    console.error(error);
  }
};

const handlePay = (row) => {
  currentOrder.value = row;
  payForm.value = { payment_method: 'alipay', account_id: null };
  payProcessing.value = false;
  paySuccess.value = false;
  fetchPayAccounts();
  payDialogVisible.value = true;
};

const closePayDialog = () => {
  if (paySuccess) {
    fetchOrders();
  }
  payDialogVisible.value = false;
};

const handleSubmitPay = async () => {
  try {
    payProcessing.value = true;
    await request.post('/payments', {
      order_id: currentOrder.value.id,
      payment_method: payForm.value.payment_method,
      account_id: payForm.value.account_id
    });
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    paySuccess.value = true;
    payProcessing.value = false;
    ElMessage.success('支付成功！');
    
    setTimeout(() => {
      fetchOrders();
      payDialogVisible.value = false;
    }, 1500);
  } catch (error) {
    payProcessing.value = false;
    console.error(error);
  }
};

const fetchOrders = async () => {
  try {
    loading.value = true
    const params = {}
    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dateRange.value[0]
      params.endDate = dateRange.value[1]
    }
    const res = await request.get('/orders', { params })
    orders.value = res.orders
    orderItems.value = res.orderItems
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

const fetchProducts = async () => {
  try {
    const res = await request.get('/products')
    products.value = res.products.map(p => ({ ...p, selectedQuantity: 1 }))
  } catch (error) {
    console.error(error)
  }
}

const resetFilter = () => {
  dateRange.value = null
  fetchOrders()
}

const handleViewDetail = (row) => {
  currentOrder.value = row
  currentOrderItems.value = orderItems.value.filter(item => item.order_id === row.id)
  detailDialogVisible.value = true
}

const handleCreateOrder = () => {
  fetchProducts()
  createDialogVisible.value = true
}

const handleSelectionChange = (selection) => {
  selectedProducts.value = selection
}

const calculateTotal = () => {
  return selectedProducts.value.reduce((total, product) => {
    return total + (product.price * (product.selectedQuantity || 1))
  }, 0)
}

const handleSubmitOrder = async () => {
  if (selectedProducts.value.length === 0) {
    ElMessage.warning('请选择至少一个商品')
    return
  }

  const items = selectedProducts.value.map(product => ({
    productId: product.id,
    quantity: product.selectedQuantity || 1
  }))

  try {
    submitLoading.value = true
    await request.post('/orders', { items, userId: userStore.user.id })
    ElMessage.success('订单创建成功')
    createDialogVisible.value = false
    fetchOrders()
    if (productTableRef.value) {
      productTableRef.value.clearSelection()
    }
  } catch (error) {
    console.error(error)
  } finally {
    submitLoading.value = false
  }
}

const handleUpdateStatus = (row) => {
  currentOrderId.value = row.id
  statusForm.value = { status: row.status }
  statusDialogVisible.value = true
}

const handleSubmitStatus = async () => {
  try {
    statusLoading.value = true
    await request.put(`/orders/${currentOrderId.value}/status`, statusForm.value)
    ElMessage.success('订单状态更新成功')
    statusDialogVisible.value = false
    fetchOrders()
  } catch (error) {
    console.error(error)
  } finally {
    statusLoading.value = false
  }
}

const handleExportExcel = async () => {
  try {
    const params = {}
    if (dateRange.value && dateRange.value.length === 2) {
      params.startDate = dateRange.value[0]
      params.endDate = dateRange.value[1]
    }

    const token = localStorage.getItem('token')
    let url = 'http://localhost:3000/api/orders/export/excel'
    
    if (Object.keys(params).length > 0) {
      const searchParams = new URLSearchParams(params)
      url += '?' + searchParams.toString()
    }

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })

    if (!response.ok) {
      throw new Error('导出失败')
    }

    const blob = await response.blob()
    const downloadUrl = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = `orders_${Date.now()}.xlsx`
    link.click()
    window.URL.revokeObjectURL(downloadUrl)
    ElMessage.success('Excel 导出成功')
  } catch (error) {
    console.error(error)
    ElMessage.error('Excel 导出失败')
  }
}

onMounted(() => {
  fetchOrders()
})
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.filter-section {
  display: flex;
  gap: 15px;
  margin-bottom: 20px;
}

.order-detail {
  padding: 10px 0;
}

.pay-container {
  padding: 10px 0;
}

.pay-summary {
  text-align: center;
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  color: white;
  margin-bottom: 20px;
}

.pay-label {
  font-size: 14px;
  opacity: 0.9;
  margin-bottom: 8px;
}

.pay-amount {
  font-size: 32px;
  font-weight: bold;
}

.pay-methods {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 20px;
}

.method-option {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 16px;
  padding: 8px 0;
}

.pay-accounts {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.account-option {
  padding: 12px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

.pay-processing, .pay-success {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 20px;
  background: #f5f7fa;
  border-radius: 8px;
  margin-top: 20px;
}
</style>
