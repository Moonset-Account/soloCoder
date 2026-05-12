import { Component, JSX, splitProps } from 'solid-js'

interface InputProps extends JSX.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export const Input: Component<InputProps> = (props) => {
  const [local, rest] = splitProps(props, ['label', 'error', 'class'])

  return (
    <div class="flex flex-col gap-1">
      {local.label && (
        <label class="text-sm font-medium text-gray-700">{local.label}</label>
      )}
      <input
        class={`px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
          local.error ? 'border-red-500' : 'border-gray-300'
        } ${local.class || ''}`}
        {...rest}
      />
      {local.error && <span class="text-sm text-red-500">{local.error}</span>}
    </div>
  )
}
