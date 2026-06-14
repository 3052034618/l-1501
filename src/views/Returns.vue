<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">退件管理</span>
      <el-button type="primary" @click="showCreateDialog">
        <el-icon><Plus /></el-icon>
        申请退件
      </el-button>
    </div>

    <div class="filter-bar table-container">
      <el-input
        v-model="searchForm.keyword"
        placeholder="搜索退单号/寄件人/原运单号"
        clearable
        style="width: 240px"
        @keyup.enter="search"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
      
      <el-select v-model="searchForm.status" placeholder="退件状态" clearable style="width: 140px">
        <el-option label="待处理" value="pending" />
        <el-option label="已分配" value="assigned" />
        <el-option label="已取件" value="picked_up" />
        <el-option label="已完成" value="completed" />
        <el-option label="已取消" value="cancelled" />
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
      <el-table :data="returnList" style="width: 100%" v-loading="loading">
        <el-table-column prop="return_no" label="退单号" width="160" />
        <el-table-column prop="original_waybill_no" label="原运单号" width="140" />
        <el-table-column prop="sender_name" label="寄件人" width="100" />
        <el-table-column prop="sender_phone" label="联系电话" width="120" />
        <el-table-column prop="sender_address" label="寄件地址" show-overflow-tooltip />
        <el-table-column label="尺寸/重量" width="120">
          <template #default="{ row }">
            {{ sizeLabels[row.size_type] }} / {{ row.weight }}kg
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusType[row.status]" size="small">
              {{ statusLabels[row.status] }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="courier_name" label="快递员" width="100">
          <template #default="{ row }">
            {{ row.courier_name || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="pickup_time_window" label="取件时间窗" width="150">
          <template #default="{ row }">
            {{ row.pickup_time_window || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="return_fee" label="退件费" width="90">
          <template #default="{ row }">
            <span v-if="row.return_fee > 0" class="fee">¥{{ row.return_fee.toFixed(2) }}</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="申请时间" width="170" />
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="viewDetail(row)">详情</el-button>
            <el-button 
              v-if="row.status === 'pending'" 
              type="success" 
              link 
              size="small"
              @click="assignCourier(row)"
            >
              分配快递员
            </el-button>
            <el-button 
              v-if="row.status === 'assigned'" 
              type="warning" 
              link 
              size="small"
              @click="markPicked(row)"
            >
              标记取件
            </el-button>
            <el-button 
              v-if="row.status === 'picked_up'" 
              type="success" 
              link 
              size="small"
              @click="markComplete(row)"
            >
              完成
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
          @current-change="loadReturns"
          @size-change="handleSizeChange"
        />
      </div>
    </div>

    <el-dialog v-model="createVisible" title="申请退件" width="600px">
      <el-form :model="returnForm" :rules="returnRules" ref="returnFormRef" label-width="110px">
        <el-form-item label="寄件人姓名" prop="sender_name">
          <el-input v-model="returnForm.sender_name" placeholder="请输入寄件人姓名" />
        </el-form-item>
        <el-form-item label="联系电话" prop="sender_phone">
          <el-input v-model="returnForm.sender_phone" placeholder="请输入联系电话" />
        </el-form-item>
        <el-form-item label="寄件地址" prop="sender_address">
          <el-input v-model="returnForm.sender_address" type="textarea" :rows="2" placeholder="请输入寄件地址" />
        </el-form-item>
        <el-form-item label="原运单号">
          <el-input v-model="returnForm.original_waybill_no" placeholder="选填，原购买订单运单号" />
        </el-form-item>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="包裹尺寸">
              <el-radio-group v-model="returnForm.size_type">
                <el-radio value="small">小</el-radio>
                <el-radio value="medium">中</el-radio>
                <el-radio value="large">大</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="重量(kg)">
              <el-input-number v-model="returnForm.weight" :min="0" :step="0.1" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="备注">
          <el-input v-model="returnForm.note" type="textarea" :rows="2" placeholder="选填" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" @click="submitReturn">提交申请</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="assignVisible" title="分配快递员" width="450px">
      <el-form :model="assignForm" label-width="100px">
        <el-form-item label="选择快递员">
          <el-select v-model="assignForm.courierId" placeholder="请选择快递员" style="width: 100%">
            <el-option 
              v-for="courier in courierList" 
              :key="courier.id" 
              :label="courier.real_name + ' (' + courier.phone + ')'"
              :value="courier.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="取件时间窗">
          <el-select v-model="assignForm.timeWindow" placeholder="请选择取件时间" style="width: 100%">
            <el-option label="今天 14:00-16:00" value="今天 14:00-16:00" />
            <el-option label="今天 16:00-18:00" value="今天 16:00-18:00" />
            <el-option label="明天 09:00-11:00" value="明天 09:00-11:00" />
            <el-option label="明天 14:00-16:00" value="明天 14:00-16:00" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="assignVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmAssign">确认分配</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="detailVisible" title="退件详情" width="600px">
      <el-descriptions v-if="currentReturn" :column="2" border>
        <el-descriptions-item label="退单号">{{ currentReturn.return_no }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="statusType[currentReturn.status]">
            {{ statusLabels[currentReturn.status] }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="寄件人">{{ currentReturn.sender_name }}</el-descriptions-item>
        <el-descriptions-item label="联系电话">{{ currentReturn.sender_phone }}</el-descriptions-item>
        <el-descriptions-item label="寄件地址" :span="2">{{ currentReturn.sender_address }}</el-descriptions-item>
        <el-descriptions-item label="原运单号">{{ currentReturn.original_waybill_no || '-' }}</el-descriptions-item>
        <el-descriptions-item label="尺寸/重量">{{ sizeLabels[currentReturn.size_type] }} / {{ currentReturn.weight }}kg</el-descriptions-item>
        <el-descriptions-item label="快递员">{{ currentReturn.courier_name || '-' }}</el-descriptions-item>
        <el-descriptions-item label="取件时间窗">{{ currentReturn.pickup_time_window || '-' }}</el-descriptions-item>
        <el-descriptions-item label="退件费">¥{{ currentReturn.return_fee?.toFixed(2) || '0.00' }}</el-descriptions-item>
        <el-descriptions-item label="申请时间" :span="2">{{ currentReturn.created_at }}</el-descriptions-item>
        <el-descriptions-item v-if="currentReturn.note" label="备注" :span="2">{{ currentReturn.note }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { Search, Refresh, Plus } from '@element-plus/icons-vue'
import dayjs from 'dayjs'

const returnList = ref<any[]>([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const createVisible = ref(false)
const assignVisible = ref(false)
const detailVisible = ref(false)
const currentReturn = ref<any>(null)
const returnFormRef = ref<FormInstance>()
const courierList = ref<any[]>([])

const searchForm = reactive({
  keyword: '',
  status: '',
  dateRange: [] as any
})

const returnForm = reactive({
  sender_name: '',
  sender_phone: '',
  sender_address: '',
  original_waybill_no: '',
  size_type: 'medium',
  weight: 1,
  note: ''
})

const assignForm = reactive({
  courierId: null as number | null,
  timeWindow: ''
})

const returnRules: FormRules = {
  sender_name: [{ required: true, message: '请输入寄件人姓名', trigger: 'blur' }],
  sender_phone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }],
  sender_address: [{ required: true, message: '请输入寄件地址', trigger: 'blur' }]
}

const sizeLabels: Record<string, string> = {
  small: '小',
  medium: '中',
  large: '大'
}

const statusLabels: Record<string, string> = {
  pending: '待处理',
  assigned: '已分配',
  picked_up: '已取件',
  completed: '已完成',
  cancelled: '已取消'
}

const statusType: Record<string, string> = {
  pending: 'warning',
  assigned: 'primary',
  picked_up: 'info',
  completed: 'success',
  cancelled: 'info'
}

let currentReturnId: number | null = null

async function loadReturns() {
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
    if (searchForm.dateRange && searchForm.dateRange.length === 2) {
      params.startDate = dayjs(searchForm.dateRange[0]).format('YYYY-MM-DD')
      params.endDate = dayjs(searchForm.dateRange[1]).format('YYYY-MM-DD')
    }
    
    const result = await window.api.getReturnList(params)
    returnList.value = result.list
    total.value = result.total
  } catch (error) {
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

async function loadCouriers() {
  const list = await window.api.getCourierList()
  courierList.value = list
}

function handleSizeChange() {
  page.value = 1
  loadReturns()
}

function search() {
  page.value = 1
  loadReturns()
}

function resetSearch() {
  searchForm.keyword = ''
  searchForm.status = ''
  searchForm.dateRange = []
  page.value = 1
  loadReturns()
}

function showCreateDialog() {
  returnForm.sender_name = ''
  returnForm.sender_phone = ''
  returnForm.sender_address = ''
  returnForm.original_waybill_no = ''
  returnForm.size_type = 'medium'
  returnForm.weight = 1
  returnForm.note = ''
  createVisible.value = true
}

async function submitReturn() {
  if (!returnFormRef.value) return
  
  const valid = await returnFormRef.value.validate().catch(() => false)
  if (!valid) return
  
  try {
    const result = await window.api.createReturnOrder(returnForm)
    if (result.success) {
      ElMessage.success('退件申请提交成功')
      createVisible.value = false
      loadReturns()
    } else {
      ElMessage.error('提交失败')
    }
  } catch (error) {
    ElMessage.error('提交失败')
  }
}

function assignCourier(row: any) {
  currentReturnId = row.id
  assignForm.courierId = null
  assignForm.timeWindow = ''
  assignVisible.value = true
}

async function confirmAssign() {
  if (!assignForm.courierId) {
    ElMessage.warning('请选择快递员')
    return
  }
  if (!assignForm.timeWindow) {
    ElMessage.warning('请选择取件时间')
    return
  }
  
  try {
    const result = await window.api.assignReturnCourier(
      currentReturnId!,
      assignForm.courierId!,
      assignForm.timeWindow
    )
    if (result.success) {
      ElMessage.success('分配成功')
      assignVisible.value = false
      loadReturns()
    }
  } catch (error) {
    ElMessage.error('分配失败')
  }
}

async function markPicked(row: any) {
  try {
    await ElMessageBox.confirm('确定标记为已取件吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await window.api.updateReturnStatus(row.id, 'picked_up')
    ElMessage.success('操作成功')
    loadReturns()
  } catch {
    // 用户取消
  }
}

async function markComplete(row: any) {
  try {
    await ElMessageBox.confirm('确定完成该退件吗？将收取退件费。', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await window.api.updateReturnStatus(row.id, 'completed')
    ElMessage.success('操作成功')
    loadReturns()
  } catch {
    // 用户取消
  }
}

function viewDetail(row: any) {
  currentReturn.value = row
  detailVisible.value = true
}

onMounted(() => {
  loadReturns()
  loadCouriers()
})
</script>

<style scoped>
.fee {
  color: #f56c6c;
  font-weight: 500;
}
</style>
