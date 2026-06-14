import { createRouter, createWebHashHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    meta: { requiresAuth: true },
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard.vue'),
        meta: { title: '首页概览', icon: 'DataLine' }
      },
      {
        path: 'inbound',
        name: 'Inbound',
        component: () => import('@/views/Inbound.vue'),
        meta: { title: '入库管理', icon: 'Download', roles: ['admin', 'courier'] }
      },
      {
        path: 'pickup',
        name: 'Pickup',
        component: () => import('@/views/Pickup.vue'),
        meta: { title: '取件服务', icon: 'Goods' }
      },
      {
        path: 'parcels',
        name: 'Parcels',
        component: () => import('@/views/Parcels.vue'),
        meta: { title: '包裹管理', icon: 'Box', roles: ['admin', 'courier'] }
      },
      {
        path: 'lockers',
        name: 'Lockers',
        component: () => import('@/views/Lockers.vue'),
        meta: { title: '柜格管理', icon: 'Grid', roles: ['admin'] }
      },
      {
        path: 'returns',
        name: 'Returns',
        component: () => import('@/views/Returns.vue'),
        meta: { title: '退件管理', icon: 'RefreshLeft' }
      },
      {
        path: 'finance',
        name: 'Finance',
        component: () => import('@/views/Finance.vue'),
        meta: { title: '财务管理', icon: 'Money', roles: ['admin'] }
      },
      {
        path: 'workorders',
        name: 'WorkOrders',
        component: () => import('@/views/WorkOrders.vue'),
        meta: { title: '异常工单', icon: 'Warning', roles: ['admin'] }
      },
      {
        path: 'stats',
        name: 'Stats',
        component: () => import('@/views/Stats.vue'),
        meta: { title: '统计报表', icon: 'TrendCharts', roles: ['admin'] }
      },
      {
        path: 'users',
        name: 'Users',
        component: () => import('@/views/Users.vue'),
        meta: { title: '用户管理', icon: 'User', roles: ['admin'] }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.beforeEach(async (to, from, next) => {
  const userStore = useUserStore()
  
  if (!userStore.isLoggedIn) {
    await userStore.fetchCurrentUser()
  }
  
  if (to.meta.requiresAuth !== false && !userStore.isLoggedIn) {
    next('/login')
    return
  }
  
  if (to.path === '/login' && userStore.isLoggedIn) {
    next('/')
    return
  }
  
  if (to.meta.roles) {
    const roles = to.meta.roles as string[]
    if (!userStore.hasPermission(roles)) {
      next('/dashboard')
      return
    }
  }
  
  next()
})

export default router
