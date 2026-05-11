import {
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
  data,
  redirect,
} from "react-router";
import { Form, Link, useActionData, useLoaderData, useNavigation } from "react-router";
import prisma from "~/lib/prisma";
import { createUserSession, getCurrentUser } from "~/lib/auth.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const user = await getCurrentUser(request);
  if (user) {
    return redirect("/");
  }
  const url = new URL(request.url);
  const redirectTo = url.searchParams.get("redirectTo") || "/";
  return data({ redirectTo });
}

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;
  const redirectTo = (formData.get("redirectTo") as string) || "/";

  if (!username || !password) {
    return data({ error: "请输入用户名和密码" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { username } });
  if (!user || user.password !== password) {
    return data({ error: "用户名或密码错误" }, { status: 401 });
  }

  return createUserSession(user.id, redirectTo);
}

export default function LoginPage() {
  const loaderData = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">🏭</div>
          <h1 className="text-3xl font-bold text-white">模具厂领料系统</h1>
          <p className="mt-2 text-slate-400">领料单据电子化与损耗监控</p>
        </div>

        <div className="card p-6">
          <h2 className="text-xl font-semibold mb-6">用户登录</h2>

          <Form method="post" className="space-y-4">
            <input type="hidden" name="redirectTo" value={loaderData.redirectTo} />

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                用户名
              </label>
              <input
                name="username"
                type="text"
                required
                className="input"
                placeholder="请输入用户名"
                autoComplete="username"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                密码
              </label>
              <input
                name="password"
                type="password"
                required
                className="input"
                placeholder="请输入密码"
                autoComplete="current-password"
              />
            </div>

            {actionData?.error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
                {actionData.error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full btn-primary py-2.5"
            >
              {isSubmitting ? "登录中..." : "登 录"}
            </button>
          </Form>

          <div className="mt-6 pt-6 border-t border-slate-200">
            <p className="text-sm text-slate-500 mb-3">测试账号：</p>
            <div className="space-y-2 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>管理员：</span>
                <code className="bg-slate-100 px-2 py-0.5 rounded">admin / admin123</code>
              </div>
              <div className="flex justify-between">
                <span>仓储人员：</span>
                <code className="bg-slate-100 px-2 py-0.5 rounded">warehouse / warehouse123</code>
              </div>
              <div className="flex justify-between">
                <span>执行人员：</span>
                <code className="bg-slate-100 px-2 py-0.5 rounded">operator / operator123</code>
              </div>
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-slate-500">
          登录即表示同意使用条款和隐私政策
        </p>
      </div>
    </div>
  );
}
