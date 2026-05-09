import { component$, $ } from '@builder.io/qwik';

interface ErrorProps {
  icon?: string;
  title?: string;
  message?: string;
  actionText?: string;
  onAction$?: () => void;
}

export const ErrorState = component$<ErrorProps>(({ 
  icon = '⚠️',
  title = '出错了', 
  message = '发生了一个错误，请稍后重试',
  actionText = '重试',
  onAction$,
}) => {
  return (
    <div class="error-container">
      <div class="error-icon" style={{ fontSize: '64px' }}>{icon}</div>
      <h3 style={{ marginBottom: '8px', color: 'var(--color-danger)' }}>{title}</h3>
      <p class="error-text">{message}</p>
      {actionText && onAction$ && (
        <div class="error-action">
          <button class="btn btn-primary" onClick$={onAction$}>
            {actionText}
          </button>
        </div>
      )}
    </div>
  );
});
