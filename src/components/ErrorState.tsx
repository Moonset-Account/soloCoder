export default function ErrorState(props: { title?: string; subtitle?: string; onRetry?: () => void }) {
  return (
    <div class="error-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="15" y1="9" x2="9" y2="15"></line>
        <line x1="9" y1="9" x2="15" y2="15"></line>
      </svg>
      <div class="title">{props.title || "出错了"}</div>
      <div class="subtitle">{props.subtitle || "发生了意外错误，请重试"}</div>
      {props.onRetry && (
        <button class="btn btn-primary mt-4" onClick={props.onRetry}>
          重试
        </button>
      )}
    </div>
  );
}
