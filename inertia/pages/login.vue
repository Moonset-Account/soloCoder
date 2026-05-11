<script setup lang="ts">
import { useForm, Head } from '@inertiajs/vue3'
import { ref } from 'vue'

defineProps<{
  demoAccounts: { email: string; password: string; role: string }[]
}>()

const form = useForm({
  email: 'admin@example.com',
  password: 'admin123',
})

const showPassword = ref(false)

const submit = () => {
  form.post(route('auth.login'))
}

const useDemo = (email: string, password: string) => {
  form.email = email
  form.password = password
}
</script>

<template>
  <Head title="登录" />
  
  <div class="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4">
    <div class="w-full max-w-md">
      <div class="text-center mb-8">
        <div class="flex justify-center mb-4">
          <div class="w-16 h-16 bg-indigo-600 rounded-xl flex items-center justify-center">
            <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
          </div>
        </div>
        <h1 class="text-2xl font-bold text-gray-900">激活码授权管理系统</h1>
        <p class="text-gray-500 mt-2">请登录以继续</p>
      </div>
      
      <div class="bg-white shadow-xl rounded-2xl p-8 border border-gray-100">
        <form @submit.prevent="submit" class="space-y-6">
          <div>
            <label for="email" class="label">邮箱</label>
            <input
              id="email"
              type="email"
              class="input"
              v-model="form.email"
              placeholder="请输入邮箱"
              required
            />
            <div v-if="form.errors.email" class="mt-1 text-sm text-red-600">
              {{ form.errors.email }}
            </div>
          </div>
          
          <div>
            <label for="password" class="label">密码</label>
            <div class="relative">
              <input
                id="password"
                :type="showPassword ? 'text' : 'password'"
                class="input pr-10"
                v-model="form.password"
                placeholder="请输入密码"
                required
              />
              <button
                type="button"
                @click="showPassword = !showPassword"
                class="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
              >
                <svg v-if="!showPassword" class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                <svg v-else class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                </svg>
              </button>
            </div>
            <div v-if="form.errors.password" class="mt-1 text-sm text-red-600">
              {{ form.errors.password }}
            </div>
          </div>
          
          <div>
            <button
              type="submit"
              class="w-full btn-primary py-3"
              :disabled="form.processing"
            >
              <span v-if="form.processing" class="flex items-center justify-center">
                <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                登录中...
              </span>
              <span v-else>登录</span>
            </button>
          </div>
        </form>
        
        <div class="mt-8">
          <div class="text-center text-sm text-gray-500 mb-4">演示账号</div>
          <div class="space-y-2">
            <button
              v-for="account in demoAccounts"
              :key="account.email"
              type="button"
              @click="useDemo(account.email, account.password)"
              class="w-full text-left px-4 py-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors flex justify-between items-center"
            >
              <span>
                <span class="font-medium text-gray-900">{{ account.role }}</span>
                <span class="text-gray-500 ml-2">{{ account.email }}</span>
              </span>
              <span class="text-xs text-indigo-600">点击使用</span>
            </button>
          </div>
        </div>
      </div>
      
      <p class="text-center text-gray-500 text-sm mt-6">
        演示密码: <code class="bg-gray-100 px-2 py-1 rounded text-gray-700">admin123</code>
      </p>
    </div>
  </div>
</template>
