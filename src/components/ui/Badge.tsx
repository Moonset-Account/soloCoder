import { Component, splitProps } from 'solid-js'

type BadgeVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

interface BadgeProps {
  variant?: BadgeVariant
  children: string
  class?: string
}

export const Badge: Component<BadgeProps> = (props) => {
  const [local] = splitProps(props, ['variant', 'children', 'class'])

  const variantClasses: Record<BadgeVariant, string> = {
    success: 'bg-green-100 text-green-800',
    warning: 'bg-yellow-100 text-yellow-800',
    danger: 'bg-red-100 text-red-800',
    info: 'bg-blue-100 text-blue-800',
    neutral: 'bg-gray-100 text-gray-800'
  }

  return (
    <span class={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${variantClasses[local.variant || 'neutral']} ${local.class || ''}`}>
      {local.children}
    </span>
  )
}
