<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">柜格管理</span>
    </div>

    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-label">总计柜格</div>
        <div class="stat-value">{{ lockerStatus.total }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">空闲</div>
        <div class="stat-value success">{{ lockerStatus.empty }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">已占用</div>
        <div class="stat-value danger">{{ lockerStatus.occupied }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">维护中</div>
        <div class="stat-value warning">{{ lockerStatus.maintenance }}</div>
      </div>
    </div>

    <div class="filter-bar table-container">
      <el-select v-model="searchForm.status" placeholder="柜格状态" clearable style="width: 140px">
        <el-option label="空闲" value="empty" />
        <el-option label="已占用" value="occupied" />
        <el-option label="维护中" value="maintenance" />
      </el-select>
      
      <el-select v-model="searchForm.sizeType" placeholder="尺寸类型" clearable style="width: 140px">
        <el-option label="小件" value="small" />
        <el-option label="中件" value="medium" />
        <el-option label="大件" value="large" />
      </el-select>
      
      <el-select v-model="searchForm.lockerType" placeholder="柜格类型" clearable style="width: 140px">
        <el-option label="智能柜" value="locker" />
        <el-option label="货架" value="shelf" />
      </el-select>
      
      <el-switch v-model="searchForm.isRefrigerated" active-text="仅冷藏" inactive-text="" />
      
      <el-button type="primary" @click="search">
        <el-icon><Search /></el-icon>搜索
      </el-button>
      
      <el-button @click="resetSearch">
        <el-icon><Refresh /></el-icon>重置
      </el-button>
    </div>

    <div class="table-container">
      <div class="view-toggle">
        <el-radio-group v-model="viewMode" size="default">
          <el-radio-button value="grid">
            <el-icon><Grid /></el-icon>
            网格视图
          </el-radio-button>
          <el-radio-button value="list">
            <el-icon><List /></el-icon>
            列表视图
          </el-radio-button>
        </el-radio-group>
      </div>

      <div v-if="viewMode === 'grid'" class="locker-grid">
        <div 
          v-for="locker in lockerList" 
          :key="locker.id" 
          class="locker-item"
          :class="[locker.status, { refrigerated: locker.is_refrigerated }]"
          @click="viewLockerDetail(locker)"
        >
          <div class="locker-no">{{ locker.locker_no }}</div>
          <div class="locker-type">{{ typeLabels[locker.locker_type] }} · {{ sizeLabels[locker.size_type] }}</div>
          <div class="locker-status">
            <el-tag :type="statusType[locker.status]" size="small">
              {{ statusLabels[locker.status] }}
            </el-tag>
          </div>
          <div v-if="locker.is_refrigerated" class="refrigerated-tag">
            <el-icon><Snowflake /></el-icon>
            冷藏
          </div>
        </div>
      </div>

      <el-table v-else :data="lockerList" style="width: 100%" v-loading="loading">
        <el-table-column prop="locker_no" label="柜格编号" width="120" />
        <el-table-column prop="locker_type" label="类型" width="100">
          <template #default="{ row }">{{ typeLabels[row.locker_type] }}</template>
        </el-table-column>
        <el-table-column prop="size_type" label="尺寸" width="80">
          <template #default="{ row }">{{ sizeLabels[row.size_type] }}</template>
        </el-table-column>
        <el-table-column label="冷藏" width="80">
          <template #default="{ row }">
            <el-tag v-if="row.is_refrigerated" type="danger" size="small">是</el-tag>
            <span v-else>否</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusType[row.status]" size="small">
              {{ statusLabels[row.status] }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="location" label="位置" />
        <el-table-column prop="created_at" label="创建时间" width="180" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="editLocker(row)">编辑</el-button>
            <el-button 
              v-if="row.status === 'empty'" 
              type="warning" 
              link 
              size="small" 
              @click="setMaintenance(row)"
            >
              设为维护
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
          :page-sizes="[20, 50, 100]"
          @current-change="loadLockers"
          @size-change="handleSizeChange"
        />
      </div>
    </div>

    <el-dialog v-model="detailVisible" title="柜格详情" width="500px">
      <el-descriptions v-if="currentLocker" :column="2" border>
        <el-descriptions-item label="柜格编号">{{ currentLocker.locker_no }}</el-descriptions-item>
        <el-descriptions-item label="类型">{{ typeLabels[currentLocker.locker_type] }}</el-descriptions-item>
        <el-descriptions-item label="尺寸">{{ sizeLabels[currentLocker.size_type] }}</el-descriptions-item>
        <el-descriptions-item label="冷藏">{{ currentLocker.is_refrigerated ? '是' : '否' }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="statusType[currentLocker.status]">
            {{ statusLabels[currentLocker.status] }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="位置">{{ currentLocker.location }}</el-descriptions-item>
        <el-descriptions-item label="创建时间" :span="2">{{ currentLocker.created_at }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>

    <el-dialog v-model="editVisible" title="编辑柜格" width="500px">
      <el-form :model="editForm" label-width="100px">
        <el-form-item label="柜格编号">
          <el-input v-model="editForm.locker_no" disabled />
        </el-form-item>
        <el-form-item label="位置">
          <el-input v-model="editForm.location" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="editForm.status" style="width: 100%">
            <el-option label="空闲" value="empty" />
            <el-option label="维护中" value="maintenance" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" @click="saveLocker">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, Refresh, Grid, List, Snowflake } from '@element-plus/icons-vue'

const lockerList = ref<any[]>([])
const lockerStatus = ref<any>({ total: 0, empty: 0, occupied: 0, maintenance: 0 })
const loading = ref(false)
const page = ref(1)
const pageSize = ref(50)
const total = ref(0)
const viewMode = ref('grid')
const detailVisible = ref(false)
const editVisible = ref(false)
const currentLocker = ref<any>(null)
const editForm = reactive<any>({})

const searchForm = reactive({
  status: '',
  sizeType: '',
  lockerType: '',
  isRefrigerated: false
})

const typeLabels: Record<string, string> = {
  locker: '智能柜',
  shelf: '货架'
}

const sizeLabels: Record<string, string> = {
  small: '小',
  medium: '中',
  large: '大'
}

const statusLabels: Record<string, string> = {
  empty: '空闲',
  occupied: '已占用',
  maintenance: '维护中'
}

const statusType: Record<string, string> = {
  empty: 'success',
  occupied: 'danger',
  maintenance: 'warning'
}

async function loadLockers() {
  loading.value = true
  try {
    const params: any = {
      page: page.value,
      pageSize: pageSize.value
    }
    
    if (searchForm.status) {
      params.status = searchForm.status
    }
    if (searchForm.sizeType) {
      params.sizeType = searchForm.sizeType
    }
    if (searchForm.lockerType) {
      params.lockerType = searchForm.lockerType
    }
    if (searchForm.isRefrigerated) {
      params.isRefrigerated = true
    }
    
    const result = await window.api.getLockerList(params)
    lockerList.value = result.list
    total.value = result.total
  } catch (error) {
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

async function loadStatus() {
  const status = await window.api.getLockerStatus()
  lockerStatus.value = status
}

function handleSizeChange() {
  page.value = 1
  loadLockers()
}

function search() {
  page.value = 1
  loadLockers()
}

function resetSearch() {
  searchForm.status = ''
  searchForm.sizeType = ''
  searchForm.lockerType = ''
  searchForm.isRefrigerated = false
  page.value = 1
  loadLockers()
}

function viewLockerDetail(locker: any) {
  currentLocker.value = locker
  detailVisible.value = true
}

function editLocker(locker: any) {
  Object.assign(editForm, { ...locker })
  editVisible.value = true
}

async function saveLocker() {
  try {
    await window.api.updateLocker(editForm)
    ElMessage.success('保存成功')
    editVisible.value = false
    loadLockers()
    loadStatus()
  } catch (error) {
    ElMessage.error('保存失败')
  }
}

function setMaintenance(locker: any) {
  Object.assign(editForm, { ...locker, status: 'maintenance' })
  editVisible.value = true
}

onMounted(() => {
  loadLockers()
  loadStatus()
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
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.08);
  text-align: center;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 8px;
}

.stat-value {
  font-size: 32px;
  font-weight: 600;
  color: #303133;
}

.stat-value.success {
  color: #67c23a;
}

.stat-value.danger {
  color: #f56c6c;
}

.stat-value.warning {
  color: #e6a23c;
}

.view-toggle {
  margin-bottom: 16px;
}

.locker-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 12px;
  margin-bottom: 20px;
}

.locker-item {
  background: #fff;
  border-radius: 8px;
  padding: 16px 12px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  border: 2px solid transparent;
  position: relative;
}

.locker-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}

.locker-item.empty {
  border-color: #67c23a;
  background: #f0f9eb;
}

.locker-item.occupied {
  border-color: #f56c6c;
  background: #fef0f0;
}

.locker-item.maintenance {
  border-color: #e6a23c;
  background: #fdf6ec;
}

.locker-item.refrigerated {
  background: linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 100%);
}

.locker-no {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 6px;
}

.locker-type {
  font-size: 12px;
  color: #909399;
  margin-bottom: 8px;
}

.locker-status {
  margin-top: 4px;
}

.refrigerated-tag {
  position: absolute;
  top: 6px;
  right: 6px;
  font-size: 10px;
  color: #409eff;
  display: flex;
  align-items: center;
  gap: 2px;
}
</style>
