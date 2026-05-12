import { Component, JSX, splitProps } from 'solid-js'

interface SelectProps extends JSX.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  options: { value: string; label: string }[]
}

export const Select: Component<SelectProps> = (props) => {
  const [local, rest] = splitProps(props, ['label', 'error', 'options', 'class'])

  return (
    <div class="flex flex-col gap-1">
      {local.label && (
        <label class="text-sm font-medium text-gray-700">{local.label}</label>
      )}
      <select
        class={`px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 ${
          local.error ? 'border-red-500' : 'border-gray-300'
        } ${local.class || ''}`}
        {...rest}
      >
        {local.options.map((opt) => (
          <option value={opt.value}>{opt.label}</option>
        ))}
      </select>
      {local.error && <span class="text-sm text-red-500">{local.error}</span>}
    </div>
  )
}
