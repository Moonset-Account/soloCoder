import db from '~/server/utils/db'

const sampleShipments = [
  {
    order_number: 'ORD202401001',
    original_address: '中国广东省深圳市南山区科技园南路100号 518000',
    recipient_name: '张三',
    phone: '13800138001',
  },
  {
    order_number: 'ORD202401002',
    original_address: '中国上海市浦东新区张江高科技园区博云路2号 201203',
    recipient_name: '李四',
    phone: '13900139002',
  },
  {
    order_number: 'ORD202401003',
    original_address: '北京市海淀区中关村大街1号',
    recipient_name: '王五',
    phone: '13700137003',
  },
  {
    order_number: 'ORD202401004',
    original_address: '中国广东省深圳市福田区华强北路赛格广场',
    recipient_name: '赵六',
    phone: '13600136004',
  },
  {
    order_number: 'ORD202401005',
    original_address: '浙江省杭州市西湖区文三路',
    recipient_name: '钱七',
    phone: '13500135005',
  },
  {
    order_number: 'ORD202401006',
    original_address: '中国 广东 深圳 宝安区 西乡街道',
    recipient_name: '孙八',
    phone: '13400134006',
  },
  {
    order_number: 'ORD202401007',
    original_address: 'USA California Los Angeles Main Street 123',
    recipient_name: 'John Smith',
    phone: '+1 1234567890',
  },
  {
    order_number: 'ORD202401008',
    original_address: '四川省成都市武侯区人民南路四段',
    recipient_name: '周九',
    phone: '13300133008',
  },
]

export default defineEventHandler(async (event) => {
  const countResult = db.prepare('SELECT COUNT(*) as count FROM shipments').get()
  
  if (countResult.count > 0) {
    return {
      success: false,
      message: '示例数据已存在，无需重复导入',
    }
  }

  await $fetch('/api/shipments/import', {
    method: 'POST',
    body: {
      data: sampleShipments,
      operator: 'system',
    },
  })

  return {
    success: true,
    message: `成功导入 ${sampleShipments.length} 条示例数据`,
  }
})
