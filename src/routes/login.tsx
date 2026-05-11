import { createRouteAction, Form, useAction } from "@solidjs/router";
import { login } from "~/server/api/login";
import { createSignal, Show } from "solid-js";

const loginAction = createRouteAction(async (formData: FormData) => {
  const email = formData.get("email") as string;
  return login(email);
});

export default function LoginPage() {
  const [error, setError] = createSignal<string | null>(null);
  const action = useAction(loginAction);

  return (
    <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div class="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
        <div class="text-center mb-8">
          <div class="w-16 h-16 bg-blue-600 rounded-xl flex items-center justify-center mx-auto mb-4">
            <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <h1 class="text-2xl font-bold text-gray-900">图文快印店管理系统</h1>
          <p class="text-gray-500 mt-2">订单排产与取货通知工具</p>
        </div>

        <Form action={loginAction} class="space-y-6" method="post" onSubmit={async (e) => {
          setError(null);
        }}>
          <div>
            <label for="email" class="block text-sm font-medium text-gray-700 mb-2">
              用户邮箱
            </label>
            <input
              type="email"
              id="email"
              name="email"
              required
              placeholder="请输入邮箱地址"
              class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>

          <Show when={error()}>
            <div class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error()}
            </div>
          </Show>

          <button
            type="submit"
            disabled={action.pending}
            class="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {action.pending ? "登录中..." : "登录"}
          </button>
        </Form>

        <div class="mt-8 pt-6 border-t border-gray-100">
          <p class="text-sm text-gray-500 mb-4">测试账号：</p>
          <div class="space-y-2 text-sm">
            <div class="flex justify-between bg-gray-50 px-3 py-2 rounded">
              <span class="text-gray-600">管理员</span>
              <span class="text-gray-900 font-mono text-xs">admin@printshop.com</span>
            </div>
            <div class="flex justify-between bg-gray-50 px-3 py-2 rounded">
              <span class="text-gray-600">设计员</span>
              <span class="text-gray-900 font-mono text-xs">worker1@printshop.com</span>
            </div>
            <div class="flex justify-between bg-gray-50 px-3 py-2 rounded">
              <span class="text-gray-600">印刷员</span>
              <span class="text-gray-900 font-mono text-xs">worker2@printshop.com</span>
            </div>
            <div class="flex justify-between bg-gray-50 px-3 py-2 rounded">
              <span class="text-gray-600">后工</span>
              <span class="text-gray-900 font-mono text-xs">worker3@printshop.com</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
