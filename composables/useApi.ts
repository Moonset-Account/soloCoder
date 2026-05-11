export function useApi() {
  const authStore = useAuthStore()
  
  function getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    }
    if (authStore.token) {
      headers['Authorization'] = `Bearer ${authStore.token}`
    }
    return headers
  }
  
  async function fetchApi<T = any>(url: string, options: any = {}): Promise<T> {
    const { data, error, pending, refresh } = await useFetch(url, {
      ...options,
      headers: {
        ...getHeaders(),
        ...(options.headers || {})
      }
    })
    
    return { data, error, pending, refresh } as any
  }
  
  return {
    fetchApi,
    getHeaders
  }
}
