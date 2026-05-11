import { useState } from "react";
import type { LoaderFunctionArgs, ActionFunctionArgs } from "react-router";
import { data, Form, useLoaderData, useSearchParams, useActionData } from "react-router";
import prisma from "~/lib/prisma";
import { requireUser, canManageInbound } from "~/lib/auth.server";
import { Empty } from "~/components/State";
import {
  alertLevelConfig,
  alertTypeConfig,
  formatDateTime,
  ALERT_LEVELS,
  ALERT_TYPES,
} from "~/lib/config";

export async function loader({ request }: LoaderFunctionArgs) {
  const user = await requireUser(request);
  const url = new URL(request.url);
  const level = url.searchParams.get("level") || "";
  const type = url.searchParams.get("type") || "";
  const unreadOnly = url.searchParams.get("unread") === "1";

  const where: any = {};
  if (level) {
    where.level = level;
  }
  if (type) {
    where.type = type;
  }
  if (unreadOnly) {
    where.isRead = false;
  }

  const alerts = await prisma.alert.findMany({
    where,
    include: { material: true, batch: true },
    orderBy: [
      { isResolved: "asc" },
      { level: "desc" },
      { createdAt: "desc" },
    ],
  });

  const levels = ALERT_LEVELS;
  const types = ALERT_TYPES;

  const stats = {
    total: alerts.length,
    critical: alerts.filter((a) => a.level === "CRITICAL").length,
    warning: alerts.filter((a) => a.level === "WARNING").length,
    info: alerts.filter((a) => a.level === "INFO").length,
    unread: alerts.filter((a) => !a.isRead).length,
    unresolved: alerts.filter((a) => !a.isResolved).length,
  };

  return data({
    user,
    alerts,
    levels,
    types,
    stats,
    level,
    type,
    unreadOnly,
    canManage: canManageInbound(user.role),
  });
}

export async function action({ request }: ActionFunctionArgs) {
  const user = await requireUser(request);
  const formData = await request.formData();
  const intent = formData.get("intent") as string;
  const alertId = formData.get("alertId") as string;

  if (intent === "read") {
    await prisma.alert.update({
      where: { id: alertId },
      data: { isRead: true },
    });
    return data({ success: true, message: "已标记为已读" });
  }

  if (intent === "resolve") {
    await prisma.alert.update({
      where: { id: alertId },
      data: { isResolved: true, resolvedAt: new Date() },
    });
    return data({ success: true, message: "预警已解决" });
  }

  if (intent === "readAll") {
    await prisma.alert.updateMany({
      where: { isRead: false },
      data: { isRead: true },
    });
    return data({ success: true, message: "全部标记为已读" });
  }

  return data({ error: "未知操作" }, { status: 400 });
}

export default function AlertsPage() {
  const {
    alerts,
    levels,
    types,
    stats,
    level,
    type,
    unreadOnly,
    canManage,
  } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const [searchParams, setSearchParams] = useSearchParams();

  const updateFilter = (key: string, value: string | boolean) => {
    const params = new URLSearchParams(searchParams);
    if (value && value !== "") {
      params.set(key, value === true ? "1" : String(value));
    } else {
      params.delete(key);
    }
    setSearchParams(params);
  };

  return (
    <div className="space-y-6 pb-16 md:pb-0">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">预警中心</h1>
          <p className="text-slate-500 mt-1">库存预警、损耗异常与阈值监控</p>
        </div>
        {stats.unread > 0 && (
          <Form method="post">
            <input type="hidden" name="intent" value="readAll" />
            <button type="submit" className="btn-secondary">
              全部标记已读 ({stats.unread})
            </button>
          </Form>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="card p-4">
          <div className="text-2xl font-bold text-slate-900">{stats.unresolved}</div>
          <div className="text-sm text-slate-500">待处理</div>
        </div>
        <div className="card p-4 bg-red-50">
          <div className="text-2xl font-bold text-red-700">{stats.critical}</div>
          <div className="text-sm text-red-600">严重</div>
        </div>
        <div className="card p-4 bg-yellow-50">
          <div className="text-2xl font-bold text-yellow-700">{stats.warning}</div>
          <div className="text-sm text-yellow-600">警告</div>
        </div>
        <div className="card p-4 bg-blue-50">
          <div className="text-2xl font-bold text-blue-700">{stats.info}</div>
          <div className="text-sm text-blue-600">信息</div>
        </div>
      </div>

      <div className="card p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <select
            className="input"
            value={level}
            onChange={(e) => updateFilter("level", e.target.value)}
          >
            <option value="">全部级别</option>
            {levels.map((l) => (
              <option key={l} value={l}>
                {alertLevelConfig[l].label}
              </option>
            ))}
          </select>
          <select
            className="input"
            value={type}
            onChange={(e) => updateFilter("type", e.target.value)}
          >
            <option value="">全部类型</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {alertTypeConfig[t].label}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => updateFilter("unread", e.target.checked)}
              className="rounded"
            />
            <span className="text-sm">仅显示未读</span>
          </label>
          <button
            onClick={() => setSearchParams({})}
            className="btn-secondary"
          >
            重置筛选
          </button>
        </div>
      </div>

      {actionData?.error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {actionData.error}
        </div>
      )}
      {actionData?.success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
          {actionData.message}
        </div>
      )}

      {alerts.length === 0 ? (
        <Empty
          title="暂无预警"
          icon="✅"
          description="系统运行良好，没有需要处理的预警"
        />
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => {
            const levelConfig = alertLevelConfig[alert.level];
            return (
              <div
                key={alert.id}
                className={`card p-4 border-l-4 ${
                  alert.isResolved
                    ? "opacity-60 border-slate-300"
                    : alert.level === "CRITICAL"
                    ? "border-red-500"
                    : alert.level === "WARNING"
                    ? "border-yellow-500"
                    : "border-blue-500"
                } ${!alert.isRead ? "bg-slate-50" : ""}`}
              >
                <div className="flex items-start gap-3">
                  <span className="text-2xl">{levelConfig.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold">{alert.title}</h3>
                      <span className={`badge ${levelConfig.className}`}>
                        {levelConfig.label}
                      </span>
                      <span className="badge bg-slate-100 text-slate-600">
                        {alertTypeConfig[alert.type].label}
                      </span>
                      {alert.isResolved && (
                        <span className="badge bg-green-100 text-green-700">已解决</span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600 mt-1">{alert.message}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-slate-400">
                      <span>材料: {alert.material.name}</span>
                      {alert.batch && <span>批次: {alert.batch.batchNo}</span>}
                      {alert.value !== null && alert.threshold !== null && (
                        <span>
                          当前: {alert.value} / 阈值: {alert.threshold}
                        </span>
                      )}
                      <span>{formatDateTime(alert.createdAt)}</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    {!alert.isRead && (
                      <Form method="post" className="inline">
                        <input type="hidden" name="intent" value="read" />
                        <input type="hidden" name="alertId" value={alert.id} />
                        <button
                          type="submit"
                          className="text-xs text-blue-600 hover:text-blue-800"
                        >
                          标记已读
                        </button>
                      </Form>
                    )}
                    {!alert.isResolved && canManage && (
                      <Form method="post" className="inline">
                        <input type="hidden" name="intent" value="resolve" />
                        <input type="hidden" name="alertId" value={alert.id} />
                        <button
                          type="submit"
                          className="text-xs text-green-600 hover:text-green-800"
                        >
                          标记解决
                        </button>
                      </Form>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ReplacementSuggestions />
    </div>
  );
}

function ReplacementSuggestions() {
  const [expanded, setExpanded] = useState(false);

  const suggestions = [
    {
      material: "PA66+GF30尼龙",
      reason: "已缺货",
      alternatives: [
        { name: "PA6+GF25尼龙", note: "低成本替代，强度略低" },
        { name: "POM聚甲醛", note: "耐磨性能更好，价格相近" },
      ],
      action: "建议立即采购 PA66+GF30 500kg",
    },
    {
      material: "防锈乳化油",
      reason: "库存偏低 (3/5)",
      alternatives: [
        { name: "合成切削液", note: "使用寿命更长，环保性好" },
      ],
      action: "建议补货 10 桶",
    },
    {
      material: "D10立铣刀",
      reason: "即将过期 (45天后)",
      alternatives: [
        { name: "D10涂层立铣刀", note: "寿命提升 30%" },
      ],
      action: "建议优先使用即将过期批次",
    },
  ];

  return (
    <div className="card p-5">
      <div
        className="flex items-center justify-between cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-2">
          <span className="text-xl">💡</span>
          <h2 className="text-lg font-semibold">补货与替代建议</h2>
        </div>
        <span className="text-slate-400">{expanded ? "收起 ▲" : "展开 ▼"}</span>
      </div>

      {expanded && (
        <div className="mt-4 space-y-4">
          {suggestions.map((item, idx) => (
            <div key={idx} className="bg-blue-50 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-blue-900">{item.material}</span>
                <span className="badge bg-blue-100 text-blue-700">{item.reason}</span>
              </div>
              <div className="mt-3">
                <div className="text-sm text-blue-800 font-medium">替代材料建议：</div>
                <ul className="mt-1 space-y-1">
                  {item.alternatives.map((alt, altIdx) => (
                    <li key={altIdx} className="text-sm text-blue-700">
                      • <span className="font-medium">{alt.name}</span> - {alt.note}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-3 bg-yellow-50 rounded px-3 py-2 text-sm text-yellow-800">
                <span className="font-medium">建议行动：</span>{item.action}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
