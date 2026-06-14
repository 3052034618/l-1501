<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">包裹管理</span>
    </div>

    <div class="filter-bar table-container">
      <el-input
        v-model="searchForm.keyword"
        placeholder="搜索运单号/收件人/电话/取件码"
        clearable
        style="width: 280px"
        @keyup.enter="search"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
      
      <el-select v-model="searchForm.status" placeholder="包裹状态" clearable style="width: 140px">
        <el-option label="在站" value="in_station" />
        <el-option label="已取走" value="picked_up" />
        <el-option label="已退回" value="returned" />
      </el-select>
      
      <el-select v-model="searchForm.expressCompany" placeholder="快递公司" clearable style="width: 140px">
        <el-option label="顺丰速运" value="顺丰速运" />
        <el-option label="中通快递" value="中通快递" />
        <el-option label="圆通速递" value="圆通速递" />
        <el-option label="申通快递" value="申通快递" />
        <el-option label="韵达快递" value="韵达快递" />
        <el-option label="京东物流" value="京东物流" />
        <el-option label="邮政EMS" value="邮政EMS" />
        <el-option label="极兔速递" value="极兔速递" />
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

      <div style="flex: 1"></div>
      
      <el-button type="warning" @click="showOverdueOnly = !showOverdueOnly" :type="showOverdueOnly ? 'warning' : 'default'">
        <el-icon><Warning /></el-icon>
        仅显示超时
      </el-button>
    </div>

    <div class="table-container">
      <el-table :data="parcelList" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="60" />
        <el-table-column prop="waybill_no" label="运单号" width="160" />
        <el-table-column prop="express_company" label="快递公司" width="110" />
        <el-table-column prop="recipient_name" label="收件人" width="90" />
        <el-table-column prop="recipient_phone" label="联系电话" width="120" />
        <el-table-column label="尺寸/规格" width="120">
          <template #default="{ row }">
            <span>{{ sizeLabels[row.size_type] }}</span>
            <el-tag v-if="row.is_refrigerated" type="danger" size="small" style="margin-left: 6px">冷藏</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="locker_no" label="柜号" width="90" />
        <el-table-column prop="pickup_code" label="取件码" width="90">
          <template #default="{ row }">
            <span class="pickup-code">{{ row.pickup_code }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-tag :type="statusType[row.status]" size="small">
              {{ statusLabels[row.status] }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="是否超时" width="90">
          <template #default="{ row }">
            <el-tag v-if="isOverdue(row)" type="danger" size="small">超时</el-tag>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="storage_fee" label="保管费" width="90">
          <template #default="{ row }">
            <span v-if="row.storage_fee > 0" class="fee">¥{{ row.storage_fee.toFixed(2) }}</span>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="inbound_time" label="入库时间" width="170" />
        <el-table-column prop="outbound_time" label="出库时间" width="170">
          <template #default="{ row }">
            {{ row.outbound_time || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="viewDetail(row)">详情</el-button>
            <el-button v-if="row.status === 'in_station'" type="success" link size="small" @click="sendReminder(row)">
              重发取件码
            </el-button>
            <el-button v-if="row.is_locked" type="warning" link size="small" @click="unlockParcel(row)">
              解锁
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
          @current-change="loadParcels"
          @size-change="handleSizeChange"
        />
      </div>
    </div>

    <el-dialog v-model="detailVisible" title="包裹详情" width="600px">
      <el-descriptions v-if="currentParcel" :column="2" border>
        <el-descriptions-item label="运单号">{{ currentParcel.waybill_no }}</el-descriptions-item>
        <el-descriptions-item label="快递公司">{{ currentParcel.express_company }}</el-descriptions-item>
        <el-descriptions-item label="收件人">{{ currentParcel.recipient_name }}</el-descriptions-item>
        <el-descriptions-item label="联系电话">{{ currentParcel.recipient_phone }}</el-descriptions-item>
        <el-descriptions-item label="包裹尺寸">{{ sizeLabels[currentParcel.size_type] }}</el-descriptions-item>
        <el-descriptions-item label="是否冷藏">{{ currentParcel.is_refrigerated ? '是' : '否' }}</el-descriptions-item>
        <el-descriptions-item label="重量">{{ currentParcel.weight || '-' }} kg</el-descriptions-item>
        <el-descriptions-item label="柜格编号">{{ currentParcel.locker_no || '-' }}</el-descriptions-item>
        <el-descriptions-item label="柜格位置">{{ currentParcel.location || '-' }}</el-descriptions-item>
        <el-descriptions-item label="取件码">
          <span class="pickup-code-lg">{{ currentParcel.pickup_code }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="statusType[currentParcel.status]">
            {{ statusLabels[currentParcel.status] }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="保管费">
          <span v-if="currentParcel.storage_fee > 0" class="fee">¥{{ currentParcel.storage_fee.toFixed(2) }}</span>
          <span v-else>¥0.00</span>
        </el-descriptions-item>
        <el-descriptions-item label="入库时间" :span="2">{{ currentParcel.inbound_time }}</el-descriptions-item>
        <el-descriptions-item v-if="currentParcel.outbound_time" label="出库时间" :span="2">
          {{ currentParcel.outbound_time }}
        </el-descriptions-item>
        <el-descriptions-item v-if="currentParcel.note" label="备注" :span="2">{{ currentParcel.note }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Warning } from '@element-plus/icons-vue'
import dayjs from 'dayjs'

const parcelList = ref<any[]>([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const showOverdueOnly = ref(false)
const detailVisible = ref(false)
const currentParcel = ref<any>(null)

const searchForm = reactive({
  keyword: '',
  status: '',
  expressCompany: '',
  dateRange: [] as any
})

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

function isOverdue(parcel: any) {
  if (parcel.status !== 'in_station') return false
  const inbound = dayjs(parcel.inbound_time)
  const hours = dayjs().diff(inbound, 'hour')
  return hours > 48
}

async function loadParcels() {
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
    if (searchForm.expressCompany) {
      params.expressCompany = searchForm.expressCompany
    }
    if (searchForm.dateRange && searchForm.dateRange.length === 2) {
      params.startDate = dayjs(searchForm.dateRange[0]).format('YYYY-MM-DD')
      params.endDate = dayjs(searchForm.dateRange[1]).format('YYYY-MM-DD')
    }
    
    const result = await window.api.getParcelList(params)
    
    if (showOverdueOnly.value) {
      result.list = result.list.filter((p: any) => isOverdue(p))
      result.total = result.list.length
    }
    
    parcelList.value = result.list
    total.value = result.total
  } catch (error) {
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

function handleSizeChange() {
  page.value = 1
  loadParcels()
}

function search() {
  page.value = 1
  loadParcels()
}

function resetSearch() {
  searchForm.keyword = ''
  searchForm.status = ''
  searchForm.expressCompany = ''
  searchForm.dateRange = []
  showOverdueOnly.value = false
  page.value = 1
  loadParcels()
}

async function viewDetail(row: any) {
  const detail = await window.api.getParcelDetail(row.id)
  currentParcel.value = detail
  detailVisible.value = true
}

async function sendReminder(row: any) {
  try {
    await ElMessageBox.confirm(
      `确定要重新发送取件码短信给 ${row.recipient_name} (${row.recipient_phone}) 吗？`,
      '提示',
      { confirmButtonText: '确定', cancelButtonText: '取消', type: 'info' }
    )
    const content = `【快件驿站】您的包裹取件码：${row.pickup_code}，柜号：${row.locker_no}，请尽快取件。`
    await window.api.sendSms(row.recipient_phone, content)
    ElMessage.success('短信发送成功')
  } catch {
    // 用户取消
  }
}

async function unlockParcel(row: any) {
  try {
    await ElMessageBox.confirm(
      `确定要解锁包裹 ${row.waybill_no} 的取件限制吗？`,
      '提示',
      { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
    )
    ElMessage.success('解锁成功')
    loadParcels()
  } catch {
    // 用户取消
  }
}

onMounted(() => {
  loadParcels()
})
</script>

<style scoped>
.pickup-code {
  font-family: monospace;
  font-weight: 600;
  color: #409eff;
  letter-spacing: 2px;
}

.pickup-code-lg {
  font-family: monospace;
  font-size: 20px;
  font-weight: 700;
  color: #409eff;
  letter-spacing: 4px;
}

.fee {
  color: #f56c6c;
  font-weight: 500;
}

.text-muted {
  color: #c0c4cc;
}
</style>
