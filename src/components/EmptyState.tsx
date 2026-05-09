export default function EmptyState(props: { title?: string; subtitle?: string; action?: () => void; actionLabel?: string }) {
  return (
    <div class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
        <line x1="9" y1="9" x2="15" y2="15"></line>
        <line x1="15" y1="9" x2="9" y2="15"></line>
      </svg>
      <div class="title">{props.title || "暂无数据"}</div>
      <div class="subtitle">{props.subtitle || "当前没有可用的数据记录"}</div>
      {props.action && (
        <button class="btn btn-primary mt-4" onClick={props.action}>
          {props.actionLabel || "添加第一条记录"}
        </button>
      )}
    </div>
  );
}
