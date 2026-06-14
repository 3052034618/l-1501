<template>
  <el-container class="main-container">
    <el-aside width="240px" class="sidebar">
      <div class="logo-section">
        <el-icon :size="32" color="#409eff"><Box /></el-icon>
        <span class="logo-text">快件驿站</span>
      </div>
      
      <el-menu
        :default-active="activeMenu"
        class="sidebar-menu"
        background-color="transparent"
        text-color="#e0e0e0"
        active-text-color="#409eff"
        :collapse="false"
        @select="handleMenuSelect"
      >
        <template v-for="item in menuItems" :key="item.path">
          <el-menu-item v-if="!item.children" :index="item.path">
            <el-icon><component :is="item.icon" /></el-icon>
            <span>{{ item.title }}</span>
          </el-menu-item>
          
          <el-sub-menu v-else :index="item.path">
            <template #title>
              <el-icon><component :is="item.icon" /></el-icon>
              <span>{{ item.title }}</span>
            </template>
            <el-menu-item 
              v-for="child in item.children" 
              :key="child.path" 
              :index="child.path"
            >
              {{ child.title }}
            </el-menu-item>
          </el-sub-menu>
        </template>
      </el-menu>
    </el-aside>
    
    <el-container>
      <el-header class="header">
        <div class="header-left">
          <span class="page-title">{{ currentPageTitle }}</span>
        </div>
        
        <div class="header-right">
          <el-tooltip content="刷新" placement="bottom">
            <el-icon class="header-icon" @click="refresh"><Refresh /></el-icon>
          </el-tooltip>
          
          <el-dropdown @command="handleCommand">
            <div class="user-info">
              <el-avatar :size="32" :icon="UserFilled" />
              <span class="username">{{ userStore.user?.real_name }}</span>
              <el-icon><CaretBottom /></el-icon>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item disabled>
                  角色：{{ roleLabels[userStore.user?.role || ''] }}
                </el-dropdown-item>
                <el-dropdown-item divided command="logout">
                  <el-icon><SwitchButton /></el-icon>退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>
      
      <el-main class="main-content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { 
  Box, DataLine, Download, Goods, Grid, 
  RefreshLeft, Money, Warning, TrendCharts, 
  User, Refresh, UserFilled, CaretBottom, SwitchButton
} from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const roleLabels: Record<string, string> = {
  admin: '管理员',
  courier: '快递员',
  user: '普通用户'
}

const activeMenu = computed(() => route.path)
const currentPageTitle = computed(() => route.meta.title as string || '')

const allMenuItems = [
  { path: '/dashboard', title: '首页概览', icon: 'DataLine', roles: ['admin', 'courier', 'user'] },
  { path: '/inbound', title: '入库管理', icon: 'Download', roles: ['admin', 'courier'] },
  { path: '/pickup', title: '取件服务', icon: 'Goods', roles: ['admin', 'courier', 'user'] },
  { path: '/parcels', title: '包裹管理', icon: 'Box', roles: ['admin', 'courier'] },
  { path: '/lockers', title: '柜格管理', icon: 'Grid', roles: ['admin'] },
  { path: '/returns', title: '退件管理', icon: 'RefreshLeft', roles: ['admin', 'courier', 'user'] },
  { path: '/finance', title: '财务管理', icon: 'Money', roles: ['admin'] },
  { path: '/workorders', title: '异常工单', icon: 'Warning', roles: ['admin'] },
  { path: '/stats', title: '统计报表', icon: 'TrendCharts', roles: ['admin'] },
  { path: '/users', title: '用户管理', icon: 'User', roles: ['admin'] }
]

const menuItems = computed(() => {
  return allMenuItems.filter(item => {
    if (!item.roles) return true
    return item.roles.includes(userStore.user?.role || '')
  })
})

function handleMenuSelect(index: string) {
  router.push(index)
}

function refresh() {
  window.location.reload()
}

function handleCommand(command: string) {
  if (command === 'logout') {
    ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }).then(async () => {
      await userStore.logout()
      router.push('/login')
    }).catch(() => {})
  }
}
</script>

<style scoped>
.main-container {
  height: 100vh;
}

.sidebar {
  background: linear-gradient(180deg, #1f2937 0%, #111827 100%);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.logo-section {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.logo-text {
  font-size: 18px;
  font-weight: 600;
  color: #fff;
}

.sidebar-menu {
  flex: 1;
  border-right: none;
  padding-top: 10px;
}

.sidebar-menu .el-menu-item,
.sidebar-menu .el-sub-menu__title {
  height: 48px;
  line-height: 48px;
  margin: 2px 8px;
  border-radius: 6px;
}

.sidebar-menu .el-menu-item:hover,
.sidebar-menu .el-sub-menu__title:hover {
  background-color: rgba(255, 255, 255, 0.05) !important;
}

.sidebar-menu .el-menu-item.is-active {
  background-color: rgba(64, 158, 255, 0.15) !important;
}

.header {
  background: #fff;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
  height: 60px;
}

.page-title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 20px;
}

.header-icon {
  font-size: 20px;
  color: #606266;
  cursor: pointer;
  transition: color 0.3s;
}

.header-icon:hover {
  color: #409eff;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: background-color 0.3s;
}

.user-info:hover {
  background-color: #f5f7fa;
}

.username {
  font-size: 14px;
  color: #303133;
}

.main-content {
  padding: 0;
  background: #f5f7fa;
  overflow: auto;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
