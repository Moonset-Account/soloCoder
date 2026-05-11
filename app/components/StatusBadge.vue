<script setup lang="ts">
import type { SampleStatus, ShipmentStatus, Priority, ConditionType } from '~/types'

const props = defineProps<{
  type: 'sample' | 'shipment' | 'priority' | 'condition'
  status: SampleStatus | ShipmentStatus | Priority | ConditionType
}>()

const getStatusInfo = () => {
  switch (props.type) {
    case 'sample':
      return SAMPLE_STATUS[props.status as SampleStatus]
    case 'shipment':
      return SHIPMENT_STATUS[props.status as ShipmentStatus]
    case 'priority':
      return PRIORITY[props.status as Priority]
    case 'condition':
      return CONDITION_TYPE[props.status as ConditionType]
    default:
      return { label: props.status, color: 'bg-gray-100 text-gray-800' }
  }
}
</script>

<template>
  <span :class="['badge', getStatusInfo().color]">
    {{ getStatusInfo().label }}
  </span>
</template>
