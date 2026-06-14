<template>
  <div class="page-container">
    <div class="pickup-container">
      <div class="pickup-main">
        <div class="pickup-card">
          <div class="card-header">
            <el-icon :size="32" color="#409eff"><Goods /></el-icon>
            <h2>取件服务</h2>
          </div>
          
          <div class="pickup-input-section">
            <div class="input-label">请输入取件码</div>
            <div class="code-inputs">
              <el-input
                v-for="(_, index) in 6"
                :key="index"
                :ref="el => setInputRef(el, index)"
                v-model="codeDigits[index]"
                type="text"
                maxlength="1"
                class="code-input"
                @input="handleInput(index, $event)"
                @keydown="handleKeydown(index, $event)"
                @focus="handleFocus(index)"
              />
            </div>
            
            <div class="input-tips">
              <el-icon><InfoFilled /></el-icon>
              <span>请输入6位取件码，或扫描取件码二维码</span>
            </div>
            
            <el-button 
              type="primary" 
              size="large" 
              class="pickup-btn"
              :loading="picking"
              @click="handlePickup"
            >
              确认取件
            </el-button>
          </div>
        </div>

        <div class="result-card" v-if="pickupResult">
          <div class="result-header" :class="{ success: pickupResult.success, error: !pickupResult.success }">
            <el-icon v-if="pickupResult.success" :size="48"><CircleCheck /></el-icon>
            <el-icon v-else :size="48"><CircleClose /></el-icon>
            <span class="result-text">{{ pickupResult.message }}</span>
          </div>
          
          <div v-if="pickupResult.success && pickupResult.parcel" class="result-details">
            <div class="detail-item">
              <span class="label">运单号</span>
              <span class="value">{{ pickupResult.parcel.waybill_no }}</span>
            </div>
            <div class="detail-item">
              <span class="label">收件人</span>
              <span class="value">{{ pickupResult.parcel.recipient_name }}</span>
            </div>
            <div class="detail-item">
              <span class="label">柜格</span>
              <span class="value">{{ pickupResult.parcel.locker_no }}</span>
            </div>
            <div class="detail-item" v-if="pickupResult.storageFee > 0">
              <span class="label">保管费</span>
              <span class="value fee">¥{{ pickupResult.storageFee.toFixed(2) }}</span>
            </div>
          </div>
          
          <div v-if="pickupResult.locked" class="lock-warning">
            <el-icon :size="20"><Warning /></el-icon>
            <span>取件已锁定，请联系管理员或拨打客服电话</span>
          </div>
          
          <div v-if="pickupResult.attempts" class="attempts-info">
            剩余尝试次数：{{ 3 - pickupResult.attempts }} 次
          </div>
        </div>
      </div>

      <div class="pickup-side">
        <div class="side-card">
          <div class="side-title">
            <el-icon><QrCode /></el-icon>
            <span>扫码取件</span>
          </div>
          <div class="qr-placeholder">
            <el-icon :size="80" color="#c0c4cc"><QrCode /></el-icon>
            <p>扫描取件码二维码</p>
            <p>快速完成取件</p>
          </div>
        </div>
        
        <div class="side-card">
          <div class="side-title">
            <el-icon><QuestionFilled /></el-icon>
            <span>取件帮助</span>
          </div>
          <div class="help-list">
            <div class="help-item">
              <el-icon :size="16" color="#409eff"><Phone /></el-icon>
              <span>客服电话：400-888-8888</span>
            </div>
            <div class="help-item">
              <el-icon :size="16" color="#67c23a"><Clock /></el-icon>
              <span>营业时间：08:00 - 22:00</span>
            </div>
            <div class="help-item">
              <el-icon :size="16" color="#e6a23c"><WarningFilled /></el-icon>
              <span>超过48小时将收取保管费</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, nextTick, onMounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { 
  Goods, InfoFilled, CircleCheck, CircleClose,
  Warning, QrCode, QuestionFilled, Phone, Clock, WarningFilled
} from '@element-plus/icons-vue'

const codeDigits = reactive<string[]>(['', '', '', '', '', ''])
const inputRefs = ref<any[]>([])
const picking = ref(false)
const pickupResult = ref<any>(null)

function setInputRef(el: any, index: number) {
  if (el) {
    inputRefs.value[index] = el
  }
}

function handleInput(index: number, event: any) {
  const value = event.target.value
  
  if (!/^\d*$/.test(value)) {
    codeDigits[index] = ''
    return
  }
  
  if (value.length > 1) {
    codeDigits[index] = value.slice(-1)
  }
  
  if (value && index < 5) {
    nextTick(() => {
      inputRefs.value[index + 1]?.focus()
    })
  }
  
  if (value && index === 5) {
    handlePickup()
  }
}

function handleKeydown(index: number, event: KeyboardEvent) {
  if (event.key === 'Backspace' && !codeDigits[index] && index > 0) {
    nextTick(() => {
      inputRefs.value[index - 1]?.focus()
    })
  }
  
  if (event.key === 'ArrowLeft' && index > 0) {
    inputRefs.value[index - 1]?.focus()
  }
  
  if (event.key === 'ArrowRight' && index < 5) {
    inputRefs.value[index + 1]?.focus()
  }
}

function handleFocus(index: number) {
  nextTick(() => {
    const input = inputRefs.value[index]
    if (input) {
      input.select()
    }
  })
}

watch(codeDigits, () => {
  pickupResult.value = null
}, { deep: true })

async function handlePickup() {
  const code = codeDigits.join('')
  
  if (code.length !== 6) {
    ElMessage.warning('请输入完整的6位取件码')
    return
  }
  
  picking.value = true
  try {
    const result = await window.api.pickupParcel(code)
    pickupResult.value = result
    
    if (result.success) {
      ElMessage.success('取件成功')
      
      setTimeout(() => {
        codeDigits.fill('')
        pickupResult.value = null
        nextTick(() => {
          inputRefs.value[0]?.focus()
        })
      }, 3000)
    } else {
      ElMessage.error(result.message)
    }
  } catch (error) {
    ElMessage.error('取件失败，请重试')
    pickupResult.value = { success: false, message: '取件失败' }
  } finally {
    picking.value = false
  }
}

onMounted(() => {
  nextTick(() => {
    inputRefs.value[0]?.focus()
  })
})
</script>

<style scoped>
.pickup-container {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 20px;
  max-width: 1000px;
  margin: 0 auto;
}

.pickup-main {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.pickup-card {
  background: #fff;
  border-radius: 12px;
  padding: 40px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.08);
}

.card-header {
  text-align: center;
  margin-bottom: 40px;
}

.card-header h2 {
  font-size: 24px;
  font-weight: 600;
  color: #303133;
  margin-top: 12px;
}

.pickup-input-section {
  max-width: 400px;
  margin: 0 auto;
}

.input-label {
  text-align: center;
  font-size: 16px;
  color: #606266;
  margin-bottom: 24px;
}

.code-inputs {
  display: flex;
  gap: 12px;
  justify-content: center;
  margin-bottom: 24px;
}

.code-input {
  width: 50px !important;
  height: 60px;
  text-align: center;
  font-size: 24px;
  font-weight: 600;
}

.code-input :deep(.el-input__inner) {
  text-align: center;
  font-size: 24px;
  font-weight: 600;
  padding: 0;
}

.input-tips {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 12px;
  color: #909399;
  margin-bottom: 32px;
}

.pickup-btn {
  width: 100%;
  height: 48px;
  font-size: 16px;
}

.result-card {
  background: #fff;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.08);
}

.result-header {
  padding: 24px;
  text-align: center;
  color: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.result-header.success {
  background: linear-gradient(135deg, #67c23a 0%, #85ce61 100%);
}

.result-header.error {
  background: linear-gradient(135deg, #f56c6c 0%, #f78989 100%);
}

.result-text {
  font-size: 20px;
  font-weight: 600;
}

.result-details {
  padding: 24px;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  padding: 12px 0;
  border-bottom: 1px solid #f0f0f0;
}

.detail-item:last-child {
  border-bottom: none;
}

.detail-item .label {
  color: #909399;
}

.detail-item .value {
  font-weight: 500;
  color: #303133;
}

.detail-item .fee {
  color: #f56c6c;
  font-weight: 600;
}

.lock-warning {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 16px;
  background: #fef0f0;
  color: #f56c6c;
  font-size: 14px;
}

.attempts-info {
  text-align: center;
  padding: 12px;
  color: #e6a23c;
  font-size: 14px;
}

.pickup-side {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.side-card {
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.08);
}

.side-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 20px;
}

.qr-placeholder {
  text-align: center;
  padding: 20px 0;
  color: #909399;
}

.qr-placeholder p {
  margin: 8px 0;
  font-size: 14px;
}

.help-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.help-item {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  color: #606266;
}
</style>
