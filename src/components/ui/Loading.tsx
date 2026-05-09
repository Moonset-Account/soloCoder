import { component$ } from '@builder.io/qwik';

interface LoadingProps {
  text?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const Loading = component$<LoadingProps>(({ text = '加载中...', size = 'md' }) => {
  const sizeMap = {
    sm: '16px',
    md: '32px',
    lg: '48px',
  };
  
  return (
    <div class="loading-container">
      <div class="loading-icon">
        <div 
          class="spinner"
          style={{ width: sizeMap[size], height: sizeMap[size] }}
        />
      </div>
      <p class="loading-text">{text}</p>
    </div>
  );
});
