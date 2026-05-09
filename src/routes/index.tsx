import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useMemo, useCallback, useEffect } from "react";
import {
  getBooks,
  createBook,
  runPriceComparison,
  getPriceComparisons,
  getPriceHistory,
  updateBookPrice,
  markBookAsSold,
  deleteBook,
} from "~/lib/server-functions";
import {
  BOOK_STATUS_LABELS,
  BOOK_STATUS_COLORS,
  BOOK_CONDITION_LABELS,
  COMPARISON_STATUS_LABELS,
  COMPARISON_STATUS_COLORS,
  PLATFORMS,
} from "~/lib/constants";
import {
  formatCurrency,
  formatDateTime,
  formatPercentage,
  generateId,
  cn,
} from "~/lib/utils";
import type {
  Book,
  BookStatus,
  BookCondition,
  PriceComparison,
  Platform,
} from "~/db/schema";

export const Route = createFileRoute("/")({
  component: Index,
  loader: async () => {
    const books = await getBooks();
    return { books };
  },
});

interface BookWithComparisons extends Book {
  latestComparisons?: (PriceComparison & { platform: Platform })[];
}

interface Filters {
  status: BookStatus | "all";
  search: string;
  sortBy: "createdAt" | "updatedAt" | "title" | "price";
  sortOrder: "asc" | "desc";
}

function Index() {
  const { books: initialBooks } = Route.useLoaderData();
  const navigate = useNavigate();
  const [books, setBooks] = useState<BookWithComparisons[]>(initialBooks);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedBook, setSelectedBook] = useState<BookWithComparisons | null>(
    null
  );
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [comparingBookId, setComparingBookId] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>({
    status: "all",
    search: "",
    sortBy: "updatedAt",
    sortOrder: "desc",
  });
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error" | "info";
  } | null>(null);

  const showToast = useCallback(
    (message: string, type: "success" | "error" | "info" = "success") => {
      setToast({ message, type });
      setTimeout(() => setToast(null), 3000);
    },
    []
  );

  const filteredBooks = useMemo(() => {
    let result = [...books];

    if (filters.status !== "all") {
      result = result.filter((b) => b.status === filters.status);
    }

    if (filters.search) {
      const search = filters.search.toLowerCase();
      result = result.filter(
        (b) =>
          b.title.toLowerCase().includes(search) ||
          b.author?.toLowerCase().includes(search) ||
          b.isbn?.includes(search)
      );
    }

    result.sort((a, b) => {
      let comparison = 0;
      switch (filters.sortBy) {
        case "createdAt":
          comparison =
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case "updatedAt":
          comparison =
            new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
          break;
        case "title":
          comparison = a.title.localeCompare(b.title);
          break;
        case "price":
          comparison = a.purchasePrice - b.purchasePrice;
          break;
      }
      return filters.sortOrder === "asc" ? comparison : -comparison;
    });

    return result;
  }, [books, filters]);

  const stats = useMemo(() => {
    const statusCounts: Record<string, number> = {};
    books.forEach((b) => {
      statusCounts[b.status] = (statusCounts[b.status] || 0) + 1;
    });
    return {
      total: books.length,
      ...statusCounts,
    };
  }, [books]);

  const openBookDetail = useCallback(async (book: BookWithComparisons) => {
    setIsLoading(true);
    setError(null);
    try {
      const comparisons = await getPriceComparisons(book.id);
      setSelectedBook({ ...book, latestComparisons: comparisons });
      setIsDrawerOpen(true);
    } catch (e) {
      setError("加载详情失败");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleCreateBook = useCallback(
    async (data: {
      title: string;
      author: string;
      isbn: string;
      publisher: string;
      publishDate: string;
      condition: BookCondition;
      purchasePrice: number;
      targetProfitMargin: number;
      notes: string;
    }) => {
      setIsLoading(true);
      setError(null);
      try {
        const newBook = await createBook({
          id: generateId(),
          title: data.title,
          author: data.author || null,
          isbn: data.isbn || null,
          publisher: data.publisher || null,
          publishDate: data.publishDate || null,
          condition: data.condition,
          purchasePrice: data.purchasePrice,
          targetProfitMargin: data.targetProfitMargin,
          status: "pending",
          notes: data.notes || null,
          createdBy: "user-1",
        });
        setBooks((prev) => [newBook, ...prev]);
        setIsCreateModalOpen(false);
        showToast("图书添加成功！", "success");
      } catch (e) {
        setError("添加图书失败");
        showToast("添加图书失败", "error");
      } finally {
        setIsLoading(false);
      }
    },
    [showToast]
  );

  const handleRunComparison = useCallback(
    async (bookId: string) => {
      setIsComparing(true);
      setComparingBookId(bookId);
      try {
        const results = await runPriceComparison(bookId);
        setBooks((prev) =>
          prev.map((b) =>
            b.id === bookId
              ? {
                  ...b,
                  status: results.some((r) => r.status === "error")
                    ? "error"
                    : "price_updated",
                  latestComparisons: results,
                  updatedAt: new Date(),
                }
              : b
          )
        );
        if (selectedBook?.id === bookId) {
          setSelectedBook((prev) =>
            prev ? { ...prev, latestComparisons: results } : null
          );
        }
        showToast("比价完成！", "success");
      } catch (e) {
        showToast("比价失败", "error");
      } finally {
        setIsComparing(false);
        setComparingBookId(null);
      }
    },
    [selectedBook, showToast]
  );

  const handleUpdatePrice = useCallback(
    async (
      bookId: string,
      platformId: string,
      newPrice: number,
      reason: string
    ) => {
      try {
        await updateBookPrice(bookId, platformId, newPrice, reason, "user-1");
        showToast("价格更新成功！", "success");
        if (selectedBook?.id === bookId) {
          const history = await getPriceHistory(bookId);
          setSelectedBook((prev) =>
            prev ? { ...prev, priceHistory: history as any } : null
          );
        }
      } catch (e) {
        showToast("价格更新失败", "error");
      }
    },
    [selectedBook, showToast]
  );

  const handleMarkAsSold = useCallback(
    async (bookId: string) => {
      if (!confirm("确认标记为已售出？")) return;
      try {
        await markBookAsSold(bookId, "user-1");
        setBooks((prev) =>
          prev.map((b) =>
            b.id === bookId
              ? { ...b, status: "sold", updatedAt: new Date() }
              : b
          )
        );
        setIsDrawerOpen(false);
        showToast("已标记为售出！", "success");
      } catch (e) {
        showToast("操作失败", "error");
      }
    },
    [showToast]
  );

  const handleDeleteBook = useCallback(
    async (bookId: string) => {
      if (!confirm("确认删除此图书？此操作不可撤销。")) return;
      try {
        await deleteBook(bookId);
        setBooks((prev) => prev.filter((b) => b.id !== bookId));
        setIsDrawerOpen(false);
        showToast("图书已删除", "success");
      } catch (e) {
        showToast("删除失败", "error");
      }
    },
    [showToast]
  );

  useEffect(() => {
    const fetchData = async () => {
      const refreshed = await getBooks();
      setBooks(refreshed);
    };
    fetchData();
  }, []);

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={cn(
            "fixed top-20 right-4 z-50 px-4 py-3 rounded-lg shadow-lg animate-pulse",
            toast.type === "success" && "bg-primary-600 text-white",
            toast.type === "error" && "bg-danger-600 text-white",
            toast.type === "info" && "bg-blue-600 text-white"
          )}
        >
          {toast.message}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">主流程操作</h1>
          <p className="text-gray-500 mt-1">录入图书、发起比价、调整价格</p>
        </div>
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="btn-primary"
        >
          <svg
            className="w-5 h-5 mr-2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>
          添加图书
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard
          label="总数"
          value={stats.total}
          color="bg-blue-50 text-blue-700"
        />
        <StatCard
          label="待处理"
          value={stats.pending || 0}
          color="bg-gray-50 text-gray-700"
        />
        <StatCard
          label="比价中"
          value={stats.comparing || 0}
          color="bg-blue-50 text-blue-700"
        />
        <StatCard
          label="已调价"
          value={stats.price_updated || 0}
          color="bg-primary-50 text-primary-700"
        />
        <StatCard
          label="已售出"
          value={stats.sold || 0}
          color="bg-green-50 text-green-700"
        />
        <StatCard
          label="异常"
          value={stats.error || 0}
          color="bg-danger-50 text-danger-700"
        />
      </div>

      <div className="card p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <label className="label">搜索</label>
            <input
              type="text"
              placeholder="搜索书名、作者或ISBN..."
              value={filters.search}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, search: e.target.value }))
              }
              className="input"
            />
          </div>
          <div className="w-full lg:w-48">
            <label className="label">状态筛选</label>
            <select
              value={filters.status}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  status: e.target.value as BookStatus | "all",
                }))
              }
              className="input"
            >
              <option value="all">全部状态</option>
              {Object.entries(BOOK_STATUS_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="w-full lg:w-48">
            <label className="label">排序</label>
            <select
              value={`${filters.sortBy}-${filters.sortOrder}`}
              onChange={(e) => {
                const [sortBy, sortOrder] = e.target.value.split("-");
                setFilters((prev) => ({
                  ...prev,
                  sortBy: sortBy as Filters["sortBy"],
                  sortOrder: sortOrder as "asc" | "desc",
                }));
              }}
              className="input"
            >
              <option value="updatedAt-desc">最近更新</option>
              <option value="updatedAt-asc">最早更新</option>
              <option value="createdAt-desc">最近创建</option>
              <option value="createdAt-asc">最早创建</option>
              <option value="title-asc">书名 A-Z</option>
              <option value="title-desc">书名 Z-A</option>
              <option value="price-asc">价格从低到高</option>
              <option value="price-desc">价格从高到低</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          {filteredBooks.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-4xl mb-4">📚</div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                暂无图书
              </h3>
              <p className="text-gray-500 mb-4">
                {filters.search || filters.status !== "all"
                  ? "没有找到匹配的图书，请调整筛选条件"
                  : "点击上方按钮添加第一本图书"}
              </p>
            </div>
          ) : (
            <table className="table">
              <thead className="table-header">
                <tr>
                  <th className="table-cell">图书信息</th>
                  <th className="table-cell hidden md:table-cell">品相</th>
                  <th className="table-cell">采购价</th>
                  <th className="table-cell hidden sm:table-cell">状态</th>
                  <th className="table-cell hidden lg:table-cell">更新时间</th>
                  <th className="table-cell text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredBooks.map((book) => (
                  <tr key={book.id} className="table-row">
                    <td className="table-cell">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-14 bg-gray-100 rounded flex items-center justify-center text-gray-400 flex-shrink-0">
                          📖
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-gray-900 truncate max-w-xs">
                            {book.title}
                          </div>
                          {book.author && (
                            <div className="text-sm text-gray-500 truncate">
                              {book.author}
                            </div>
                          )}
                          {book.isbn && (
                            <div className="text-xs text-gray-400">
                              ISBN: {book.isbn}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="table-cell hidden md:table-cell">
                      <span className="text-sm text-gray-600">
                        {BOOK_CONDITION_LABELS[book.condition]}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="font-medium text-gray-900">
                        {formatCurrency(book.purchasePrice)}
                      </div>
                      <div className="text-xs text-gray-500">
                        利润率: {formatPercentage(book.targetProfitMargin || 0)}
                      </div>
                    </td>
                    <td className="table-cell hidden sm:table-cell">
                      <span
                        className={cn(
                          "badge",
                          BOOK_STATUS_COLORS[book.status]
                        )}
                      >
                        {BOOK_STATUS_LABELS[book.status]}
                      </span>
                    </td>
                    <td className="table-cell hidden lg:table-cell">
                      <span className="text-sm text-gray-500">
                        {formatDateTime(book.updatedAt)}
                      </span>
                    </td>
                    <td className="table-cell text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleRunComparison(book.id)}
                          disabled={isComparing && comparingBookId === book.id}
                          className="btn-secondary text-sm px-3 py-1.5"
                        >
                          {isComparing && comparingBookId === book.id ? (
                            <>
                              <div className="spinner w-4 h-4 mr-1" />
                              比价中
                            </>
                          ) : (
                            <>🔍 比价</>
                          )}
                        </button>
                        <button
                          onClick={() => openBookDetail(book)}
                          className="btn-primary text-sm px-3 py-1.5"
                        >
                          详情
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {isCreateModalOpen && (
        <CreateBookModal
          onClose={() => setIsCreateModalOpen(false)}
          onSubmit={handleCreateBook}
          isLoading={isLoading}
        />
      )}

      {isDrawerOpen && selectedBook && (
        <BookDetailDrawer
          book={selectedBook}
          onClose={() => setIsDrawerOpen(false)}
          onRunComparison={handleRunComparison}
          onUpdatePrice={handleUpdatePrice}
          onMarkAsSold={handleMarkAsSold}
          onDelete={handleDeleteBook}
          isComparing={isComparing && comparingBookId === selectedBook.id}
        />
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className={cn("card p-4", color)}>
      <div className="text-sm opacity-80">{label}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
    </div>
  );
}

function CreateBookModal({
  onClose,
  onSubmit,
  isLoading,
}: {
  onClose: () => void;
  onSubmit: (data: any) => void;
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState({
    title: "",
    author: "",
    isbn: "",
    publisher: "",
    publishDate: "",
    condition: "good" as BookCondition,
    purchasePrice: 0,
    targetProfitMargin: 0.3,
    notes: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.title.trim()) {
      newErrors.title = "书名不能为空";
    }
    if (formData.purchasePrice <= 0) {
      newErrors.purchasePrice = "采购价必须大于0";
    }
    if (
      formData.targetProfitMargin < 0 ||
      formData.targetProfitMargin > 1
    ) {
      newErrors.targetProfitMargin = "利润率应在0-1之间";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSubmit(formData);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto scrollbar-thin">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">添加图书</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            ✕
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="label">书名 *</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, title: e.target.value }))
                }
                className={cn("input", errors.title && "input-error")}
                placeholder="输入书名"
              />
              {errors.title && (
                <p className="text-danger-600 text-sm mt-1">{errors.title}</p>
              )}
            </div>
            <div>
              <label className="label">作者</label>
              <input
                type="text"
                value={formData.author}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, author: e.target.value }))
                }
                className="input"
                placeholder="输入作者"
              />
            </div>
            <div>
              <label className="label">ISBN</label>
              <input
                type="text"
                value={formData.isbn}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, isbn: e.target.value }))
                }
                className="input"
                placeholder="输入ISBN"
              />
            </div>
            <div>
              <label className="label">出版社</label>
              <input
                type="text"
                value={formData.publisher}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    publisher: e.target.value,
                  }))
                }
                className="input"
                placeholder="输入出版社"
              />
            </div>
            <div>
              <label className="label">出版日期</label>
              <input
                type="text"
                value={formData.publishDate}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    publishDate: e.target.value,
                  }))
                }
                className="input"
                placeholder="如 2020-01"
              />
            </div>
            <div>
              <label className="label">品相 *</label>
              <select
                value={formData.condition}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    condition: e.target.value as BookCondition,
                  }))
                }
                className="input"
              >
                {Object.entries(BOOK_CONDITION_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">采购价 (¥) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.purchasePrice}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    purchasePrice: parseFloat(e.target.value) || 0,
                  }))
                }
                className={cn("input", errors.purchasePrice && "input-error")}
                placeholder="输入采购价"
              />
              {errors.purchasePrice && (
                <p className="text-danger-600 text-sm mt-1">
                  {errors.purchasePrice}
                </p>
              )}
            </div>
            <div>
              <label className="label">目标利润率 *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="1"
                value={formData.targetProfitMargin}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    targetProfitMargin: parseFloat(e.target.value) || 0,
                  }))
                }
                className={cn(
                  "input",
                  errors.targetProfitMargin && "input-error"
                )}
                placeholder="0.3 表示 30%"
              />
              {errors.targetProfitMargin && (
                <p className="text-danger-600 text-sm mt-1">
                  {errors.targetProfitMargin}
                </p>
              )}
            </div>
            <div className="sm:col-span-2">
              <label className="label">备注</label>
              <textarea
                value={formData.notes}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, notes: e.target.value }))
                }
                className="input min-h-[80px]"
                placeholder="输入备注信息"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button type="button" onClick={onClose} className="btn-secondary">
              取消
            </button>
            <button type="submit" disabled={isLoading} className="btn-primary">
              {isLoading ? "添加中..." : "添加图书"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function BookDetailDrawer({
  book,
  onClose,
  onRunComparison,
  onUpdatePrice,
  onMarkAsSold,
  onDelete,
  isComparing,
}: {
  book: BookWithComparisons;
  onClose: () => void;
  onRunComparison: (bookId: string) => void;
  onUpdatePrice: (
    bookId: string,
    platformId: string,
    newPrice: number,
    reason: string
  ) => void;
  onMarkAsSold: (bookId: string) => void;
  onDelete: (bookId: string) => void;
  isComparing: boolean;
}) {
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
  const [newPrice, setNewPrice] = useState<string>("");
  const [priceReason, setPriceReason] = useState("");
  const [priceHistory, setPriceHistory] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    const loadHistory = async () => {
      setLoadingHistory(true);
      try {
        const history = await getPriceHistory(book.id);
        setPriceHistory(history);
      } finally {
        setLoadingHistory(false);
      }
    };
    loadHistory();
  }, [book.id]);

  const handlePriceUpdate = () => {
    if (!selectedPlatform || !newPrice) return;
    onUpdatePrice(
      book.id,
      selectedPlatform,
      parseFloat(newPrice),
      priceReason || "手动调价"
    );
    setNewPrice("");
    setPriceReason("");
    setSelectedPlatform(null);
  };

  return (
    <>
      <div className="drawer-overlay" onClick={onClose} />
      <div className="drawer flex flex-col">
        <div className="flex-shrink-0 px-6 py-4 border-b flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">图书详情</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-thin p-6 space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-16 h-24 bg-gray-100 rounded-lg flex items-center justify-center text-3xl">
              📖
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-bold text-gray-900 truncate">
                {book.title}
              </h3>
              {book.author && (
                <p className="text-gray-600">{book.author}</p>
              )}
              <div className="flex items-center gap-2 mt-2">
                <span
                  className={cn(
                    "badge",
                    BOOK_STATUS_COLORS[book.status]
                  )}
                >
                  {BOOK_STATUS_LABELS[book.status]}
                </span>
                <span className="text-sm text-gray-500">
                  {BOOK_CONDITION_LABELS[book.condition]}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="card p-4">
              <div className="text-sm text-gray-500">采购价</div>
              <div className="text-lg font-bold text-gray-900">
                {formatCurrency(book.purchasePrice)}
              </div>
            </div>
            <div className="card p-4">
              <div className="text-sm text-gray-500">目标利润率</div>
              <div className="text-lg font-bold text-primary-600">
                {formatPercentage(book.targetProfitMargin || 0)}
              </div>
            </div>
            <div className="card p-4">
              <div className="text-sm text-gray-500">建议售价</div>
              <div className="text-lg font-bold text-gray-900">
                {formatCurrency(
                  book.purchasePrice *
                    (1 + (book.targetProfitMargin || 0.3))
                )}
              </div>
            </div>
            <div className="card p-4">
              <div className="text-sm text-gray-500">创建时间</div>
              <div className="text-sm font-medium text-gray-900">
                {formatDateTime(book.createdAt)}
              </div>
            </div>
          </div>

          {(book.isbn || book.publisher || book.notes) && (
            <div className="card p-4">
              <h4 className="font-medium text-gray-900 mb-3">详细信息</h4>
              <dl className="space-y-2 text-sm">
                {book.isbn && (
                  <div className="flex">
                    <dt className="w-20 text-gray-500">ISBN:</dt>
                    <dd className="text-gray-900">{book.isbn}</dd>
                  </div>
                )}
                {book.publisher && (
                  <div className="flex">
                    <dt className="w-20 text-gray-500">出版社:</dt>
                    <dd className="text-gray-900">{book.publisher}</dd>
                  </div>
                )}
                {book.publishDate && (
                  <div className="flex">
                    <dt className="w-20 text-gray-500">出版日期:</dt>
                    <dd className="text-gray-900">{book.publishDate}</dd>
                  </div>
                )}
                {book.notes && (
                  <div className="flex">
                    <dt className="w-20 text-gray-500">备注:</dt>
                    <dd className="text-gray-900">{book.notes}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}

          <div className="card p-4">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-medium text-gray-900">比价记录</h4>
              <button
                onClick={() => onRunComparison(book.id)}
                disabled={isComparing}
                className="btn-primary text-sm px-3 py-1.5"
              >
                {isComparing ? (
                  <>
                    <div className="spinner w-4 h-4 mr-1 inline-block" />
                    比价中
                  </>
                ) : (
                  "🔄 重新比价"
                )}
              </button>
            </div>

            {book.latestComparisons &&
            book.latestComparisons.length > 0 ? (
              <div className="space-y-3">
                {book.latestComparisons.map((comp) => (
                  <div
                    key={comp.id}
                    className="border rounded-lg p-3 hover:border-primary-300 transition-colors cursor-pointer"
                    onClick={() => {
                      setSelectedPlatform(comp.platformId);
                      setNewPrice(comp.ourPrice?.toString() || "");
                    }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-gray-900">
                        {comp.platform?.name}
                      </span>
                      <span
                        className={cn(
                          "badge",
                          COMPARISON_STATUS_COLORS[comp.status]
                        )}
                      >
                        {COMPARISON_STATUS_LABELS[comp.status]}
                      </span>
                    </div>
                    {comp.status !== "error" && comp.status !== "not_found" ? (
                      <div className="grid grid-cols-3 gap-2 text-sm">
                        <div>
                          <div className="text-gray-500">竞品价格</div>
                          <div className="font-medium">
                            {formatCurrency(comp.competitorTotal)}
                          </div>
                        </div>
                        <div>
                          <div className="text-gray-500">我们的价格</div>
                          <div className="font-medium">
                            {formatCurrency(comp.ourTotal)}
                          </div>
                        </div>
                        <div>
                          <div className="text-gray-500">价差</div>
                          <div
                            className={cn(
                              "font-medium",
                              (comp.priceDifference || 0) < 0
                                ? "text-primary-600"
                                : (comp.priceDifference || 0) > 0
                                ? "text-warning-600"
                                : "text-gray-600"
                            )}
                          >
                            {(comp.priceDifference || 0) >= 0 ? "+" : ""}
                            {formatCurrency(comp.priceDifference)}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">
                        {comp.status === "error"
                          ? "比价失败，请稍后重试"
                          : "未找到竞品"}
                      </p>
                    )}
                    <div className="text-xs text-gray-400 mt-2">
                      {formatDateTime(comp.comparedAt)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                暂无比价记录，点击上方按钮开始比价
              </div>
            )}
          </div>

          <div className="card p-4">
            <h4 className="font-medium text-gray-900 mb-3">调整价格</h4>
            <div className="space-y-3">
              <div>
                <label className="label">选择平台</label>
                <select
                  value={selectedPlatform || ""}
                  onChange={(e) => {
                    setSelectedPlatform(e.target.value || null);
                    const comp = book.latestComparisons?.find(
                      (c) => c.platformId === e.target.value
                    );
                    if (comp) {
                      setNewPrice(comp.ourPrice?.toString() || "");
                    }
                  }}
                  className="input"
                >
                  <option value="">-- 请选择平台 --</option>
                  {PLATFORMS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">新价格 (¥)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="输入新价格"
                  className="input"
                />
              </div>
              <div>
                <label className="label">调价原因</label>
                <textarea
                  value={priceReason}
                  onChange={(e) => setPriceReason(e.target.value)}
                  placeholder="输入调价原因"
                  className="input min-h-[60px]"
                />
              </div>
              <button
                onClick={handlePriceUpdate}
                disabled={!selectedPlatform || !newPrice}
                className="btn-primary w-full"
              >
                确认调价
              </button>
            </div>
          </div>

          <div className="card p-4">
            <h4 className="font-medium text-gray-900 mb-3">价格历史</h4>
            {loadingHistory ? (
              <div className="text-center py-4">
                <div className="spinner w-5 h-5 mx-auto" />
              </div>
            ) : priceHistory.length > 0 ? (
              <div className="space-y-2">
                {priceHistory.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between text-sm py-2 border-b last:border-0"
                  >
                    <div>
                      <div className="text-gray-900">
                        {h.platform?.name}: {formatCurrency(h.oldPrice)} →{" "}
                        {formatCurrency(h.newPrice)}
                      </div>
                      <div className="text-gray-500 text-xs">
                        {h.changer?.name} · {formatDateTime(h.changedAt)}
                      </div>
                    </div>
                    {h.reason && (
                      <span className="text-xs text-gray-500 max-w-[150px] truncate">
                        {h.reason}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4 text-gray-500 text-sm">
                暂无价格调整记录
              </div>
            )}
          </div>
        </div>

        <div className="flex-shrink-0 px-6 py-4 border-t bg-gray-50 flex gap-3">
          {book.status !== "sold" && (
            <button
              onClick={() => onMarkAsSold(book.id)}
              className="btn-primary flex-1"
            >
              标记为已售出
            </button>
          )}
          <button
            onClick={() => onDelete(book.id)}
            className="btn-danger"
          >
            删除
          </button>
        </div>
      </div>
    </>
  );
}
