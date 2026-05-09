import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { getUsers, isAdmin, getCurrentUser } from "~/lib/auth";
import {
  BOOK_STATUS_LABELS,
  BOOK_CONDITION_LABELS,
  PLATFORMS,
} from "~/lib/constants";
import { formatCurrency, formatDateTime } from "~/lib/utils";

export const Route = createFileRoute("/admin")({
  component: Admin,
  loader: async () => {
    const currentUser = getCurrentUser();
    if (!isAdmin(currentUser)) {
      throw redirect({ to: "/" });
    }
    const users = getUsers();
    return { users };
  },
});

function Admin() {
  const { users } = Route.useLoaderData();
  const [activeTab, setActiveTab] = useState<
    "users" | "platforms" | "settings"
  >("users");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">管理后台</h1>
        <p className="text-gray-500 mt-1">
          仅管理员可见的系统管理功能
        </p>
      </div>

      <div className="flex gap-2 border-b">
        {[
          { key: "users", label: "用户管理" },
          { key: "platforms", label: "平台管理" },
          { key: "settings", label: "系统设置" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`px-4 py-2 font-medium border-b-2 transition-colors ${
              activeTab === tab.key
                ? "border-primary-500 text-primary-600"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "users" && (
        <div className="card overflow-hidden">
          <div className="card-header flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">用户列表</h3>
            <button className="btn-primary text-sm">
              + 添加用户
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">
                    用户
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">
                    邮箱
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">
                    角色
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">
                    创建时间
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr
                    key={user.id}
                    className="border-b border-gray-100 hover:bg-gray-50"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center text-primary-700 font-medium">
                          {user.name.charAt(0)}
                        </div>
                        <span className="font-medium text-gray-900">
                          {user.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      {user.email}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={
                          user.role === "admin"
                            ? "badge-warning"
                            : "badge-info"
                        }
                      >
                        {user.role === "admin" ? "管理员" : "普通用户"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-500">
                      {formatDateTime(user.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "platforms" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PLATFORMS.map((platform) => (
            <div key={platform.id} className="card p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-semibold text-gray-900">
                    {platform.name}
                  </h4>
                  <p className="text-sm text-gray-500">
                    平台代码: {platform.code}
                  </p>
                </div>
                <span className="badge-success">已启用</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-gray-500">基础链接</div>
                  <div className="font-medium">
                    https://...
                  </div>
                </div>
                <div>
                  <div className="text-gray-500">手续费</div>
                  <div className="font-medium">5%</div>
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                <button className="btn-secondary text-sm flex-1">
                  编辑
                </button>
                <button className="btn-danger text-sm">
                  禁用
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === "settings" && (
        <div className="space-y-4">
          <div className="card p-4">
            <h3 className="font-semibold text-gray-900 mb-4">
              比价设置
            </h3>
            <div className="space-y-4">
              <div>
                <label className="label">默认目标利润率</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    defaultValue="0.3"
                    className="input max-w-xs"
                  />
                  <span className="text-gray-500">
                    (30%)
                  </span>
                </div>
              </div>
              <div>
                <label className="label">默认运费</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    defaultValue="5"
                    className="input max-w-xs"
                  />
                  <span className="text-gray-500">元</span>
                </div>
              </div>
              <div>
                <label className="label">价格优化策略</label>
                <select className="input max-w-xs">
                  <option>自动跟踪最低价格</option>
                  <option>保持第二低价</option>
                  <option>固定利润率</option>
                </select>
              </div>
              <button className="btn-primary">保存设置</button>
            </div>
          </div>

          <div className="card p-4">
            <h3 className="font-semibold text-gray-900 mb-4">
              通知设置
            </h3>
            <div className="space-y-3">
              {[
                { label: "比价完成时通知", defaultChecked: true },
                { label: "发现价格异常时通知", defaultChecked: true },
                { label: "图书售出时通知", defaultChecked: true },
                { label: "每日数据汇总报告", defaultChecked: false },
              ].map((item, i) => (
                <label
                  key={i}
                  className="flex items-center gap-3 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    defaultChecked={item.defaultChecked}
                    className="w-4 h-4"
                  />
                  <span className="text-gray-700">{item.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
