export default function LoadingState(props: { message?: string }) {
  return (
    <div class="loading-state">
      <div class="spinner"></div>
      <div class="title">{props.message || "加载中..."}</div>
      <div class="subtitle">请稍候，数据正在处理</div>
    </div>
  );
}
