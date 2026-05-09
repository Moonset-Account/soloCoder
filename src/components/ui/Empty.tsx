import { component$, $ } from '@builder.io/qwik';

interface EmptyProps {
  icon?: string;
  title?: string;
  description?: string;
  actionText?: string;
  onAction$?: () => void;
}

export const Empty = component$<EmptyProps>(({ 
  icon = '📭',
  title = '暂无数据', 
  description = '这里还没有任何内容',
  actionText,
  onAction$,
}) => {
  return (
    <div class="empty-container">
      <div class="empty-icon" style={{ fontSize: '64px' }}>{icon}</div>
      <h3 style={{ marginBottom: '8px', color: 'var(--color-text)' }}>{title}</h3>
      <p class="empty-text">{description}</p>
      {actionText && onAction$ && (
        <div class="empty-action">
          <button class="btn btn-primary" onClick$={onAction$}>
            {actionText}
          </button>
        </div>
      )}
    </div>
  );
});
