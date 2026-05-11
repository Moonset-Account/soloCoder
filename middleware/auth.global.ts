export default defineNuxtRouteMiddleware(async (to, from) => {
  const authStore = useAuthStore()
  
  if (process.server) return
  
  if (!authStore.isAuthenticated) {
    authStore.loadFromLocalStorage()
  }
  
  const publicPages = ['/login']
  const isPublicPage = publicPages.includes(to.path)
  
  if (authStore.isAuthenticated && to.path === '/login') {
    return navigateTo('/weighing')
  }
  
  if (!authStore.isAuthenticated && !isPublicPage) {
    return navigateTo('/login')
  }
})
