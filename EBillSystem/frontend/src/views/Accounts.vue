<template>
  <div class="accounts-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>支付账户管理</span>
          <el-button type="primary" @click="handleAddAccount">
            <el-icon><Plus /></el-icon>
            添加账户
          </el-button>
        </div>
      </template>

      <div v-if="accounts.length === 0" class="empty-state">
        <el-empty description="暂无支付账户，请添加"></el-empty>
      </div>

      <div v-else class="accounts-grid">
        <div v-for="account in accounts" :key="account.id" class="account-card" :class="{ 'is-default': account.is_default }">
          <div class="account-type">
            <el-icon v-if="account.type === 'bank_card'" :size="32"><CreditCard /></el-icon>
            <el-icon v-else-if="account.type === 'wechat'" :size="32"><ChatDotRound /></el-icon>
            <el-icon v-else :size="32"><Promotion /></el-icon>
          </div>
          <div class="account-info">
            <div class="account-name">{{ getAccountTypeName(account.type) }}</div>
            <div class="account-detail">{{ getAccountDisplay(account) }}</div>
          </div>
          <el-tag v-if="account.is_default" type="success" size="small">默认</el-tag>
          <div class="account-actions">
            <el-button 
              v-if="!account.is_default" 
              type="primary" 
              size="small" 
              @click="handleSetDefault(account)">
              设为默认
            </el-button>
            <el-button type="danger" size="small" @click="handleDelete(account)">删除</el-button>
          </div>
        </div>
      </div>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="500px">
      <el-form :model="accountForm" label-width="100px">
        <el-form-item label="账户类型">
          <el-radio-group v-model="accountForm.type">
            <el-radio value="bank_card">银行卡</el-radio>
            <el-radio value="wechat">微信支付</el-radio>
            <el-radio value="alipay">支付宝</el-radio>
          </el-radio-group>
        </el-form-item>

        <template v-if="accountForm.type === 'bank_card'">
          <el-form-item label="持卡人">
            <el-input v-model="accountForm.holder" placeholder="请输入持卡人姓名" />
          </el-form-item>
          <el-form-item label="卡号">
            <el-input v-model="accountForm.cardNumber" placeholder="请输入银行卡号" />
          </el-form-item>
          <el-form-item label="银行名称">
            <el-input v-model="accountForm.bankName" placeholder="请输入银行名称" />
          </el-form-item>
        </template>

        <template v-else-if="accountForm.type === 'wechat'">
          <el-form-item label="微信号">
            <el-input v-model="accountForm.wechatId" placeholder="请输入微信号" />
          </el-form-item>
          <el-form-item label="真实姓名">
            <el-input v-model="accountForm.realName" placeholder="请输入真实姓名" />
          </el-form-item>
        </template>

        <template v-else-if="accountForm.type === 'alipay'">
          <el-form-item label="支付宝账号">
            <el-input v-model="accountForm.alipayId" placeholder="请输入支付宝账号" />
          </el-form-item>
          <el-form-item label="真实姓名">
            <el-input v-model="accountForm.realName" placeholder="请输入真实姓名" />
          </el-form-item>
        </template>

        <el-form-item label="设为默认">
          <el-switch v-model="accountForm.is_default" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitLoading">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, CreditCard, ChatDotRound, Promotion } from '@element-plus/icons-vue';
import request from '@/utils/request';

const accounts = ref([]);
const dialogVisible = ref(false);
const submitLoading = ref(false);
const accountForm = ref({
  type: 'bank_card',
  holder: '',
  cardNumber: '',
  bankName: '',
  wechatId: '',
  alipayId: '',
  realName: '',
  is_default: false
});

const dialogTitle = ref('添加支付账户');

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

const fetchAccounts = async () => {
  try {
    const res = await request.get('/accounts');
    accounts.value = res.accounts;
  } catch (error) {
    console.error(error);
  }
};

const handleAddAccount = () => {
  accountForm.value = {
    type: 'bank_card',
    holder: '',
    cardNumber: '',
    bankName: '',
    wechatId: '',
    alipayId: '',
    realName: '',
    is_default: accounts.value.length === 0
  };
  dialogTitle.value = '添加支付账户';
  dialogVisible.value = true;
};

const buildAccountInfo = () => {
  const form = accountForm.value;
  if (form.type === 'bank_card') {
    return { holder: form.holder, cardNumber: form.cardNumber, bankName: form.bankName };
  } else if (form.type === 'wechat') {
    return { wechatId: form.wechatId, realName: form.realName };
  } else {
    return { alipayId: form.alipayId, realName: form.realName };
  }
};

const handleSubmit = async () => {
  try {
    submitLoading.value = true;
    await request.post('/accounts', {
      type: accountForm.value.type,
      account_info: buildAccountInfo(),
      is_default: accountForm.value.is_default
    });
    ElMessage.success('账户添加成功');
    dialogVisible.value = false;
    fetchAccounts();
  } catch (error) {
    console.error(error);
  } finally {
    submitLoading.value = false;
  }
};

const handleSetDefault = async (account) => {
  try {
    await request.put(`/accounts/${account.id}/default`);
    ElMessage.success('设置默认账户成功');
    fetchAccounts();
  } catch (error) {
    console.error(error);
  }
};

const handleDelete = async (account) => {
  try {
    await ElMessageBox.confirm(`确定要删除该${getAccountTypeName(account.type)}吗？`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    });
    await request.delete(`/accounts/${account.id}`);
    ElMessage.success('删除成功');
    fetchAccounts();
  } catch (error) {
    if (error !== 'cancel') {
      console.error(error);
    }
  }
};

onMounted(() => {
  fetchAccounts();
});
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.empty-state {
  padding: 60px 0;
}

.accounts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 20px;
}

.account-card {
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 24px;
  background: white;
  transition: all 0.3s;
  position: relative;
}

.account-card.is-default {
  border-color: #67c23a;
  background: linear-gradient(135deg, #f0f9ff 0%, #f0fff4 100%);
}

.account-card:hover {
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
}

.account-type {
  color: #409eff;
  margin-bottom: 16px;
}

.account-info {
  flex: 1;
}

.account-name {
  font-size: 18px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 8px;
}

.account-detail {
  color: #909399;
  font-size: 14px;
}

.account-actions {
  display: flex;
  gap: 8px;
  margin-top: 16px;
}
</style>
