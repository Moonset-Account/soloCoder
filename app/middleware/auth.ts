export default defineNuxtRouteMiddleware((to) => {
  if (import.meta.server) return
  
  const { isLoggedIn, restoreUserFromStorage } = useAuth()
  
  restoreUserFromStorage()
  
  if (!isLoggedIn.value && to.path !== '/login') {
    return navigateTo('/login')
  }
  
  if (isLoggedIn.value && to.path === '/login') {
    return navigateTo('/')
  }
})
