interface LoadingStateProps {
  message?: string;
}

export default function LoadingState({ message = '加载中...' }: LoadingStateProps) {
  return (
    <div className="empty-state">
      <div className="spinner" style={{ width: '3rem', height: '3rem', borderWidth: '3px' }}></div>
      <h3 style={{ marginTop: '1rem' }}>{message}</h3>
    </div>
  );
}
