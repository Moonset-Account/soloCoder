<script setup lang="ts">
const { login } = useAuth()
const { success, error } = useNotification()

const username = ref('')
const password = ref('')
const loading = ref(false)
const errors = ref<{ username?: string; password?: string }>({})

const validate = () => {
  errors.value = {}
  
  if (!username.value.trim()) {
    errors.value.username = '请输入用户名'
  }
  
  if (!password.value.trim()) {
    errors.value.password = '请输入密码'
  }
  
  return Object.keys(errors.value).length === 0
}

definePageMeta({
  layout: false
})

const handleLogin = async () => {
  if (!validate()) return
  
  loading.value = true
  try {
    const result = await login(username.value, password.value)
    if (result) {
      success('登录成功')
      navigateTo('/')
    } else {
      error('用户名或密码错误')
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div style="min-height: 100vh; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);">
    <div class="card" style="width: 100%; max-width: 400px; margin: 1rem;">
      <div class="card-header" style="text-align: center; padding-top: 2rem;">
        <span style="font-size: 3rem;">🚀</span>
        <h1 style="font-size: 1.5rem; font-weight: 700; margin-top: 1rem; margin-bottom: 0.5rem;">样品寄送追踪系统</h1>
        <p style="color: #6b7280; margin: 0; font-size: 0.875rem;">外贸样品寄送管理平台</p>
      </div>

      <div class="card-body">
        <form @submit.prevent="handleLogin">
          <div class="form-group">
            <label class="form-label">用户名</label>
            <input
              v-model="username"
              type="text"
              class="form-input"
              :class="{ 'border-red-500': errors.username }"
              placeholder="请输入用户名"
            />
            <p v-if="errors.username" class="form-error">{{ errors.username }}</p>
          </div>

          <div class="form-group">
            <label class="form-label">密码</label>
            <input
              v-model="password"
              type="password"
              class="form-input"
              :class="{ 'border-red-500': errors.password }"
              placeholder="请输入密码"
              @keyup.enter="handleLogin"
            />
            <p v-if="errors.password" class="form-error">{{ errors.password }}</p>
          </div>

          <button
            type="submit"
            class="btn btn-primary"
            style="width: 100%; padding: 0.75rem;"
            :disabled="loading"
          >
            <ClientOnly>
              <span v-if="loading" class="loading-spinner" style="margin-right: 0.5rem;"></span>
            </ClientOnly>
            {{ loading ? '登录中...' : '登 录' }}
          </button>
        </form>

        <div style="margin-top: 1.5rem; padding-top: 1.5rem; border-top: 1px solid #e5e7eb;">
          <p style="font-size: 0.75rem; color: #6b7280; margin-bottom: 0.75rem;">测试账号：</p>
          <div style="display: flex; flex-direction: column; gap: 0.5rem; font-size: 0.75rem; color: #4b5563;">
            <p>👑 管理员: admin / admin123</p>
            <p>👤 执行者: executor / user123</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
