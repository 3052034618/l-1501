<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">统计报表</span>
    </div>

    <el-tabs v-model="activeTab" type="card">
      <el-tab-pane label="每日统计" name="daily">
        <div class="stats-content">
          <div class="filter-bar">
            <el-date-picker
              v-model="dailyDate"
              type="date"
              placeholder="选择日期"
              style="width: 200px"
              value-format="YYYY-MM-DD"
              @change="loadDailyStats"
            />
          </div>

          <div class="stats-cards">
            <div class="stat-card">
              <div class="stat-icon primary">
                <el-icon><Download /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-label">入库量</div>
                <div class="stat-value primary">{{ dailyStats.inbound_count || 0 }}</div>
                <div class="stat-unit">件</div>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-icon success">
                <el-icon><Upload /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-label">出库量</div>
                <div class="stat-value success">{{ dailyStats.outbound_count || 0 }}</div>
                <div class="stat-unit">件</div>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-icon warning">
                <el-icon><Clock /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-label">超时件</div>
                <div class="stat-value warning">{{ dailyStats.overdue_count || 0 }}</div>
                <div class="stat-unit">件</div>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-icon info">
                <el-icon><PieChart /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-label">滞留率</div>
                <div class="stat-value info">{{ dailyStats.retention_rate || 0 }}%</div>
                <div class="stat-unit">占比</div>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-icon danger">
                <el-icon><Warning /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-label">超时率</div>
                <div class="stat-value danger">{{ dailyStats.overdue_rate || 0 }}%</div>
                <div class="stat-unit">占比</div>
              </div>
            </div>
            <div class="stat-card">
              <div class="stat-icon success">
                <el-icon><Money /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-label">保管费收入</div>
                <div class="stat-value success">¥{{ dailyStats.storage_fee_total?.toFixed(2) || '0.00' }}</div>
                <div class="stat-unit">今日</div>
              </div>
            </div>
          </div>
        </div>
      </el-tab-pane>

      <el-tab-pane label="月度分析" name="monthly">
        <div class="stats-content">
          <div class="filter-bar">
            <el-date-picker
              v-model="monthlyDate"
              type="month"
              placeholder="选择月份"
              style="width: 200px"
              value-format="YYYY-MM"
              @change="loadMonthlyStats"
            />
            <div style="flex: 1"></div>
            <el-button type="primary" @click="exportReport">
              <el-icon><Download /></el-icon>
              导出PDF报表
            </el-button>
          </div>

          <div class="stats-cards">
            <div class="stat-card big">
              <div class="stat-icon primary">
                <el-icon><Box /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-label">入库总量</div>
                <div class="stat-value primary">{{ monthlyStats.inbound_total || 0 }}</div>
                <div class="stat-unit">件</div>
              </div>
            </div>
            <div class="stat-card big">
              <div class="stat-icon success">
                <el-icon><Goods /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-label">出库总量</div>
                <div class="stat-value success">{{ monthlyStats.outbound_total || 0 }}</div>
                <div class="stat-unit">件</div>
              </div>
            </div>
            <div class="stat-card big">
              <div class="stat-icon warning">
                <el-icon><DataAnalysis /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-label">平均滞留率</div>
                <div class="stat-value warning">{{ monthlyStats.avg_retention_rate || 0 }}%</div>
                <div class="stat-unit">月度</div>
              </div>
            </div>
            <div class="stat-card big">
              <div class="stat-icon danger">
                <el-icon><TrendCharts /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-label">平均超时率</div>
                <div class="stat-value danger">{{ monthlyStats.avg_overdue_rate || 0 }}%</div>
                <div class="stat-unit">月度</div>
              </div>
            </div>
          </div>

          <div class="chart-card">
            <div class="chart-title">月度出入库趋势</div>
            <div ref="monthlyChartRef" class="chart-container"></div>
          </div>

          <div class="table-container">
            <div class="table-title">快递公司费用汇总</div>
            <el-table :data="monthlyStats.by_company || []" style="width: 100%">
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
              <el-table-column prop="count" label="业务笔数" width="100" />
            </el-table>
          </div>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { 
  Download, Upload, Clock, PieChart, Warning, Money,
  Box, Goods, DataAnalysis, TrendCharts
} from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import dayjs from 'dayjs'

const activeTab = ref('daily')
const dailyDate = ref(dayjs().format('YYYY-MM-DD'))
const monthlyDate = ref(dayjs().format('YYYY-MM'))
const dailyStats = reactive<any>({})
const monthlyStats = reactive<any>({})
const monthlyChartRef = ref<HTMLElement>()

async function loadDailyStats() {
  try {
    const result = await window.api.getDailyStats(dailyDate.value)
    Object.assign(dailyStats, result)
  } catch (error) {
    ElMessage.error('加载失败')
  }
}

async function loadMonthlyStats() {
  try {
    const result = await window.api.getMonthlyStats(monthlyDate.value)
    Object.assign(monthlyStats, result)
    nextTick(() => {
      initMonthlyChart()
    })
  } catch (error) {
    ElMessage.error('加载失败')
  }
}

function initMonthlyChart() {
  if (!monthlyChartRef.value) return
  
  const chart = echarts.init(monthlyChartRef.value)
  
  const dailyData = monthlyStats.daily_data || []
  const dates = dailyData.map((d: any) => d.stat_date.slice(5))
  const inboundData = dailyData.map((d: any) => d.inbound_count)
  const outboundData = dailyData.map((d: any) => d.outbound_count)
  
  const option = {
    tooltip: {
      trigger: 'axis'
    },
    legend: {
      data: ['入库量', '出库量'],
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
      data: dates
    },
    yAxis: {
      type: 'value'
    },
    series: [
      {
        name: '入库量',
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
        name: '出库量',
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
  
  const handleResize = () => chart.resize()
  window.addEventListener('resize', handleResize)
}

async function exportReport() {
  try {
    const result = await window.api.exportMonthlyReport(monthlyDate.value)
    if (result.success) {
      ElMessage.success(`报表已导出到：${result.file_path}`)
    }
  } catch (error) {
    ElMessage.error('导出失败')
  }
}

onMounted(() => {
  loadDailyStats()
  loadMonthlyStats()
})
</script>

<style scoped>
.stats-content {
  padding: 0;
}

.filter-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  align-items: center;
}

.stats-cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 24px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.08);
}

.stat-card.big {
  padding: 32px;
}

.stat-icon {
  width: 64px;
  height: 64px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  color: #fff;
}

.stat-icon.primary {
  background: linear-gradient(135deg, #66b1ff 0%, #409eff 100%);
}

.stat-icon.success {
  background: linear-gradient(135deg, #95d475 0%, #67c23a 100%);
}

.stat-icon.warning {
  background: linear-gradient(135deg, #f3d19e 0%, #e6a23c 100%);
}

.stat-icon.danger {
  background: linear-gradient(135deg, #f78989 0%, #f56c6c 100%);
}

.stat-icon.info {
  background: linear-gradient(135deg, #909399 0%, #606266 100%);
}

.stat-info {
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

.stat-value.warning {
  color: #e6a23c;
}

.stat-value.danger {
  color: #f56c6c;
}

.stat-value.info {
  color: #606266;
}

.stat-unit {
  font-size: 12px;
  color: #c0c4cc;
  margin-top: 4px;
}

.chart-card {
  background: #fff;
  border-radius: 8px;
  padding: 24px;
  margin-bottom: 20px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.08);
}

.chart-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 16px;
  color: #303133;
}

.chart-container {
  height: 320px;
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
