<template>
  <div class="page-container">
    <div class="page-header">
      <span class="page-title">用户管理</span>
      <el-button type="primary" @click="showCreateDialog">
        <el-icon><Plus /></el-icon>
        新增用户
      </el-button>
    </div>

    <div class="filter-bar table-container">
      <el-input
        v-model="searchForm.keyword"
        placeholder="搜索用户名/姓名/电话"
        clearable
        style="width: 240px"
        @keyup.enter="search"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
      
      <el-select v-model="searchForm.role" placeholder="用户角色" clearable style="width: 140px">
        <el-option label="管理员" value="admin" />
        <el-option label="快递员" value="courier" />
        <el-option label="普通用户" value="user" />
      </el-select>
      
      <el-button type="primary" @click="search">
        <el-icon><Search /></el-icon>搜索
      </el-button>
      
      <el-button @click="resetSearch">
        <el-icon><Refresh /></el-icon>重置
      </el-button>
    </div>

    <div class="table-container">
      <el-table :data="userList" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="username" label="用户名" width="140" />
        <el-table-column prop="real_name" label="姓名" width="120" />
        <el-table-column label="角色" width="120">
          <template #default="{ row }">
            <el-tag :type="roleType[row.role]">{{ roleLabels[row.role] }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="phone" label="联系电话" width="140" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'info'" size="small">
              {{ row.status === 'active' ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180" />
        <el-table-column label="操作" width="240" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link size="small" @click="editUser(row)">编辑</el-button>
            <el-button type="warning" link size="small" @click="resetPassword(row)">重置密码</el-button>
            <el-button 
              v-if="row.status === 'active'"
              type="danger" 
              link 
              size="small"
              @click="toggleStatus(row)"
            >
              禁用
            </el-button>
            <el-button 
              v-else
              type="success" 
              link 
              size="small"
              @click="toggleStatus(row)"
            >
              启用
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
          @current-change="loadUsers"
          @size-change="handleSizeChange"
        />
      </div>
    </div>

    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑用户' : '新增用户'" width="500px">
      <el-form :model="userForm" :rules="userRules" ref="userFormRef" label-width="100px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="userForm.username" :disabled="isEdit" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item v-if="!isEdit" label="初始密码" prop="password">
          <el-input v-model="userForm.password" placeholder="请输入初始密码" show-password />
        </el-form-item>
        <el-form-item label="姓名" prop="real_name">
          <el-input v-model="userForm.real_name" placeholder="请输入真实姓名" />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="userForm.role" placeholder="请选择角色" style="width: 100%">
            <el-option label="管理员" value="admin" />
            <el-option label="快递员" value="courier" />
            <el-option label="普通用户" value="user" />
          </el-select>
        </el-form-item>
        <el-form-item label="联系电话" prop="phone">
          <el-input v-model="userForm.phone" placeholder="请输入联系电话" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitUser">{{ isEdit ? '保存' : '创建' }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { Search, Refresh, Plus } from '@element-plus/icons-vue'

const userList = ref<any[]>([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const dialogVisible = ref(false)
const isEdit = ref(false)
const userFormRef = ref<FormInstance>()

const searchForm = reactive({
  keyword: '',
  role: ''
})

const userForm = reactive({
  id: 0,
  username: '',
  password: '',
  real_name: '',
  role: '',
  phone: ''
})

const userRules: FormRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  real_name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }]
}

const roleLabels: Record<string, string> = {
  admin: '管理员',
  courier: '快递员',
  user: '普通用户'
}

const roleType: Record<string, string> = {
  admin: 'danger',
  courier: 'warning',
  user: 'info'
}

async function loadUsers() {
  loading.value = true
  try {
    const params: any = {
      page: page.value,
      pageSize: pageSize.value
    }
    
    if (searchForm.keyword) {
      params.keyword = searchForm.keyword
    }
    if (searchForm.role) {
      params.role = searchForm.role
    }
    
    const result = await window.api.getUserList(params)
    userList.value = result.list
    total.value = result.total
  } catch (error) {
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

function handleSizeChange() {
  page.value = 1
  loadUsers()
}

function search() {
  page.value = 1
  loadUsers()
}

function resetSearch() {
  searchForm.keyword = ''
  searchForm.role = ''
  page.value = 1
  loadUsers()
}

function showCreateDialog() {
  isEdit.value = false
  userForm.id = 0
  userForm.username = ''
  userForm.password = ''
  userForm.real_name = ''
  userForm.role = ''
  userForm.phone = ''
  dialogVisible.value = true
}

function editUser(row: any) {
  isEdit.value = true
  userForm.id = row.id
  userForm.username = row.username
  userForm.real_name = row.real_name
  userForm.role = row.role
  userForm.phone = row.phone
  dialogVisible.value = true
}

async function submitUser() {
  if (!userFormRef.value) return
  
  const rules = isEdit.value ? { ...userRules } : userRules
  if (isEdit.value) {
    delete rules.password
    delete rules.username
  }
  
  const valid = await userFormRef.value.validate().catch(() => false)
  if (!valid) return
  
  try {
    if (isEdit.value) {
      await window.api.updateUser(userForm)
      ElMessage.success('更新成功')
    } else {
      await window.api.createUser(userForm)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    loadUsers()
  } catch (error) {
    ElMessage.error('操作失败')
  }
}

async function resetPassword(row: any) {
  try {
    await ElMessageBox.confirm(
      `确定要重置用户 ${row.username} 的密码为 123456 吗？`,
      '提示',
      { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
    )
    await window.api.updateUser({ id: row.id, password: '123456' })
    ElMessage.success('密码已重置为 123456')
  } catch {
    // 用户取消
  }
}

async function toggleStatus(row: any) {
  const newStatus = row.status === 'active' ? 'disabled' : 'active'
  const action = newStatus === 'active' ? '启用' : '禁用'
  
  try {
    await ElMessageBox.confirm(
      `确定要${action}用户 ${row.username} 吗？`,
      '提示',
      { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
    )
    await window.api.updateUser({ id: row.id, status: newStatus })
    ElMessage.success(`${action}成功`)
    loadUsers()
  } catch {
    // 用户取消
  }
}

onMounted(() => {
  loadUsers()
})
</script>
