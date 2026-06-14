<template>
  <div class="page-container">
    <div class="inbound-container">
      <div class="scan-section">
        <div class="section-title">
          <el-icon :size="24" color="#409eff"><Scan /></el-icon>
          <span>运单扫描入库</span>
        </div>
        
        <div class="scan-input-wrapper">
          <el-input
            v-model="waybillNo"
            placeholder="请扫描或输入运单号"
            size="large"
            ref="waybillInput"
            @keyup.enter="handleScan"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
            <template #append>
              <el-button type="primary" :loading="scanning" @click="handleScan">
                扫描入库
              </el-button>
            </template>
          </el-input>
        </div>

        <el-form :model="parcelForm" label-width="100px" class="parcel-form">
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="收件人">
                <el-input v-model="parcelForm.recipient_name" placeholder="请输入收件人姓名" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="联系电话">
                <el-input v-model="parcelForm.recipient_phone" placeholder="请输入联系电话" />
              </el-form-item>
            </el-col>
          </el-row>
          
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="快递公司">
                <el-select v-model="parcelForm.express_company" placeholder="请选择快递公司" style="width: 100%">
                  <el-option label="顺丰速运" value="顺丰速运" />
                  <el-option label="中通快递" value="中通快递" />
                  <el-option label="圆通速递" value="圆通速递" />
                  <el-option label="申通快递" value="申通快递" />
                  <el-option label="韵达快递" value="韵达快递" />
                  <el-option label="京东物流" value="京东物流" />
                  <el-option label="邮政EMS" value="邮政EMS" />
                  <el-option label="极兔速递" value="极兔速递" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="包裹尺寸">
                <el-radio-group v-model="parcelForm.size_type">
                  <el-radio value="small">小件</el-radio>
                  <el-radio value="medium">中件</el-radio>
                  <el-radio value="large">大件</el-radio>
                </el-radio-group>
              </el-form-item>
            </el-col>
          </el-row>
          
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="重量(kg)">
                <el-input-number v-model="parcelForm.weight" :min="0" :step="0.1" style="width: 100%" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="冷藏要求">
                <el-switch v-model="parcelForm.is_refrigerated" active-text="是" inactive-text="否" />
              </el-form-item>
            </el-col>
          </el-row>
          
          <el-form-item label="备注">
            <el-input v-model="parcelForm.note" type="textarea" :rows="2" placeholder="请输入备注信息" />
          </el-form-item>
        </el-form>
      </div>

      <div class="result-section">
        <div v-if="lastResult" class="result-card" :class="{ success: lastResult.success, error: !lastResult.success }">
          <div class="result-icon">
            <el-icon v-if="lastResult.success" :size="48" color="#67c23a"><CircleCheck /></el-icon>
            <el-icon v-else :size="48" color="#f56c6c"><CircleClose /></el-icon>
          </div>
          <div class="result-message">{{ lastResult.message }}</div>
          
          <div v-if="lastResult.success && lastResult.parcel" class="result-detail">
            <div class="detail-row">
              <span class="label">取件码</span>
              <span class="value pickup-code">{{ lastResult.pickupCode }}</span>
            </div>
            <div class="detail-row">
              <span class="label">柜格编号</span>
              <span class="value">{{ lastResult.locker?.locker_no }}</span>
            </div>
            <div class="detail-row">
              <span class="label">柜格位置</span>
              <span class="value">{{ lastResult.locker?.location }}</span>
            </div>
            <div class="detail-row">
              <span class="label">运单号</span>
              <span class="value">{{ lastResult.parcel?.waybill_no }}</span>
            </div>
          </div>
        </div>

        <div v-else class="placeholder">
          <el-icon :size="64" color="#c0c4cc"><Box /></el-icon>
          <p>请扫描运单号开始入库</p>
        </div>
      </div>
    </div>

    <div class="recent-section">
      <div class="section-header">
        <span class="section-title">今日入库记录</span>
        <el-button type="primary" link @click="$router.push('/parcels')">查看全部</el-button>
      </div>
      
      <el-table :data="todayParcels" style="width: 100%">
        <el-table-column prop="waybill_no" label="运单号" width="180" />
        <el-table-column prop="recipient_name" label="收件人" width="100" />
        <el-table-column prop="express_company" label="快递公司" width="120" />
        <el-table-column prop="size_type" label="尺寸" width="80">
          <template #default="{ row }">
            {{ sizeLabels[row.size_type] }}
          </template>
        </el-table-column>
        <el-table-column prop="locker_no" label="柜号" width="100" />
        <el-table-column prop="pickup_code" label="取件码" width="100" />
        <el-table-column label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="statusType[row.status] || 'info'" size="small">
              {{ statusLabels[row.status] }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="inbound_time" label="入库时间" />
      </el-table>
      
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="total"
          layout="total, prev, pager, next"
          @current-change="loadTodayParcels"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { 
  Scan, Search, Box, CircleCheck, CircleClose
} from '@element-plus/icons-vue'

const waybillNo = ref('')
const scanning = ref(false)
const waybillInput = ref<any>(null)
const lastResult = ref<any>(null)
const todayParcels = ref<any[]>([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const sizeLabels: Record<string, string> = {
  small: '小',
  medium: '中',
  large: '大'
}

const statusLabels: Record<string, string> = {
  in_station: '在站',
  picked_up: '已取走',
  returned: '已退回'
}

const statusType: Record<string, string> = {
  in_station: 'primary',
  picked_up: 'success',
  returned: 'info'
}

const parcelForm = reactive({
  recipient_name: '',
  recipient_phone: '',
  express_company: '中通快递',
  size_type: 'medium',
  weight: 0,
  is_refrigerated: false,
  note: ''
})

async function handleScan() {
  if (!waybillNo.value.trim()) {
    ElMessage.warning('请输入运单号')
    return
  }
  
  if (!parcelForm.recipient_name || !parcelForm.recipient_phone) {
    ElMessage.warning('请填写收件人信息')
    return
  }
  
  scanning.value = true
  try {
    const result = await window.api.scanInbound(waybillNo.value.trim(), parcelForm)
    lastResult.value = result
    
    if (result.success) {
      ElMessage.success('入库成功')
      waybillNo.value = ''
      
      parcelForm.recipient_name = ''
      parcelForm.recipient_phone = ''
      parcelForm.weight = 0
      parcelForm.note = ''
      
      await loadTodayParcels()
    } else {
      ElMessage.error(result.message)
    }
  } catch (error) {
    ElMessage.error('入库失败，请重试')
    lastResult.value = { success: false, message: '入库失败' }
  } finally {
    scanning.value = false
    nextTick(() => {
      waybillInput.value?.focus()
    })
  }
}

async function loadTodayParcels() {
  const today = new Date().toISOString().split('T')[0]
  const result = await window.api.getParcelList({
    page: page.value,
    pageSize: pageSize.value,
    startDate: today,
    endDate: today
  })
  todayParcels.value = result.list
  total.value = result.total
}

onMounted(async () => {
  await loadTodayParcels()
  nextTick(() => {
    waybillInput.value?.focus()
  })
})
</script>

<style scoped>
.inbound-container {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 20px;
}

.scan-section,
.result-section {
  background: #fff;
  border-radius: 8px;
  padding: 24px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.08);
}

.section-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 20px;
}

.scan-input-wrapper {
  margin-bottom: 24px;
}

.parcel-form {
  margin-top: 20px;
}

.placeholder {
  height: 100%;
  min-height: 300px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  color: #909399;
}

.result-card {
  text-align: center;
  padding: 20px 0;
}

.result-card.success {
  border: 2px solid #e1f3d8;
  border-radius: 8px;
  background: #f0f9eb;
}

.result-card.error {
  border: 2px solid #fde2e2;
  border-radius: 8px;
  background: #fef0f0;
}

.result-icon {
  margin-bottom: 12px;
}

.result-message {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 20px;
}

.result-card.success .result-message {
  color: #67c23a;
}

.result-card.error .result-message {
  color: #f56c6c;
}

.result-detail {
  text-align: left;
  padding: 0 30px;
}

.detail-row {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid #e4e7ed;
}

.detail-row:last-child {
  border-bottom: none;
}

.detail-row .label {
  color: #909399;
}

.detail-row .value {
  font-weight: 500;
  color: #303133;
}

.detail-row .pickup-code {
  font-size: 20px;
  font-weight: 700;
  color: #409eff;
  letter-spacing: 4px;
}

.recent-section {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.08);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
</style>
