<script setup lang="ts">
const authStore = useAuthStore()
const router = useRouter()

const username = ref('')
const password = ref('')
const errorMessage = ref('')
const loading = ref(false)

async function handleLogin() {
  errorMessage.value = ''
  
  if (!username.value.trim()) {
    errorMessage.value = '请输入用户名'
    return
  }
  
  if (!password.value.trim()) {
    errorMessage.value = '请输入密码'
    return
  }
  
  loading.value = true
  
  try {
    const success = await authStore.login(username.value, password.value)
    if (success) {
      await router.push('/weighing')
    } else {
      errorMessage.value = '登录失败，请重试'
    }
  } catch (e: any) {
    errorMessage.value = e.message || '登录失败'
  } finally {
    loading.value = false
  }
}

function fillAdmin() {
  username.value = 'admin'
  password.value = 'admin123'
}

function fillWorker() {
  username.value = 'worker'
  password.value = 'worker123'
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-primary-50 to-green-100 flex items-center justify-center p-4">
    <div class="w-full max-w-md">
      <div class="card p-8 animate-slide-in-up">
        <div class="text-center mb-8">
          <div class="text-6xl mb-4">🍎</div>
          <h1 class="text-2xl font-bold text-gray-800">果园产地直发</h1>
          <p class="text-gray-500 mt-2">称重贴标一体化工具</p>
        </div>
        
        <form @submit.prevent="handleLogin" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">用户名</label>
            <input
              v-model="username"
              type="text"
              class="input-field"
              placeholder="请输入用户名"
              autocomplete="username"
            />
          </div>
          
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">密码</label>
            <input
              v-model="password"
              type="password"
              class="input-field"
              placeholder="请输入密码"
              autocomplete="current-password"
              @keyup.enter="handleLogin"
            />
          </div>
          
          <div v-if="errorMessage" class="text-red-600 text-sm bg-red-50 p-3 rounded-lg">
            {{ errorMessage }}
          </div>
          
          <button
            type="submit"
            class="btn-primary w-full"
            :disabled="loading"
          >
            <span v-if="loading">登录中...</span>
            <span v-else>登录</span>
          </button>
        </form>
        
        <div class="mt-6 pt-6 border-t border-gray-100">
          <p class="text-sm text-gray-500 text-center mb-3">演示账号</p>
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              @click="fillAdmin"
              class="btn-secondary text-sm"
            >
              管理员
            </button>
            <button
              type="button"
              @click="fillWorker"
              class="btn-secondary text-sm"
            >
              执行者
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
