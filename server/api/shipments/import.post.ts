import db from '~/server/utils/db'
import { cleanAddress, generateTrackingNumber } from '~/server/utils/address-cleaner'
import Papa from 'papaparse'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const { data, operator = 'system' } = body

  if (!data || !Array.isArray(data)) {
    throw createError({
      statusCode: 400,
      message: '无效的导入数据',
    })
  }

  const results = []
  const errors = []

  const insertShipment = db.prepare(`
    INSERT INTO shipments (
      tracking_number, order_number, original_address, recipient_name, phone,
      country, province, city, district, street, zip_code, cleaned_address,
      status, confidence_score, has_exception, exception_type, exception_note,
      processed_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  const insertLogisticsNode = db.prepare(`
    INSERT INTO logistics_nodes (shipment_id, node_type, node_name, location, operator, happened_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `)

  for (let i = 0; i < data.length; i++) {
    try {
      const item = data[i]
      const originalAddress = item.address || item.original_address || ''
      const cleanedResult = cleanAddress(originalAddress)

      const trackingNumber = item.tracking_number || generateTrackingNumber()
      const cleanedAddress = [
        cleanedResult.country,
        cleanedResult.province,
        cleanedResult.city,
        cleanedResult.district,
        cleanedResult.street,
        cleanedResult.zip_code
      ].filter(Boolean).join(' ')

      const result = insertShipment.run(
        trackingNumber,
        item.order_number || item.orderNo || '',
        originalAddress,
        item.recipient_name || item.name || '',
        item.phone || item.telephone || '',
        cleanedResult.country,
        cleanedResult.province,
        cleanedResult.city,
        cleanedResult.district,
        cleanedResult.street,
        cleanedResult.zip_code,
        cleanedAddress,
        'cleaned',
        cleanedResult.confidence_score,
        cleanedResult.has_exception ? 1 : 0,
        cleanedResult.exception_type,
        cleanedResult.exception_note,
        operator
      )

      const shipmentId = result.lastInsertRowid

      insertLogisticsNode.run(
        shipmentId,
        'created',
        '数据导入',
        '系统',
        operator,
        new Date().toISOString()
      )

      insertLogisticsNode.run(
        shipmentId,
        'cleaned',
        '地址清洗完成',
        '系统',
        operator,
        new Date().toISOString()
      )

      results.push({
        row: i + 1,
        tracking_number: trackingNumber,
        success: true,
        confidence_score: cleanedResult.confidence_score,
      })
    } catch (error: any) {
      errors.push({
        row: i + 1,
        error: error.message,
      })
    }
  }

  return {
    success: true,
    imported: results.length,
    failed: errors.length,
    results,
    errors,
  }
})
