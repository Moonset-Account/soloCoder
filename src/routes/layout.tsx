import { component$, Slot, useStore, useVisibleTask$ } from '@builder.io/qwik';
import { Link, useLocation } from '@builder.io/qwik-city';
import type { User } from '~/lib/types';

interface AppState {
  currentUser: User | null;
}

export default component$(() => {
  const location = useLocation();
  const state = useStore<AppState>({
    currentUser: null,
  });

  useVisibleTask$(() => {
    const userStr = localStorage.getItem('currentUser');
    if (userStr) {
      state.currentUser = JSON.parse(userStr);
    }
  });

  const isLoginPage = location.url.pathname === '/login';

  if (isLoginPage) {
    return <Slot />;
  }

  const navItems = [
    { path: '/', label: '任务管理', icon: '📋' },
    { path: '/dashboard', label: '进度看板', icon: '📊' },
    { path: '/verifications', label: '核销记录', icon: '✅' },
    { path: '/members', label: '会员管理', icon: '👥' },
  ];

  return (
    <div class="min-h-screen bg-gray-50">
      <header class="bg-gradient-to-r from-blue-600 to-blue-800 text-white shadow-lg">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="flex justify-between items-center h-16">
            <div class="flex items-center space-x-3">
              <span class="text-2xl">🚗</span>
              <h1 class="text-xl font-bold hidden sm:block">洗车店月卡核销系统</h1>
              <h1 class="text-lg font-bold sm:hidden">洗车系统</h1>
            </div>
            
            <nav class="hidden md:flex space-x-1">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  href={item.path}
                  class={`px-4 py-2 rounded-lg transition-colors ${
                    location.url.pathname === item.path
                      ? 'bg-blue-500 text-white'
                      : 'text-blue-100 hover:bg-blue-500/30'
                  }`}
                >
                  <span class="mr-2">{item.icon}</span>
                  {item.label}
                </Link>
              ))}
            </nav>

            <div class="flex items-center space-x-4">
              {state.currentUser ? (
                <div class="flex items-center space-x-2">
                  <span class="text-sm hidden sm:inline">
                    {state.currentUser.name}
                    <span class="ml-1 text-xs bg-blue-500 px-2 py-1 rounded">
                      {state.currentUser.role === 'admin' ? '管理员' : '施工员'}
                    </span>
                  </span>
                  <button
                    onClick$={() => {
                      localStorage.removeItem('currentUser');
                      window.location.href = '/login';
                    }}
                    class="px-3 py-1 bg-red-500 hover:bg-red-600 rounded text-sm transition-colors"
                  >
                    退出
                  </button>
                </div>
              ) : (
                <Link href="/login" class="text-blue-100 hover:text-white">
                  登录
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      <nav class="md:hidden bg-white border-b">
        <div class="flex overflow-x-auto">
          {navItems.map((item) => (
            <Link
              key={item.path}
              href={item.path}
              class={`flex-1 text-center py-3 text-sm whitespace-nowrap ${
                location.url.pathname === item.path
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600'
              }`}
            >
              <span class="mr-1">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Slot />
      </main>
    </div>
  );
});
