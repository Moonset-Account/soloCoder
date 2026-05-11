import { useState } from "react";
import { useLoaderData, Form } from "react-router";
import type { Route } from "./+types/comments";
import { prisma } from "~/lib/db.server";
import { PLATFORM_CONFIG, ALERT_LEVEL_CONFIG } from "~/lib/constants";
import { formatRelativeTime, formatDateTime } from "~/lib/utils";
import { Card, EmptyState, Loading, StatCard } from "~/components/Loading";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const accountId = url.searchParams.get("accountId");
  const keywordId = url.searchParams.get("keywordId");
  const search = url.searchParams.get("search") || "";
  const hasKeyword = url.searchParams.get("hasKeyword");

  const whereClause: any = {};
  if (accountId) whereClause.accountId = accountId;
  if (keywordId) {
    whereClause.keywordHits = { some: { keywordId } };
  } else if (hasKeyword === "true") {
    whereClause.keywordHits = { some: {} };
  } else if (hasKeyword === "false") {
    whereClause.keywordHits = { none: {} };
  }
  if (search) {
    whereClause.OR = [
      { content: { contains: search } },
      { commenter: { contains: search } },
    ];
  }

  const [comments, accounts, keywords, stats] = await Promise.all([
    prisma.comment.findMany({
      where: whereClause,
      include: {
        account: true,
        post: true,
        keywordHits: { include: { keyword: true } },
        reviews: { take: 1, orderBy: { reviewedAt: "desc" } },
      },
      orderBy: { commentTime: "desc" },
      take: 50,
    }),
    prisma.account.findMany({ orderBy: { name: "asc" } }),
    prisma.keyword.findMany({ where: { isActive: true }, orderBy: { word: "asc" } }),
    {
      total: await prisma.comment.count(),
      withKeyword: await prisma.comment.count({ where: { keywordHits: { some: {} } } }),
    },
  ]);

  return {
    comments,
    accounts,
    keywords,
    stats,
    filters: { accountId, keywordId, search, hasKeyword },
  };
}

export default function CommentsPage() {
  const data = useLoaderData<typeof loader>();
  const [selectedComment, setSelectedComment] = useState<typeof data.comments[0] | null>(null);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">评论样本库</h1>
        <p className="mt-1 text-sm text-gray-500">查看和分析所有监控到的评论数据</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="评论总数"
          value={data.stats.total}
          icon={
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          }
        />
        <StatCard
          label="关键词命中"
          value={data.stats.withKeyword}
          change={`${Math.round((data.stats.withKeyword / (data.stats.total || 1)) * 100)}%`}
          trend="neutral"
          icon={
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
            </svg>
          }
        />
        <StatCard
          label="账号数"
          value={data.accounts.length}
          icon={
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          }
        />
        <StatCard
          label="监控关键词"
          value={data.keywords.length}
          icon={
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className={`lg:col-span-2 ${selectedComment ? "hidden lg:block" : ""}`}>
          <Card>
            <div className="p-4 border-b border-gray-200">
              <Form method="get" className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-sm font-medium text-gray-700 mb-1">搜索</label>
                  <div className="relative">
                    <input
                      type="text"
                      name="search"
                      defaultValue={data.filters.search}
                      placeholder="搜索评论内容..."
                      className="w-full px-3 py-2 pl-9 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                </div>
                <select
                  name="accountId"
                  defaultValue={data.filters.accountId || ""}
                  onChange={(e) => e.target.form?.requestSubmit()}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  <option value="">全部账号</option>
                  {data.accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>{acc.name}</option>
                  ))}
                </select>
                <select
                  name="keywordId"
                  defaultValue={data.filters.keywordId || ""}
                  onChange={(e) => e.target.form?.requestSubmit()}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  <option value="">全部关键词</option>
                  {data.keywords.map((kw) => (
                    <option key={kw.id} value={kw.id}>{kw.word}</option>
                  ))}
                </select>
                <select
                  name="hasKeyword"
                  defaultValue={data.filters.hasKeyword || ""}
                  onChange={(e) => e.target.form?.requestSubmit()}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  <option value="">全部评论</option>
                  <option value="true">仅命中</option>
                  <option value="false">未命中</option>
                </select>
              </Form>
            </div>

            <div className="divide-y divide-gray-100 max-h-[600px] overflow-y-auto">
              {data.comments.length === 0 ? (
                <EmptyState
                  title="暂无评论"
                  description="当前筛选条件下没有评论数据"
                />
              ) : (
                data.comments.map((comment) => (
                  <div
                    key={comment.id}
                    onClick={() => setSelectedComment(comment)}
                    className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${selectedComment?.id === comment.id ? "bg-blue-50" : ""}`}
                  >
                    <p className="text-sm text-gray-900">{comment.content}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                      <span>- {comment.commenter}</span>
                      <span>{formatRelativeTime(comment.commentTime)}</span>
                      <span className={`flex items-center gap-1 ${PLATFORM_CONFIG[comment.account.platform].color}`}>
                        <span>{PLATFORM_CONFIG[comment.account.platform].icon}</span>
                        {comment.account.name}
                      </span>
                    </div>
                    {comment.keywordHits.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {comment.keywordHits.map((hit) => (
                          <span
                            key={hit.id}
                            className={`px-2 py-0.5 rounded text-xs ${ALERT_LEVEL_CONFIG[hit.keyword.level].bgColor} ${ALERT_LEVEL_CONFIG[hit.keyword.level].color}`}
                          >
                            {hit.keyword.word}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        {selectedComment && (
          <Card>
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <h3 className="font-medium text-gray-900">评论详情</h3>
              <button
                onClick={() => setSelectedComment(null)}
                className="text-gray-400 hover:text-gray-600 lg:hidden"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-4 space-y-4 max-h-[600px] overflow-y-auto">
              <div className="bg-gray-50 p-3 rounded-lg">
                <p className="text-sm text-gray-900">{selectedComment.content}</p>
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-gray-500">评论者</span>
                  <p className="mt-1 text-gray-900">{selectedComment.commenter}</p>
                </div>
                <div>
                  <span className="text-gray-500">评论时间</span>
                  <p className="mt-1 text-gray-900">{formatDateTime(selectedComment.commentTime)}</p>
                </div>
                <div>
                  <span className="text-gray-500">关联账号</span>
                  <p className="mt-1 text-gray-900 flex items-center gap-2">
                    <span className={PLATFORM_CONFIG[selectedComment.account.platform].color}>
                      {PLATFORM_CONFIG[selectedComment.account.platform].icon}
                    </span>
                    {selectedComment.account.name}
                    <span className="text-gray-400">({PLATFORM_CONFIG[selectedComment.account.platform].label})</span>
                  </p>
                </div>
                <div>
                  <span className="text-gray-500">关联帖子</span>
                  <p className="mt-1 text-gray-900">{selectedComment.post.title}</p>
                </div>
              </div>

              {selectedComment.keywordHits.length > 0 && (
                <div>
                  <span className="text-sm text-gray-500">命中关键词</span>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {selectedComment.keywordHits.map((hit) => (
                      <span
                        key={hit.id}
                        className={`px-2 py-1 rounded text-xs ${ALERT_LEVEL_CONFIG[hit.keyword.level].bgColor} ${ALERT_LEVEL_CONFIG[hit.keyword.level].color}`}
                      >
                        {hit.keyword.word}
                        <span className="ml-1 opacity-70">({ALERT_LEVEL_CONFIG[hit.keyword.level].label})</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedComment.reviews[0] && (
                <div>
                  <span className="text-sm text-gray-500">复核状态</span>
                  <div className="mt-2 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-900">
                      {selectedComment.reviews[0].status === "APPROVED" ? "已通过" :
                       selectedComment.reviews[0].status === "REJECTED" ? "已驳回" :
                       "待复核"}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      复核人: {selectedComment.reviews[0].reviewer}
                    </p>
                    {selectedComment.reviews[0].notes && (
                      <p className="mt-1 text-xs text-gray-700">
                        备注: {selectedComment.reviews[0].notes}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
