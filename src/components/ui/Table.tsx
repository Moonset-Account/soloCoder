import { Component, For, JSX, createSignal, createMemo, Show } from 'solid-js'

interface Column<T> {
  key: keyof T | string
  header: string
  render?: (row: T) => JSX.Element
  width?: string
  sortable?: boolean
}

interface TableProps<T> {
  data: T[]
  columns: Column<T>[]
  selectable?: boolean
  selectedRows?: Set<number>
  onSelectionChange?: (selected: Set<number>) => void
  onRowClick?: (row: T) => void
  loading?: boolean
  emptyText?: string
}

export function Table<T extends Record<string, any>>(props: TableProps<T>) {
  const [sortKey, setSortKey] = createSignal<keyof T | null>(null)
  const [sortOrder, setSortOrder] = createSignal<'asc' | 'desc'>('asc')

  const sortedData = createMemo(() => {
    const key = sortKey()
    if (!key) return props.data

    return [...props.data].sort((a, b) => {
      const aVal = a[key as keyof T]
      const bVal = b[key as keyof T]
      if (aVal < bVal) return sortOrder() === 'asc' ? -1 : 1
      if (aVal > bVal) return sortOrder() === 'asc' ? 1 : -1
      return 0
    })
  })

  const handleSort = (key: keyof T) => {
    if (sortKey() === key) {
      setSortOrder(sortOrder() === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortOrder('asc')
    }
  }

  const toggleAll = () => {
    if (!props.selectable || !props.onSelectionChange) return
    const newSelected = new Set<number>()
    if ((props.selectedRows?.size || 0) < props.data.length) {
      props.data.forEach((_, i) => newSelected.add(i))
    }
    props.onSelectionChange(newSelected)
  }

  const toggleRow = (index: number) => {
    if (!props.selectable || !props.onSelectionChange) return
    const newSelected = new Set(props.selectedRows || [])
    if (newSelected.has(index)) {
      newSelected.delete(index)
    } else {
      newSelected.add(index)
    }
    props.onSelectionChange(newSelected)
  }

  return (
    <div class="overflow-x-auto rounded-lg border border-gray-200">
      <table class="min-w-full divide-y divide-gray-200">
        <thead class="bg-gray-50">
          <tr>
            {props.selectable && (
              <th class="px-3 py-3 w-10">
                <input
                  type="checkbox"
                  checked={(props.selectedRows?.size || 0) === props.data.length && props.data.length > 0}
                  onChange={toggleAll}
                  class="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
              </th>
            )}
            <For each={props.columns}>
              {(col) => (
                <th
                  class={`px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${
                    col.sortable ? 'cursor-pointer hover:bg-gray-100' : ''
                  }`}
                  style={col.width ? { width: col.width } : {}}
                  onClick={() => col.sortable && handleSort(col.key as keyof T)}
                >
                  <div class="flex items-center gap-1">
                    {col.header}
                    {col.sortable && sortKey() === col.key && (
                      <span>{sortOrder() === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </div>
                </th>
              )}
            </For>
          </tr>
        </thead>
        <tbody class="bg-white divide-y divide-gray-200">
          <Show when={!props.loading} fallback={
            <tr>
              <td colspan={props.columns.length + (props.selectable ? 1 : 0)} class="px-4 py-8 text-center text-gray-500">
                <div class="flex flex-col items-center gap-2">
                  <svg class="animate-spin h-8 w-8 text-blue-600" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none" />
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  加载中...
                </div>
              </td>
            </tr>
          }>
            <Show when={sortedData().length > 0} fallback={
              <tr>
                <td colspan={props.columns.length + (props.selectable ? 1 : 0)} class="px-4 py-8 text-center text-gray-500">
                  {props.emptyText || '暂无数据'}
                </td>
              </tr>
            }>
              <For each={sortedData()}>
                {(row, index) => (
                  <tr
                    class={`hover:bg-gray-50 transition-colors ${props.onRowClick ? 'cursor-pointer' : ''}`}
                    onClick={() => props.onRowClick?.(row)}
                  >
                    {props.selectable && (
                      <td class="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={props.selectedRows?.has(index()) || false}
                          onChange={() => toggleRow(index())}
                          class="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                    )}
                    <For each={props.columns}>
                      {(col) => (
                        <td class="px-4 py-3 text-sm text-gray-900 whitespace-nowrap">
                          {col.render ? col.render(row) : String(row[col.key as keyof T] ?? '')}
                        </td>
                      )}
                    </For>
                  </tr>
                )}
              </For>
            </Show>
          </Show>
        </tbody>
      </table>
    </div>
  )
}
