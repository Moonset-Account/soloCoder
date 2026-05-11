import { useState, useEffect, useCallback } from "react";
import { useLoaderData, useSubmit, Form, useActionData, useNavigation, useRevalidator } from "react-router";
import type { Route } from "./+types/review";
import { prisma } from "~/lib/db.server";
import { ALERT_LEVEL_CONFIG, REVIEW_STATUS_CONFIG, PLATFORM_CONFIG, KEYWORD_CATEGORIES } from "~/lib/constants";
import { formatRelativeTime, formatDateTime, validateKeyword } from "~/lib/utils";
import { Card, EmptyState, Loading, Toast, Badge, Button } from "~/components/Loading";
import type { AlertLevel, ReviewStatus, Comment, Account, Post, Keyword, KeywordHit, Review } from "@prisma/client";

type CommentWithRelations = Comment & {
  account: Account;
  post: Post;
  keywordHits: (KeywordHit & { keyword: Keyword })[];
  reviews: Review[];
};

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const tab = url.searchParams.get("tab") || "pending";
  const keywordId = url.searchParams.get("keywordId");
  const accountId = url.searchParams.get("accountId");
  const search = url.searchParams.get("search") || "";

  const statusMap: Record<string, ReviewStatus | null> = {
    pending: null,
    approved: "APPROVED",
    rejected: "REJECTED",
  };

  const reviewStatus = statusMap[tab];

  const commentsWhere: any = {};
  const keywordWhere: any = {};

  if (keywordId) keywordWhere.id = keywordId;
  if (accountId) commentsWhere.accountId = accountId;
  if (search) {
    commentsWhere.OR = [
      { content: { contains: search } },
      { commenter: { contains: search } },
    ];
  }

  const [comments, keywords, accounts, stats] = await Promise.all([
    prisma.comment.findMany({
      where: {
        ...commentsWhere,
        keywordHits: { some: keywordWhere },
        reviews: reviewStatus
          ? { some: { status: reviewStatus } }
          : { none: {} },
      },
      include: {
        account: true,
        post: true,
        keywordHits: { include: { keyword: true } },
        reviews: { orderBy: { reviewedAt: "desc" }, take: 1 },
      },
      orderBy: { commentTime: "desc" },
      take: 30,
    }),
    prisma.keyword.findMany({
      orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
    }),
    prisma.account.findMany({ orderBy: { name: "asc" } }),
    {
      pending: await prisma.comment.count({
        where: { keywordHits: { some: {} }, reviews: { none: {} } },
      }),
      approved: await prisma.comment.count({
        where: { keywordHits: { some: {} }, reviews: { some: { status: "APPROVED" } } },
      }),
      rejected: await prisma.comment.count({
        where: { keywordHits: { some: {} }, reviews: { some: { status: "REJECTED" } } },
      }),
    },
  ]);

  return {
    comments,
    keywords,
    accounts,
    stats,
    filters: { tab, keywordId, accountId, search },
  };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "review") {
    const commentId = formData.get("commentId") as string;
    const status = formData.get("status") as ReviewStatus;
    const notes = formData.get("notes") as string;
    const shouldAlert = formData.get("shouldAlert") === "on";
    const alertLevel = formData.get("alertLevel") as AlertLevel | null;

    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
      include: { keywordHits: { include: { keyword: true } } },
    });

    if (!comment) {
      return { success: false, message: "评论不存在" };
    }

    const review = await prisma.review.create({
      data: {
        commentId,
        status,
        reviewer: "当前用户",
        notes,
        shouldAlert: status === "APPROVED" && shouldAlert,
        alertLevel: status === "APPROVED" && shouldAlert ? (alertLevel || comment.keywordHits[0]?.keyword.level) : null,
      },
    });

    if (status === "APPROVED" && shouldAlert) {
      const highestLevel = comment.keywordHits.reduce<AlertLevel>(
        (highest, hit) => {
          const order: AlertLevel[] = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
          return order.indexOf(hit.keyword.level) > order.indexOf(highest) ? hit.keyword.level : highest;
        },
        "LOW"
      );

      await prisma.alert.create({
        data: {
          level: alertLevel || highestLevel,
          title: `复核通过：${comment.keywordHits.map((h) => h.keyword.word).join("、")}`,
          description: comment.content.substring(0, 150),
          accountId: comment.accountId,
          postId: comment.postId,
          commentId: comment.id,
          keywordIds: comment.keywordHits.map((h) => h.keywordId),
          status: "OPEN",
          updates: {
            create: {
              content: `人工复核通过，由审核创建`,
              operator: "当前用户",
            },
          },
        },
      });
    }

    return {
      success: true,
      message: status === "APPROVED"
        ? (shouldAlert ? "复核通过，已生成告警" : "复核通过")
        : "已驳回",
    };
  }

  if (intent === "add-keyword") {
    const word = formData.get("word") as string;
    const level = formData.get("level") as AlertLevel;
    const category = formData.get("category") as string;

    const validation = validateKeyword(word);
    if (!validation.valid) {
      return { success: false, message: validation.message || "关键词无效" };
    }

    const existing = await prisma.keyword.findFirst({
      where: { word: word.trim() },
    });

    if (existing) {
      return { success: false, message: "该关键词已存在" };
    }

    await prisma.keyword.create({
      data: {
        word: word.trim(),
        level,
        category,
      },
    });

    return { success: true, message: "关键词已添加" };
  }

  if (intent === "toggle-keyword") {
    const keywordId = formData.get("keywordId") as string;
    const keyword = await prisma.keyword.findUnique({ where: { id: keywordId } });
    if (!keyword) {
      return { success: false, message: "关键词不存在" };
    }

    await prisma.keyword.update({
      where: { id: keywordId },
      data: { isActive: !keyword.isActive },
    });

    return { success: true, message: keyword.isActive ? "关键词已停用" : "关键词已启用" };
  }

  if (intent === "delete-keyword") {
    const keywordId = formData.get("keywordId") as string;
    await prisma.keyword.delete({ where: { id: keywordId } });
    return { success: true, message: "关键词已删除" };
  }

  return { success: false, message: "未知操作" };
}

export default function ReviewPage() {
  const data = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const revalidator = useRevalidator();
  const submit = useSubmit();

  const [selectedComment, setSelectedComment] = useState<CommentWithRelations | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);
  const [reviewForm, setReviewForm] = useState({
    status: "" as ReviewStatus | "",
    notes: "",
    shouldAlert: true,
    alertLevel: "" as AlertLevel | "",
  });
  const [keywordForm, setKeywordForm] = useState({
    word: "",
    level: "MEDIUM" as AlertLevel,
    category: KEYWORD_CATEGORIES[0],
  });
  const [keywordErrors, setKeywordErrors] = useState<{ word?: string }>({});

  useEffect(() => {
    if (actionData) {
      setToast({ message: actionData.message, type: actionData.success ? "success" : "error" });
      setTimeout(() => setToast(null), 3000);
      if (actionData.success) {
        revalidator.revalidate();
        setSelectedComment(null);
        setReviewForm({ status: "", notes: "", shouldAlert: true, alertLevel: "" });
        setKeywordForm({ word: "", level: "MEDIUM", category: KEYWORD_CATEGORIES[0] });
        setKeywordErrors({});
      }
    }
  }, [actionData, revalidator]);

  const handleReview = useCallback(() => {
    if (!selectedComment || !reviewForm.status) return;

    const form = new FormData();
    form.set("intent", "review");
    form.set("commentId", selectedComment.id);
    form.set("status", reviewForm.status);
    if (reviewForm.notes) form.set("notes", reviewForm.notes);
    if (reviewForm.status === "APPROVED") {
      form.set("shouldAlert", reviewForm.shouldAlert ? "on" : "off");
      if (reviewForm.alertLevel) form.set("alertLevel", reviewForm.alertLevel);
    }

    submit(form, { method: "post" });
  }, [selectedComment, reviewForm, submit]);

  const handleAddKeyword = useCallback(() => {
    const validation = validateKeyword(keywordForm.word);
    if (!validation.valid) {
      setKeywordErrors({ word: validation.message });
      return;
    }

    const form = new FormData();
    form.set("intent", "add-keyword");
    form.set("word", keywordForm.word);
    form.set("level", keywordForm.level);
    form.set("category", keywordForm.category);

    submit(form, { method: "post" });
  }, [keywordForm, submit]);

  const activeTab = data.filters.tab;
  const tabCounts = {
    pending: data.stats.pending,
    approved: data.stats.approved,
    rejected: data.stats.rejected,
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">人工复核中心</h1>
        <p className="mt-1 text-sm text-gray-500">审核关键词命中的评论，决定是否生成告警</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <div className="border-b border-gray-200">
              <div className="flex">
                {[
                  { key: "pending", label: "待复核", count: tabCounts.pending },
                  { key: "approved", label: "已通过", count: tabCounts.approved },
                  { key: "rejected", label: "已驳回", count: tabCounts.rejected },
                ].map((tab) => (
                  <Form key={tab.key} method="get" className="flex-1">
                    <input type="hidden" name="tab" value={tab.key} />
                    <button
                      type="submit"
                      className={`w-full py-4 text-sm font-medium border-b-2 transition-colors ${
                        activeTab === tab.key
                          ? "border-blue-600 text-blue-600"
                          : "border-transparent text-gray-500 hover:text-gray-700"
                      }`}
                    >
                      {tab.label}
                      <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                        activeTab === tab.key ? "bg-blue-100" : "bg-gray-100"
                      }`}>
                        {tab.count}
                      </span>
                    </button>
                  </Form>
                ))}
              </div>
            </div>

            <div className="p-4 border-b border-gray-200">
              <Form method="get" className="flex flex-wrap items-center gap-3">
                <input type="hidden" name="tab" value={activeTab} />
                <div className="flex-1 min-w-[200px]">
                  <div className="relative">
                    <input
                      type="text"
                      name="search"
                      defaultValue={data.filters.search}
                      placeholder="搜索评论内容或评论者..."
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
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">全部关键词</option>
                  {data.keywords.filter((k) => k.isActive).map((kw) => (
                    <option key={kw.id} value={kw.id}>{kw.word}</option>
                  ))}
                </select>
              </Form>
            </div>

            <div className="divide-y divide-gray-100 max-h-[500px] overflow-y-auto">
              {navigation.state === "loading" ? (
                <div className="p-8"><Loading text="加载评论..." /></div>
              ) : data.comments.length === 0 ? (
                <EmptyState
                  title={activeTab === "pending" ? "暂无待复核评论" : "暂无记录"}
                  description={activeTab === "pending" ? "所有关键词命中评论都已处理完成" : "当前筛选条件下没有数据"}
                />
              ) : (
                data.comments.map((comment) => (
                  <div
                    key={comment.id}
                    onClick={() => setSelectedComment(comment as CommentWithRelations)}
                    className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${selectedComment?.id === comment.id ? "bg-blue-50" : ""}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-900">{comment.content}</p>
                        <div className="mt-2 flex items-center gap-3">
                          <span className="text-xs text-gray-500">- {comment.commenter}</span>
                          <span className="text-xs text-gray-500">{formatRelativeTime(comment.commentTime)}</span>
                          <span className={`flex items-center gap-1 text-xs ${PLATFORM_CONFIG[comment.account.platform].color}`}>
                            <span>{PLATFORM_CONFIG[comment.account.platform].icon}</span>
                            {comment.account.name}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {comment.keywordHits.map((hit) => (
                            <span
                              key={hit.id}
                              className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${ALERT_LEVEL_CONFIG[hit.keyword.level].bgColor} ${ALERT_LEVEL_CONFIG[hit.keyword.level].color}`}
                            >
                              {hit.keyword.word}
                            </span>
                          ))}
                          {comment.reviews[0] && (
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${REVIEW_STATUS_CONFIG[comment.reviews[0].status].bgColor} ${REVIEW_STATUS_CONFIG[comment.reviews[0].status].color}`}>
                              {REVIEW_STATUS_CONFIG[comment.reviews[0].status].label}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          {selectedComment && activeTab === "pending" ? (
            <Card>
              <div className="p-4 border-b border-gray-200">
                <h3 className="font-medium text-gray-900">复核处理</h3>
              </div>
              <div className="p-4 space-y-4">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-sm text-gray-900">{selectedComment.content}</p>
                  <p className="mt-2 text-xs text-gray-500">评论者: {selectedComment.commenter}</p>
                  <p className="text-xs text-gray-500">账号: {selectedComment.account.name}</p>
                  <p className="text-xs text-gray-500">时间: {formatDateTime(selectedComment.commentTime)}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {selectedComment.keywordHits.map((hit) => (
                      <span key={hit.id} className={`px-2 py-0.5 rounded text-xs ${ALERT_LEVEL_CONFIG[hit.keyword.level].bgColor} ${ALERT_LEVEL_CONFIG[hit.keyword.level].color}`}>
                        {hit.keyword.word} ({ALERT_LEVEL_CONFIG[hit.keyword.level].label})
                      </span>
                    ))}
                  </div>
                </div>

                <Form method="post" onSubmit={(e) => {
                  e.preventDefault();
                  handleReview();
                }}>
                  <input type="hidden" name="intent" value="review" />
                  <input type="hidden" name="commentId" value={selectedComment.id} />

                  <div className="mb-3">
                    <label className="block text-sm font-medium text-gray-700 mb-2">复核结果</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setReviewForm({ ...reviewForm, status: "APPROVED" })}
                        className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                          reviewForm.status === "APPROVED"
                            ? "bg-green-100 text-green-700 border-2 border-green-500"
                            : "bg-gray-100 text-gray-600 border-2 border-transparent"
                        }`}
                      >
                        通过并告警
                      </button>
                      <button
                        type="button"
                        onClick={() => setReviewForm({ ...reviewForm, status: "REJECTED" })}
                        className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                          reviewForm.status === "REJECTED"
                            ? "bg-red-100 text-red-700 border-2 border-red-500"
                            : "bg-gray-100 text-gray-600 border-2 border-transparent"
                        }`}
                      >
                        驳回误判
                      </button>
                    </div>
                  </div>

                  {reviewForm.status === "APPROVED" && (
                    <div className="mb-3">
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={reviewForm.shouldAlert}
                          onChange={(e) => setReviewForm({ ...reviewForm, shouldAlert: e.target.checked })}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-gray-700">生成告警</span>
                      </label>
                      {reviewForm.shouldAlert && (
                        <div className="mt-2">
                          <label className="block text-sm font-medium text-gray-700 mb-1">告警等级</label>
                          <select
                            value={reviewForm.alertLevel}
                            onChange={(e) => setReviewForm({ ...reviewForm, alertLevel: e.target.value as AlertLevel })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                          >
                            <option value="">使用关键词默认等级</option>
                            <option value="CRITICAL">紧急</option>
                            <option value="HIGH">高危</option>
                            <option value="MEDIUM">中危</option>
                            <option value="LOW">低危</option>
                          </select>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">复核备注</label>
                    <textarea
                      name="notes"
                      value={reviewForm.notes}
                      onChange={(e) => setReviewForm({ ...reviewForm, notes: e.target.value })}
                      placeholder="输入复核意见..."
                      rows={2}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={!reviewForm.status}
                    className="w-full"
                  >
                    确认复核
                  </Button>
                </Form>
              </div>
            </Card>
          ) : selectedComment ? (
            <Card>
              <div className="p-4 border-b border-gray-200">
                <h3 className="font-medium text-gray-900">复核详情</h3>
              </div>
              <div className="p-4 space-y-4">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-sm text-gray-900">{selectedComment.content}</p>
                  {selectedComment.reviews[0] && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${REVIEW_STATUS_CONFIG[selectedComment.reviews[0].status].bgColor} ${REVIEW_STATUS_CONFIG[selectedComment.reviews[0].status].color}`}>
                        {REVIEW_STATUS_CONFIG[selectedComment.reviews[0].status].label}
                      </span>
                      <p className="mt-2 text-xs text-gray-500">复核人: {selectedComment.reviews[0].reviewer}</p>
                      {selectedComment.reviews[0].notes && (
                        <p className="mt-1 text-xs text-gray-700">备注: {selectedComment.reviews[0].notes}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ) : (
            <Card className="p-6">
              <EmptyState
                title="选择评论进行复核"
                description="点击左侧列表中的评论查看详情并进行复核处理"
              />
            </Card>
          )}

          <Card>
            <div className="p-4 border-b border-gray-200">
              <h3 className="font-medium text-gray-900">关键词管理</h3>
            </div>
            <div className="p-4">
              <Form method="post" onSubmit={(e) => {
                e.preventDefault();
                handleAddKeyword();
              }} className="space-y-3 mb-4">
                <input type="hidden" name="intent" value="add-keyword" />
                <div>
                  <input
                    type="text"
                    name="word"
                    value={keywordForm.word}
                    onChange={(e) => {
                      setKeywordForm({ ...keywordForm, word: e.target.value });
                      setKeywordErrors({});
                    }}
                    placeholder="输入关键词"
                    className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                      keywordErrors.word ? "border-red-500" : "border-gray-300"
                    }`}
                  />
                  {keywordErrors.word && (
                    <p className="mt-1 text-xs text-red-600">{keywordErrors.word}</p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    name="level"
                    value={keywordForm.level}
                    onChange={(e) => setKeywordForm({ ...keywordForm, level: e.target.value as AlertLevel })}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  >
                    <option value="LOW">低危</option>
                    <option value="MEDIUM">中危</option>
                    <option value="HIGH">高危</option>
                    <option value="CRITICAL">紧急</option>
                  </select>
                  <select
                    name="category"
                    value={keywordForm.category}
                    onChange={(e) => setKeywordForm({ ...keywordForm, category: e.target.value })}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  >
                    {KEYWORD_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <Button type="submit" size="sm" className="w-full">
                  添加关键词
                </Button>
              </Form>

              <div className="divide-y divide-gray-100 max-h-64 overflow-y-auto">
                {data.keywords.length === 0 ? (
                  <EmptyState title="暂无关键词" description="添加关键词以监控评论" />
                ) : (
                  data.keywords.map((keyword) => (
                    <div key={keyword.id} className="py-3 flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`text-sm font-medium ${keyword.isActive ? "text-gray-900" : "text-gray-400 line-through"}`}>
                            {keyword.word}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-xs ${ALERT_LEVEL_CONFIG[keyword.level].bgColor} ${ALERT_LEVEL_CONFIG[keyword.level].color}`}>
                            {ALERT_LEVEL_CONFIG[keyword.level].label}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500">{keyword.category}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Form method="post" className="inline">
                          <input type="hidden" name="intent" value="toggle-keyword" />
                          <input type="hidden" name="keywordId" value={keyword.id} />
                          <button
                            type="submit"
                            className={`p-1.5 rounded text-xs ${keyword.isActive ? "text-gray-500 hover:bg-gray-100" : "text-green-600 hover:bg-green-50"}`}
                            title={keyword.isActive ? "停用" : "启用"}
                          >
                            {keyword.isActive ? (
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                            ) : (
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                            )}
                          </button>
                        </Form>
                        <Form method="post" className="inline">
                          <input type="hidden" name="intent" value="delete-keyword" />
                          <input type="hidden" name="keywordId" value={keyword.id} />
                          <button
                            type="submit"
                            className="p-1.5 rounded text-red-500 hover:bg-red-50"
                            title="删除"
                            onClick={(e) => {
                              if (!confirm("确定要删除这个关键词吗？")) {
                                e.preventDefault();
                              }
                            }}
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </Form>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
