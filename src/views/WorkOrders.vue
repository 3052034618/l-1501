<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">异常工单</span>
      <el-button type="primary" @click="showCreateDialog">
        <el-icon><Plus /></el-icon>
        新建工单
      </el-button>
    </div>

    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-label">全部工单</div>
        <div class="stat-value primary">{{ stats.total || 0 }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">待处理</div>
        <div class="stat-value warning">{{ stats.pending || 0 }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">处理中</div>
        <div class="stat-value info">{{ stats.handling || 0 }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">已完成</div>
        <div class="stat-value success">{{ stats.handled || 0 }}</div>
      </div>
    </div>

    <div class="filter-bar table-container">
      <el-input
        v-model="searchForm.keyword"
        placeholder="搜索工单号/标题"
        clearable
        style="width: 240px"
        @keyup.enter="search"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
      
      <el-select v-model="searchForm.status" placeholder="工单状态" clearable style="width: 140px">
        <el-option label="待处理" value="pending" />
        <el-option label="处理中" value="handling" />
        <el-option label="已处理" value="handled" />
        <el-option label="已关闭" value="closed" />
      </el-select>
      
      <el-select v-model="searchForm.orderType" placeholder="工单类型" clearable style="width: 140px">
        <el-option label="取件问题" value="pickup_issue" />
        <el-option label="包裹丢失" value="parcel_lost" />
        <el-option label="包裹损坏" value="parcel_damaged" />
        <el-option label="柜格故障" value="locker_fault" />
        <el-option label="系统问题" value="system_issue" />
        <el-option label="其他" value="other" />
      </el-select>
      
      <el-date-picker
        v-model="searchForm.dateRange"
        type="daterange"
        range-separator="至"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
        style="width: 280px"
      />
      
      <el-button type="primary" @click="search">
        <el-icon><Search /></el-icon>搜索
      </el-button>
      
      <el-button @click="resetSearch">
        <el-icon><Refresh /></el-icon>重置
      </el-button>
    </div>

    <div class="table-container">
      <el-table :data="workOrderList" style="width: 100%" v-loading="loading">
        <el-table-column prop="order_no" label="工单号" width="160" />
        <el-table-column label="类型" width="100">
          <template #default="{ row }">{{ typeLabels[row.order_type] || row.order_type }}</template>
        </el-table-column>
        <el-table-column prop="title" label="标题" width="200" show-overflow-tooltip />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusType[row.status]" size="small">
              {{ statusLabels[row.status] }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="creator_name" label="创建人" width="100" />
        <el-table-column prop="handler_name" label="处理人" width="100">
          <template #default="{ row }">{{ row.handler_name || '-' }}</template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="170" />
        <el-table-column prop="handled_at" label="处理时间" width="170">
          <template #default="{ row }">{{ row.handled_at || '-' }}</template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="viewDetail(row)">查看</el-button>
            <el-button 
              v-if="row.status === 'pending'"
              type="success" 
              link 
              size="small"
              @click="handleOrder(row)"
            >
              处理
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          :page-sizes="[10, 20, 50, 100]"
          @current-change="loadWorkOrders"
          @size-change="handleSizeChange"
        />
      </div>
    </div>

    <el-dialog v-model="createVisible" title="新建工单" width="500px">
      <el-form :model="orderForm" :rules="orderRules" ref="orderFormRef" label-width="100px">
        <el-form-item label="工单类型" prop="order_type">
          <el-select v-model="orderForm.order_type" placeholder="请选择工单类型" style="width: 100%">
            <el-option label="取件问题" value="pickup_issue" />
            <el-option label="包裹丢失" value="parcel_lost" />
            <el-option label="包裹损坏" value="parcel_damaged" />
            <el-option label="柜格故障" value="locker_fault" />
            <el-option label="系统问题" value="system_issue" />
            <el-option label="其他" value="other" />
          </el-select>
        </el-form-item>
        <el-form-item label="工单标题" prop="title">
          <el-input v-model="orderForm.title" placeholder="请简要描述问题" />
        </el-form-item>
        <el-form-item label="详细描述" prop="description">
          <el-input 
            v-model="orderForm.description" 
            type="textarea" 
            :rows="4" 
            placeholder="请详细描述遇到的问题"
          />
        </el-form-item>
        <el-form-item label="关联运单号">
          <el-input v-model="orderForm.related_waybill" placeholder="选填，相关运单号" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" @click="submitOrder">提交工单</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="detailVisible" title="工单详情" width="600px">
      <el-descriptions v-if="currentOrder" :column="2" border>
        <el-descriptions-item label="工单号">{{ currentOrder.order_no }}</el-descriptions-item>
        <el-descriptions-item label="类型">{{ typeLabels[currentOrder.order_type] }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="statusType[currentOrder.status]">
            {{ statusLabels[currentOrder.status] }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="创建人">{{ currentOrder.creator_name }}</el-descriptions-item>
        <el-descriptions-item label="创建时间" :span="2">{{ currentOrder.created_at }}</el-descriptions-item>
        <el-descriptions-item label="工单标题" :span="2">{{ currentOrder.title }}</el-descriptions-item>
        <el-descriptions-item label="详细描述" :span="2">
          <div style="white-space: pre-wrap;">{{ currentOrder.description }}</div>
        </el-descriptions-item>
        <el-descriptions-item v-if="currentOrder.handler_name" label="处理人">
          {{ currentOrder.handler_name }}
        </el-descriptions-item>
        <el-descriptions-item v-if="currentOrder.handled_at" label="处理时间">
          {{ currentOrder.handled_at }}
        </el-descriptions-item>
        <el-descriptions-item v-if="currentOrder.handle_result" label="处理结果" :span="2">
          <div style="white-space: pre-wrap;">{{ currentOrder.handle_result }}</div>
        </el-descriptions-item>
      </el-descriptions>
      
      <div v-if="currentOrder?.status === 'pending'" style="margin-top: 20px;">
        <el-form label-width="80px">
          <el-form-item label="处理结果">
            <el-input 
              v-model="handleResult" 
              type="textarea" 
              :rows="3" 
              placeholder="请输入处理结果"
            />
          </el-form-item>
        </el-form>
      </div>
      
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button 
          v-if="currentOrder?.status === 'pending'"
          type="primary" 
          @click="confirmHandle"
        >
          提交处理
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { Search, Refresh, Plus } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import dayjs from 'dayjs'

const userStore = useUserStore()
const workOrderList = ref<any[]>([])
const stats = ref<any>({})
const loading = ref(false)
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const createVisible = ref(false)
const detailVisible = ref(false)
const currentOrder = ref<any>(null)
const handleResult = ref('')
const orderFormRef = ref<FormInstance>()

const searchForm = reactive({
  keyword: '',
  status: '',
  orderType: '',
  dateRange: [] as any
})

const orderForm = reactive({
  order_type: '',
  title: '',
  description: '',
  related_waybill: ''
})

const orderRules: FormRules = {
  order_type: [{ required: true, message: '请选择工单类型', trigger: 'change' }],
  title: [{ required: true, message: '请输入工单标题', trigger: 'blur' }],
  description: [{ required: true, message: '请输入详细描述', trigger: 'blur' }]
}

const typeLabels: Record<string, string> = {
  pickup_issue: '取件问题',
  parcel_lost: '包裹丢失',
  parcel_damaged: '包裹损坏',
  locker_fault: '柜格故障',
  system_issue: '系统问题',
  other: '其他'
}

const statusLabels: Record<string, string> = {
  pending: '待处理',
  handling: '处理中',
  handled: '已处理',
  closed: '已关闭'
}

const statusType: Record<string, string> = {
  pending: 'warning',
  handling: 'primary',
  handled: 'success',
  closed: 'info'
}

async function loadWorkOrders() {
  loading.value = true
  try {
    const params: any = {
      page: page.value,
      pageSize: pageSize.value
    }
    
    if (searchForm.keyword) {
      params.keyword = searchForm.keyword
    }
    if (searchForm.status) {
      params.status = searchForm.status
    }
    if (searchForm.orderType) {
      params.orderType = searchForm.orderType
    }
    if (searchForm.dateRange && searchForm.dateRange.length === 2) {
      params.startDate = dayjs(searchForm.dateRange[0]).format('YYYY-MM-DD')
      params.endDate = dayjs(searchForm.dateRange[1]).format('YYYY-MM-DD')
    }
    
    const result = await window.api.getWorkOrderList(params)
    workOrderList.value = result.list
    total.value = result.total
  } catch (error) {
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

function handleSizeChange() {
  page.value = 1
  loadWorkOrders()
}

function search() {
  page.value = 1
  loadWorkOrders()
}

function resetSearch() {
  searchForm.keyword = ''
  searchForm.status = ''
  searchForm.orderType = ''
  searchForm.dateRange = []
  page.value = 1
  loadWorkOrders()
}

function showCreateDialog() {
  orderForm.order_type = ''
  orderForm.title = ''
  orderForm.description = ''
  orderForm.related_waybill = ''
  createVisible.value = true
}

async function submitOrder() {
  if (!orderFormRef.value) return
  
  const valid = await orderFormRef.value.validate().catch(() => false)
  if (!valid) return
  
  try {
    const result = await window.api.createWorkOrder({
      ...orderForm,
      created_by: userStore.user?.id
    })
    if (result.success) {
      ElMessage.success('工单提交成功')
      createVisible.value = false
      loadWorkOrders()
    }
  } catch (error) {
    ElMessage.error('提交失败')
  }
}

function viewDetail(row: any) {
  currentOrder.value = row
  handleResult.value = ''
  detailVisible.value = true
}

function handleOrder(row: any) {
  currentOrder.value = row
  handleResult.value = ''
  detailVisible.value = true
}

async function confirmHandle() {
  if (!handleResult.value.trim()) {
    ElMessage.warning('请输入处理结果')
    return
  }
  
  try {
    const result = await window.api.handleWorkOrder(
      currentOrder.value.id,
      userStore.user?.id,
      handleResult.value
    )
    if (result.success) {
      ElMessage.success('处理完成')
      detailVisible.value = false
      loadWorkOrders()
    }
  } catch (error) {
    ElMessage.error('处理失败')
  }
}

onMounted(() => {
  loadWorkOrders()
})
</script>

<style scoped>
.stats-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin-bottom: 20px;
}

.stat-card {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
  text-align: center;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.08);
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 28px;
  font-weight: 600;
}

.stat-value.primary {
  color: #409eff;
}

.stat-value.warning {
  color: #e6a23c;
}

.stat-value.info {
  color: #909399;
}

.stat-value.success {
  color: #67c23a;
}
</style>
