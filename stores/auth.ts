import { defineStore } from 'pinia'
import type { User } from '~/types'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: '' as string,
    user: null as User | null,
    loading: false
  }),
  
  getters: {
    isAuthenticated: (state) => !!state.token && !!state.user,
    isAdmin: (state) => state.user?.role === 'admin',
    userName: (state) => state.user?.name || '',
    authHeaders: (state): Record<string, string> => {
      if (!state.token) return {}
      return {
        'Authorization': `Bearer ${state.token}`
      }
    }
  },
  
  actions: {
    async login(username: string, password: string) {
      this.loading = true
      try {
        const result: any = await $fetch('/api/auth/login', {
          method: 'POST',
          body: { username, password }
        })
        
        if (result && result.success) {
          this.token = result.data.token
          this.user = result.data.user
          this.saveToLocalStorage()
          return true
        }
        return false
      } catch (e: any) {
        throw new Error(e.data?.message || '登录失败')
      } finally {
        this.loading = false
      }
    },
    
    async logout() {
      try {
        await $fetch('/api/auth/logout', {
          method: 'POST',
          headers: this.authHeaders
        })
      } finally {
        this.clearAuth()
      }
    },
    
    async fetchCurrentUser() {
      if (!this.token) return false
      
      try {
        const result: any = await $fetch('/api/auth/me', {
          headers: this.authHeaders
        })
        
        if (result && result.success) {
          this.user = result.data
          return true
        }
        return false
      } catch {
        this.clearAuth()
        return false
      }
    },
    
    clearAuth() {
      this.token = ''
      this.user = null
      if (typeof window !== 'undefined') {
        localStorage.removeItem('orchard_auth_token')
        localStorage.removeItem('orchard_auth_user')
      }
    },
    
    saveToLocalStorage() {
      if (typeof window !== 'undefined') {
        localStorage.setItem('orchard_auth_token', this.token)
        localStorage.setItem('orchard_auth_user', JSON.stringify(this.user))
      }
    },
    
    loadFromLocalStorage() {
      if (typeof window !== 'undefined') {
        const token = localStorage.getItem('orchard_auth_token')
        const userStr = localStorage.getItem('orchard_auth_user')
        
        if (token) {
          this.token = token
        }
        
        if (userStr) {
          try {
            this.user = JSON.parse(userStr)
          } catch {
            this.user = null
          }
        }
      }
    }
  }
})
