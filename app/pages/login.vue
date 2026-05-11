<template>
  <div class="login-container">
    <div class="login-card">
      <div class="login-header">
        <div class="logo-icon">📦</div>
        <h1>跨境物流补货建议与库存预估工具</h1>
        <p>请登录您的账户</p>
      </div>

      <form @submit.prevent="handleLogin" class="login-form">
        <div class="form-group">
          <label class="form-label">用户名</label>
          <input 
            v-model="form.username" 
            type="text" 
            class="form-input" 
            placeholder="请输入用户名"
            :class="{ 'form-input-error': errors.username }"
          />
          <div v-if="errors.username" class="form-error">{{ errors.username }}</div>
        </div>

        <div class="form-group">
          <label class="form-label">密码</label>
          <input 
            v-model="form.password" 
            type="password" 
            class="form-input" 
            placeholder="请输入密码"
            :class="{ 'form-input-error': errors.password }"
          />
          <div v-if="errors.password" class="form-error">{{ errors.password }}</div>
        </div>

        <div v-if="errorMessage" class="alert alert-danger">{{ errorMessage }}</div>

        <button type="submit" class="btn btn-primary btn-lg" :disabled="loading">
          <span v-if="loading" class="spinner" style="width: 16px; height: 16px; border-width: 2px; margin-right: 8px;"></span>
          {{ loading ? '登录中...' : '登录' }}
        </button>
      </form>

      <div class="login-tips">
        <p>测试账号：</p>
        <ul>
          <li><strong>管理员</strong>：admin / admin123</li>
          <li><strong>仓库管理员</strong>：warehouse / warehouse123</li>
          <li><strong>执行人员</strong>：operator / operator123</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup>
const { login } = useAuth()
const router = useRouter()

const form = ref({
  username: '',
  password: ''
})

const errors = ref({
  username: '',
  password: ''
})

const errorMessage = ref('')
const loading = ref(false)

const validate = () => {
  errors.value = {
    username: '',
    password: ''
  }
  
  let isValid = true
  
  if (!form.value.username.trim()) {
    errors.value.username = '请输入用户名'
    isValid = false
  }
  
  if (!form.value.password.trim()) {
    errors.value.password = '请输入密码'
    isValid = false
  }
  
  return isValid
}

const handleLogin = async () => {
  if (!validate()) return
  
  loading.value = true
  errorMessage.value = ''
  
  try {
    const result = await login(form.value.username, form.value.password)
    
    if (result.success) {
      router.push('/')
    } else {
      errorMessage.value = result.message || '登录失败'
    }
  } catch (error) {
    errorMessage.value = '登录请求失败，请稍后重试'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.login-card {
  background: white;
  border-radius: 16px;
  padding: 40px;
  width: 100%;
  max-width: 420px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.login-header {
  text-align: center;
  margin-bottom: 32px;
}

.logo-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.login-header h1 {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.login-header p {
  color: var(--text-secondary);
  font-size: 14px;
}

.login-form {
  margin-bottom: 24px;
}

.login-form .btn {
  width: 100%;
  margin-top: 8px;
}

.form-input-error {
  border-color: var(--danger-color) !important;
}

.login-tips {
  padding: 16px;
  background: #f8fafc;
  border-radius: 8px;
  font-size: 13px;
  color: var(--text-secondary);
}

.login-tips p {
  margin-bottom: 8px;
  font-weight: 500;
}

.login-tips ul {
  list-style: none;
  padding-left: 0;
}

.login-tips li {
  margin-bottom: 4px;
}

@media (max-width: 480px) {
  .login-card {
    padding: 24px;
  }
  
  .login-header h1 {
    font-size: 18px;
  }
}
</style>
