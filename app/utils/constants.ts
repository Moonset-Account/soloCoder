import type { SampleStatus, ShipmentStatus, Priority, NodeType, ConditionType } from '~/types'

export const SAMPLE_STATUS: Record<SampleStatus, { label: string; color: string }> = {
  pending: { label: '待发货', color: 'bg-yellow-100 text-yellow-800' },
  shipped: { label: '已发货', color: 'bg-blue-100 text-blue-800' },
  in_transit: { label: '运输中', color: 'bg-cyan-100 text-cyan-800' },
  delivered: { label: '已送达', color: 'bg-green-100 text-green-800' },
  completed: { label: '已完成', color: 'bg-emerald-100 text-emerald-800' },
  review: { label: '待审核', color: 'bg-orange-100 text-orange-800' },
  returned: { label: '已退回', color: 'bg-red-100 text-red-800' }
}

export const SHIPMENT_STATUS: Record<ShipmentStatus, { label: string; color: string }> = {
  shipped: { label: '已发货', color: 'bg-blue-100 text-blue-800' },
  in_transit: { label: '运输中', color: 'bg-cyan-100 text-cyan-800' },
  delivered: { label: '已签收', color: 'bg-green-100 text-green-800' },
  returned: { label: '已退回', color: 'bg-red-100 text-red-800' },
  lost: { label: '丢失', color: 'bg-gray-100 text-gray-800' }
}

export const PRIORITY: Record<Priority, { label: string; color: string }> = {
  low: { label: '低', color: 'bg-gray-100 text-gray-800' },
  normal: { label: '普通', color: 'bg-blue-100 text-blue-800' },
  high: { label: '高', color: 'bg-orange-100 text-orange-800' },
  urgent: { label: '紧急', color: 'bg-red-100 text-red-800' }
}

export const NODE_TYPE: Record<NodeType, { label: string; color: string; icon: string }> = {
  pickup: { label: '已揽收', color: 'bg-blue-500', icon: '📦' },
  transit: { label: '运输中', color: 'bg-cyan-500', icon: '🚚' },
  customs: { label: '清关', color: 'bg-purple-500', icon: '🛃' },
  delivery: { label: '派送中', color: 'bg-green-500', icon: '🏃' },
  delivered: { label: '已签收', color: 'bg-emerald-500', icon: '✅' },
  exception: { label: '异常', color: 'bg-red-500', icon: '⚠️' }
}

export const CONDITION_TYPE: Record<ConditionType, { label: string; color: string }> = {
  good: { label: '完好', color: 'bg-green-100 text-green-800' },
  minor_damage: { label: '轻微破损', color: 'bg-yellow-100 text-yellow-800' },
  damaged: { label: '严重破损', color: 'bg-orange-100 text-orange-800' },
  lost: { label: '丢失', color: 'bg-red-100 text-red-800' }
}

export const COURIERS = [
  'DHL',
  'FedEx',
  'UPS',
  'TNT',
  'EMS',
  '顺丰国际',
  '其他'
]

export const CATEGORIES = [
  '机械零件',
  '电子元器件',
  '纺织面料',
  '服装样品',
  '食品样品',
  '化妆品',
  '化工样品',
  '精密仪器',
  '金属制品',
  '塑料制品',
  '其他'
]

export const STATUS_FLOW: Record<SampleStatus, SampleStatus[]> = {
  pending: ['shipped'],
  shipped: ['in_transit', 'returned'],
  in_transit: ['delivered', 'returned', 'lost'],
  delivered: ['completed', 'review'],
  completed: [],
  review: ['completed', 'returned'],
  returned: []
}
