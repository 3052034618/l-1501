import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useUserStore = defineStore('user', () => {
  const user = ref<any>(null)
  const isLoggedIn = computed(() => !!user.value)
  const role = computed(() => user.value?.role || '')

  async function login(username: string, password: string) {
    const result = await window.api.login(username, password)
    if (result.success) {
      user.value = result.user
      return true
    }
    return false
  }

  async function fetchCurrentUser() {
    const currentUser = await window.api.getCurrentUser()
    user.value = currentUser
    return currentUser
  }

  async function logout() {
    await window.api.logout()
    user.value = null
    return true
  }

  function hasPermission(requiredRole: string | string[]) {
    if (!user.value) return false
    if (Array.isArray(requiredRole)) {
      return requiredRole.includes(user.value.role)
    }
    return user.value.role === requiredRole
  }

  return {
    user,
    isLoggedIn,
    role,
    login,
    fetchCurrentUser,
    logout,
    hasPermission
  }
})
