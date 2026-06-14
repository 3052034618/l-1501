<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">财务管理</span>
    </div>

    <el-tabs v-model="activeTab" type="card">
      <el-tab-pane label="财务汇总" name="summary">
        <div class="summary-section">
          <div class="filter-bar">
            <el-date-picker
              v-model="summaryForm.dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              style="width: 280px"
            />
            <el-select v-model="summaryForm.expressCompany" placeholder="全部快递公司" clearable style="width: 160px">
              <el-option 
                v-for="company in expressCompanies" 
                :key="company" 
                :label="company" 
                :value="company" 
              />
            </el-select>
            <el-button type="primary" @click="loadSummary">
              <el-icon><Search /></el-icon>查询
            </el-button>
          </div>

          <div class="stats-cards">
            <div class="stat-card primary">
              <div class="stat-icon"><el-icon><Money /></el-icon></div>
              <div class="stat-info">
                <div class="stat-label">总金额</div>
                <div class="stat-value">¥{{ summary.total?.toFixed(2) || '0.00' }}</div>
              </div>
            </div>
            <div class="stat-card success">
              <div class="stat-icon"><el-icon><Goods /></el-icon></div>
              <div class="stat-info">
                <div class="stat-label">派费</div>
                <div class="stat-value">¥{{ deliveryFee?.toFixed(2) || '0.00' }}</div>
              </div>
            </div>
            <div class="stat-card warning">
              <div class="stat-icon"><el-icon><Clock /></el-icon></div>
              <div class="stat-info">
                <div class="stat-label">保管费</div>
                <div class="stat-value">¥{{ storageFee?.toFixed(2) || '0.00' }}</div>
              </div>
            </div>
            <div class="stat-card danger">
              <div class="stat-icon"><el-icon><RefreshLeft /></el-icon></div>
              <div class="stat-info">
                <div class="stat-label">退件费</div>
                <div class="stat-value">¥{{ returnFee?.toFixed(2) || '0.00' }}</div>
              </div>
            </div>
          </div>

          <div class="table-container">
            <div class="table-title">按快递公司汇总</div>
            <el-table :data="summary.byCompany || []" style="width: 100%">
              <el-table-column prop="express_company" label="快递公司" width="160" />
              <el-table-column prop="delivery_fee" label="派费" width="120">
                <template #default="{ row }">¥{{ row.delivery_fee?.toFixed(2) }}</template>
              </el-table-column>
              <el-table-column prop="storage_fee" label="保管费" width="120">
                <template #default="{ row }">¥{{ row.storage_fee?.toFixed(2) }}</template>
              </el-table-column>
              <el-table-column prop="return_fee" label="退件费" width="120">
                <template #default="{ row }">¥{{ row.return_fee?.toFixed(2) }}</template>
              </el-table-column>
              <el-table-column prop="total_amount" label="合计" width="130">
                <template #default="{ row }">
                  <span class="total-fee">¥{{ row.total_amount?.toFixed(2) }}</span>
                </template>
              </el-table-column>
              <el-table-column prop="count" label="笔数" width="80" />
            </el-table>
          </div>
        </div>
      </el-tab-pane>

      <el-tab-pane label="对账结算" name="settlement">
        <div class="settlement-section">
          <div class="filter-bar">
            <el-select v-model="settlementForm.expressCompany" placeholder="快递公司" clearable style="width: 160px">
              <el-option 
                v-for="company in expressCompanies" 
                :key="company" 
                :label="company" 
                :value="company" 
              />
            </el-select>
            <el-date-picker
              v-model="settlementForm.month"
              type="month"
              placeholder="选择月份"
              style="width: 160px"
              value-format="YYYY-MM"
            />
            <el-button type="primary" @click="loadSettlements">
              <el-icon><Search /></el-icon>查询
            </el-button>
            <div style="flex: 1"></div>
            <el-button type="success" @click="showCreateSettlement">
              <el-icon><Plus /></el-icon>生成结算单
            </el-button>
          </div>

          <div class="table-container">
            <el-table :data="settlementList" style="width: 100%" v-loading="settlementLoading">
              <el-table-column prop="settlement_no" label="结算单号" width="180" />
              <el-table-column prop="express_company" label="快递公司" width="140" />
              <el-table-column prop="settlement_month" label="结算月份" width="120" />
              <el-table-column prop="delivery_fee" label="派费" width="100">
                <template #default="{ row }">¥{{ row.delivery_fee?.toFixed(2) }}</template>
              </el-table-column>
              <el-table-column prop="storage_fee" label="保管费" width="100">
                <template #default="{ row }">¥{{ row.storage_fee?.toFixed(2) }}</template>
              </el-table-column>
              <el-table-column prop="return_fee" label="退件费" width="100">
                <template #default="{ row }">¥{{ row.return_fee?.toFixed(2) }}</template>
              </el-table-column>
              <el-table-column prop="total_amount" label="总金额" width="120">
                <template #default="{ row }">
                  <span class="total-fee">¥{{ row.total_amount?.toFixed(2) }}</span>
                </template>
              </el-table-column>
              <el-table-column label="状态" width="100">
                <template #default="{ row }">
                  <el-tag :type="row.status === 'settled' ? 'success' : 'warning'" size="small">
                    {{ row.status === 'settled' ? '已结算' : '待结算' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="created_at" label="创建时间" width="180" />
              <el-table-column label="操作" width="150" fixed="right">
                <template #default="{ row }">
                  <el-button type="primary" link size="small">查看</el-button>
                  <el-button type="success" link size="small">导出</el-button>
                </template>
              </el-table-column>
            </el-table>

            <div class="pagination-container">
              <el-pagination
                v-model:current-page="settlementPage"
                v-model:page-size="settlementPageSize"
                :total="settlementTotal"
                layout="total, prev, pager, next"
                @current-change="loadSettlements"
              />
            </div>
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="createSettlementVisible" title="生成结算单" width="450px">
      <el-form :model="createSettlementForm" label-width="100px">
        <el-form-item label="快递公司">
          <el-select v-model="createSettlementForm.expressCompany" placeholder="请选择快递公司" style="width: 100%">
            <el-option 
              v-for="company in expressCompanies" 
              :key="company" 
              :label="company" 
              :value="company" 
            />
          </el-select>
        </el-form-item>
        <el-form-item label="结算月份">
          <el-date-picker
            v-model="createSettlementForm.month"
            type="month"
            placeholder="选择月份"
            style="width: 100%"
            value-format="YYYY-MM"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createSettlementVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmCreateSettlement">生成</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, Plus, Money, Goods, Clock, RefreshLeft } from '@element-plus/icons-vue'
import dayjs from 'dayjs'

const activeTab = ref('summary')
const summary = ref<any>({})
const settlementList = ref<any[]>([])
const settlementLoading = ref(false)
const settlementPage = ref(1)
const settlementPageSize = ref(20)
const settlementTotal = ref(0)
const expressCompanies = ref<string[]>([
  '顺丰速运', '中通快递', '圆通速递', '申通快递',
  '韵达快递', '京东物流', '邮政EMS', '极兔速递'
])
const createSettlementVisible = ref(false)

const summaryForm = reactive({
  dateRange: [] as any,
  expressCompany: ''
})

const settlementForm = reactive({
  expressCompany: '',
  month: ''
})

const createSettlementForm = reactive({
  expressCompany: '',
  month: ''
})

const deliveryFee = computed(() => {
  return summary.value.byType?.find((t: any) => t.record_type === 'delivery_fee')?.total_amount || 0
})

const storageFee = computed(() => {
  return summary.value.byType?.find((t: any) => t.record_type === 'storage_fee')?.total_amount || 0
})

const returnFee = computed(() => {
  return summary.value.byType?.find((t: any) => t.record_type === 'return_fee')?.total_amount || 0
})

async function loadSummary() {
  try {
    const params: any = {}
    if (summaryForm.dateRange && summaryForm.dateRange.length === 2) {
      params.startDate = dayjs(summaryForm.dateRange[0]).format('YYYY-MM-DD')
      params.endDate = dayjs(summaryForm.dateRange[1]).format('YYYY-MM-DD')
    }
    if (summaryForm.expressCompany) {
      params.expressCompany = summaryForm.expressCompany
    }
    
    const result = await window.api.getFinancialSummary(params)
    summary.value = result
  } catch (error) {
    ElMessage.error('加载失败')
  }
}

async function loadSettlements() {
  settlementLoading.value = true
  try {
    const params: any = {
      page: settlementPage.value,
      pageSize: settlementPageSize.value
    }
    if (settlementForm.expressCompany) {
      params.expressCompany = settlementForm.expressCompany
    }
    if (settlementForm.month) {
      params.month = settlementForm.month
    }
    
    const result = await window.api.getSettlementList(params)
    settlementList.value = result.list
    settlementTotal.value = result.total
  } catch (error) {
    ElMessage.error('加载失败')
  } finally {
    settlementLoading.value = false
  }
}

function showCreateSettlement() {
  createSettlementForm.expressCompany = ''
  createSettlementForm.month = ''
  createSettlementVisible.value = true
}

async function confirmCreateSettlement() {
  if (!createSettlementForm.expressCompany) {
    ElMessage.warning('请选择快递公司')
    return
  }
  if (!createSettlementForm.month) {
    ElMessage.warning('请选择结算月份')
    return
  }
  
  try {
    const result = await window.api.createSettlement(
      createSettlementForm.expressCompany,
      createSettlementForm.month
    )
    if (result.success) {
      ElMessage.success('结算单生成成功')
      createSettlementVisible.value = false
      loadSettlements()
    } else {
      ElMessage.error(result.message || '生成失败')
    }
  } catch (error) {
    ElMessage.error('生成失败')
  }
}

onMounted(() => {
  loadSummary()
  loadSettlements()
})
</script>

<style scoped>
.summary-section,
.settlement-section {
  padding: 0;
}

.stats-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin-bottom: 20px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  border-radius: 8px;
  color: #fff;
}

.stat-card.primary {
  background: linear-gradient(135deg, #66b1ff 0%, #409eff 100%);
}

.stat-card.success {
  background: linear-gradient(135deg, #95d475 0%, #67c23a 100%);
}

.stat-card.warning {
  background: linear-gradient(135deg, #f3d19e 0%, #e6a23c 100%);
}

.stat-card.danger {
  background: linear-gradient(135deg, #f78989 0%, #f56c6c 100%);
}

.stat-icon {
  font-size: 32px;
}

.stat-label {
  font-size: 14px;
  opacity: 0.9;
  margin-bottom: 4px;
}

.stat-value {
  font-size: 24px;
  font-weight: 600;
}

.table-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 16px;
  color: #303133;
}

.total-fee {
  color: #f56c6c;
  font-weight: 600;
}
</style>
