<template>
  <div class="page-container">
    <div class="stats-row">
      <div class="stat-card" v-for="stat in statCards" :key="stat.key">
        <div class="stat-icon" :class="stat.color">
          <el-icon :size="28"><component :is="stat.icon" /></el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-label">{{ stat.label }}</div>
          <div class="stat-value" :class="stat.color">{{ stat.value }}</div>
          <div class="stat-desc">{{ stat.desc }}</div>
        </div>
      </div>
    </div>

    <div class="chart-row">
      <div class="chart-card">
        <div class="chart-header">
          <span class="chart-title">近7日入库出库趋势</span>
        </div>
        <div ref="trendChartRef" class="chart-body"></div>
      </div>
      
      <div class="chart-card">
        <div class="chart-header">
          <span class="chart-title">柜格使用情况</span>
        </div>
        <div ref="lockerChartRef" class="chart-body"></div>
      </div>
    </div>

    <div class="bottom-row">
      <div class="table-card">
        <div class="card-header">
          <span class="card-title">最近入库</span>
          <el-button type="primary" link @click="$router.push('/parcels')">查看全部</el-button>
        </div>
        <el-table :data="recentParcels" size="default" style="width: 100%">
          <el-table-column prop="waybill_no" label="运单号" width="160" />
          <el-table-column prop="recipient_name" label="收件人" width="100" />
          <el-table-column prop="express_company" label="快递公司" width="120" />
          <el-table-column prop="locker_no" label="柜号" width="100" />
          <el-table-column label="状态" width="80">
            <template #default="{ row }">
              <el-tag :type="statusType[row.status] || 'info'" size="small">
                {{ statusLabels[row.status] || row.status }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="inbound_time" label="入库时间" />
        </el-table>
      </div>
      
      <div class="table-card">
        <div class="card-header">
          <span class="card-title">超时包裹</span>
          <el-button type="danger" link @click="viewOverdue">查看全部</el-button>
        </div>
        <el-table :data="overdueParcels" size="default" style="width: 100%">
          <el-table-column prop="waybill_no" label="运单号" width="160" />
          <el-table-column prop="recipient_name" label="收件人" width="100" />
          <el-table-column prop="locker_no" label="柜号" width="100" />
          <el-table-column label="超时时长">
            <template #default="{ row }">
              <span class="overdue-time">{{ getOverdueTime(row.inbound_time) }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="storage_fee" label="保管费" width="100">
            <template #default="{ row }">
              ¥{{ row.storage_fee?.toFixed(2) || '0.00' }}
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { 
  Box, Download, Upload, Warning, Clock,
  DataLine
} from '@element-plus/icons-vue'

const router = useRouter()
const trendChartRef = ref<HTMLElement>()
const lockerChartRef = ref<HTMLElement>()
const dailyStats = ref<any>({})
const lockerStatus = ref<any>({})
const recentParcels = ref<any[]>([])
const overdueParcels = ref<any[]>([])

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

const statCards = computed(() => [
  { key: 'inbound', label: '今日入库', value: dailyStats.value.inbound_count || 0, icon: 'Download', color: 'primary', desc: '件' },
  { key: 'outbound', label: '今日出库', value: dailyStats.value.outbound_count || 0, icon: 'Upload', color: 'success', desc: '件' },
  { key: 'overdue', label: '超时包裹', value: dailyStats.value.overdue_count || 0, icon: 'Warning', color: 'danger', desc: '件' },
  { key: 'retention', label: '滞留率', value: (dailyStats.value.retention_rate || 0) + '%', icon: 'Clock', color: 'warning', desc: '' }
])

function getOverdueTime(inboundTime: string) {
  const inbound = new Date(inboundTime).getTime()
  const now = Date.now()
  const hours = Math.floor((now - inbound) / (1000 * 60 * 60))
  const days = Math.floor(hours / 24)
  if (days > 0) {
    return `${days}天${hours % 24}小时`
  }
  return `${hours}小时`
}

function viewOverdue() {
  router.push('/parcels?status=in_station&overdue=1')
}

function initTrendChart() {
  if (!trendChartRef.value) return
  
  const chart = echarts.init(trendChartRef.value)
  
  const days = []
  const inboundData = []
  const outboundData = []
  
  for (let i = 6; i >= 0; i--) {
    const date = new Date()
    date.setDate(date.getDate() - i)
    const dateStr = `${date.getMonth() + 1}/${date.getDate()}`
    days.push(dateStr)
    inboundData.push(Math.floor(Math.random() * 50) + 20)
    outboundData.push(Math.floor(Math.random() * 45) + 15)
  }
  
  const option = {
    tooltip: {
      trigger: 'axis'
    },
    legend: {
      data: ['入库', '出库'],
      right: 10
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: days
    },
    yAxis: {
      type: 'value'
    },
    series: [
      {
        name: '入库',
        type: 'line',
        smooth: true,
        data: inboundData,
        lineStyle: { color: '#409eff', width: 2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(64, 158, 255, 0.3)' },
            { offset: 1, color: 'rgba(64, 158, 255, 0.05)' }
          ])
        },
        itemStyle: { color: '#409eff' }
      },
      {
        name: '出库',
        type: 'line',
        smooth: true,
        data: outboundData,
        lineStyle: { color: '#67c23a', width: 2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(103, 194, 58, 0.3)' },
            { offset: 1, color: 'rgba(103, 194, 58, 0.05)' }
          ])
        },
        itemStyle: { color: '#67c23a' }
      }
    ]
  }
  
  chart.setOption(option)
  
  window.addEventListener('resize', () => chart.resize())
}

function initLockerChart() {
  if (!lockerChartRef.value) return
  
  const chart = echarts.init(lockerChartRef.value)
  
  const option = {
    tooltip: {
      trigger: 'item'
    },
    legend: {
      orient: 'vertical',
      right: 10,
      top: 'center'
    },
    series: [
      {
        name: '柜格状态',
        type: 'pie',
        radius: ['45%', '70%'],
        center: ['35%', '50%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 6,
          borderColor: '#fff',
          borderWidth: 2
        },
        label: {
          show: false
        },
        emphasis: {
          label: {
            show: true,
            fontSize: 16,
            fontWeight: 'bold'
          }
        },
        data: [
          { value: lockerStatus.value.occupied || 0, name: '已占用', itemStyle: { color: '#f56c6c' } },
          { value: lockerStatus.value.empty || 0, name: '空闲', itemStyle: { color: '#67c23a' } },
          { value: lockerStatus.value.maintenance || 0, name: '维护中', itemStyle: { color: '#e6a23c' } }
        ]
      }
    ]
  }
  
  chart.setOption(option)
  
  window.addEventListener('resize', () => chart.resize())
}

async function loadData() {
  const today = new Date().toISOString().split('T')[0]
  dailyStats.value = await window.api.getDailyStats(today)
  
  lockerStatus.value = await window.api.getLockerStatus()
  
  const parcelResult = await window.api.getParcelList({ page: 1, pageSize: 5 })
  recentParcels.value = parcelResult.list
  
  const overdueResult = await window.api.getOverdueParcels()
  overdueParcels.value = (overdueResult as any[]).slice(0, 5)
}

onMounted(async () => {
  await loadData()
  setTimeout(() => {
    initTrendChart()
    initLockerChart()
  }, 100)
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
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.08);
  transition: transform 0.3s, box-shadow 0.3s;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 20px 0 rgba(0, 0, 0, 0.12);
}

.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}

.stat-icon.primary {
  background: linear-gradient(135deg, #66b1ff 0%, #409eff 100%);
}

.stat-icon.success {
  background: linear-gradient(135deg, #95d475 0%, #67c23a 100%);
}

.stat-icon.danger {
  background: linear-gradient(135deg, #f78989 0%, #f56c6c 100%);
}

.stat-icon.warning {
  background: linear-gradient(135deg, #f3d19e 0%, #e6a23c 100%);
}

.stat-content {
  flex: 1;
}

.stat-label {
  font-size: 14px;
  color: #909399;
  margin-bottom: 6px;
}

.stat-value {
  font-size: 28px;
  font-weight: 600;
  line-height: 1.2;
}

.stat-value.primary {
  color: #409eff;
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

.stat-desc {
  font-size: 12px;
  color: #c0c4cc;
  margin-top: 4px;
}

.chart-row {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 20px;
  margin-bottom: 20px;
}

.chart-card {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.08);
}

.chart-header {
  margin-bottom: 16px;
}

.chart-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.chart-body {
  height: 280px;
}

.bottom-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.table-card {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.08);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.overdue-time {
  color: #f56c6c;
  font-weight: 500;
}
</style>
