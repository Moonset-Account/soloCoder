import { component$, useStore, useVisibleTask$ } from '@builder.io/qwik';
import { Form, useNavigate, useAction } from '@builder.io/qwik-city';
import { useLoginAction } from '~/routes/api/login/index.post';

export default component$(() => {
  const loginAction = useLoginAction();
  const nav = useNavigate();
  const state = useStore({
    error: '',
  });

  useVisibleTask$(() => {
    const userStr = localStorage.getItem('currentUser');
    if (userStr) {
      nav('/');
    }
  });

  return (
    <div class="min-h-screen bg-gradient-to-br from-blue-500 via-blue-600 to-blue-800 flex items-center justify-center px-4">
      <div class="max-w-md w-full">
        <div class="bg-white rounded-2xl shadow-2xl overflow-hidden">
          <div class="bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-12 text-center">
            <div class="text-6xl mb-4">🚗</div>
            <h1 class="text-3xl font-bold text-white mb-2">洗车店管理系统</h1>
            <p class="text-blue-100">月卡核销 · 施工排位</p>
          </div>
          
          <div class="p-8">
            <Form action={loginAction} class="space-y-6">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">
                  用户名
                </label>
                <input
                  type="text"
                  name="username"
                  required
                  placeholder="请输入用户名"
                  class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
              </div>
              
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-2">
                  密码
                </label>
                <input
                  type="password"
                  name="password"
                  required
                  placeholder="请输入密码"
                  class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                />
              </div>
              
              {loginAction.value?.error && (
                <div class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  {loginAction.value.error}
                </div>
              )}
              
              <button
                type="submit"
                disabled={loginAction.isRunning}
                class="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 px-4 rounded-lg font-medium hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-[1.02 active:scale-[0.98]"
              >
                {loginAction.isRunning ? '登录中...' : '登 录'}
              </button>
            </Form>
            
            <div class="mt-6 pt-6 border-t border-gray-200">
              <p class="text-center text-sm text-gray-500 mb-4">演示账号</p>
              <div class="grid grid-cols-2 gap-4 text-xs">
                <div class="bg-gray-50 p-3 rounded-lg">
                  <p class="font-medium text-gray-700">管理员</p>
                  <p class="text-gray-500">admin / admin123</p>
                </div>
                <div class="bg-gray-50 p-3 rounded-lg">
                  <p class="font-medium text-gray-700">施工员</p>
                  <p class="text-gray-500">worker1 / worker123</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <p class="text-center text-white/80 text-sm mt-6">
          © 2025 洗车店管理系统
        </p>
      </div>
    </div>
  );
});
