import { getDatabase } from '~/server/utils/database'
import type { SampleDetail } from '~/types'

export default defineEventHandler(async (event) => {
  const db = getDatabase()
  const id = getRouterParam(event, 'id')

  if (!id) {
    return {
      success: false,
      error: '缺少样品ID'
    }
  }

  try {
    const sample = db.prepare(`
      SELECT s.*, u.name as creator_name
      FROM samples s
      LEFT JOIN users u ON s.created_by = u.id
      WHERE s.id = ?
    `).get(parseInt(id)) as SampleDetail | undefined

    if (!sample) {
      return {
        success: false,
        error: '样品不存在'
      }
    }

    const shipments = db.prepare(`
      SELECT * FROM shipments WHERE sample_id = ? ORDER BY shipping_date DESC
    `).all(parseInt(id)) as Array<{
      id: number
      sample_id: number
      tracking_number: string
      courier: string
      sender_address: string
      receiver_address: string
      receiver_contact: string
      shipping_date: string
      expected_delivery_date?: string
      actual_delivery_date?: string
      status: string
      notes?: string
      created_by: number
      created_at: string
    }>

    const shipmentsWithDetails = shipments.map(shipment => {
      const nodes = db.prepare(`
        SELECT * FROM logistics_nodes WHERE shipment_id = ? ORDER BY occurred_at ASC
      `).all(shipment.id)

      const feedbacks = db.prepare(`
        SELECT f.*, u.name as reviewer_name
        FROM feedbacks f
        LEFT JOIN users u ON f.reviewed_by = u.id
        WHERE f.shipment_id = ? ORDER BY created_at DESC
      `).all(shipment.id)

      return {
        ...shipment,
        logistics_nodes: nodes,
        feedbacks: feedbacks
      }
    })

    const history = db.prepare(`
      SELECT h.*, u.name as operator_name
      FROM sample_history h
      LEFT JOIN users u ON h.operated_by = u.id
      WHERE h.sample_id = ? ORDER BY operated_at DESC
    `).all(parseInt(id))

    return {
      success: true,
      data: {
        ...sample,
        shipments: shipmentsWithDetails,
        history
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '获取样品详情失败'
    }
  }
})
