import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/__404")({
  component: NotFound,
});

function NotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="text-center">
        <div className="text-6xl mb-4">📚</div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          页面未找到
        </h1>
        <p className="text-gray-500 mb-6">
          您访问的页面不存在或已被移除
        </p>
        <Link to="/" className="btn-primary">
          返回首页
        </Link>
      </div>
    </div>
  );
}
