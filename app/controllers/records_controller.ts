import type { HttpContext } from '@adonisjs/core/http'
import WaterQualityRecord from '#models/water_quality_record'
import Alert from '#models/alert'
import { DateTime } from 'luxon'

export default class RecordsController {
  async index({ inertia, request }: HttpContext) {
    const page = request.input('page', 1)
    const limit = 10

    const records = await WaterQualityRecord.query()
      .preload('operator')
      .orderBy('recorded_at', 'desc')
      .paginate(page, limit)

    const stats = {
      todayTotal: await WaterQualityRecord.query()
        .where('recorded_at', '>=', DateTime.now().startOf('day').toSQL())
        .count('* as total'),
      abnormalCount: await WaterQualityRecord.query().where('is_abnormal', true).count('* as total'),
    }

    return inertia.render('records/index', {
      records: records.serialize(),
      stats,
    })
  }

  async create({ inertia }: HttpContext) {
    return inertia.render('records/create')
  }

  async store({ request, response, session }: HttpContext) {
    const data = request.only([
      'ph',
      'chlorine',
      'temperature',
      'turbidity',
      'notes',
      'isAbnormal',
      'abnormalReason',
    ])

    const isAbnormal = data.isAbnormal || this.checkAbnormal(data)

    const record = await WaterQualityRecord.create({
      ...data,
      isAbnormal,
      recordedAt: DateTime.now(),
      operatorId: 1,
    })

    if (isAbnormal) {
      await Alert.create({
        type: 'water_quality',
        severity: this.calculateSeverity(data),
        message: `水质异常: ${data.abnormalReason || '参数超出正常范围'}`,
        recordId: record.id,
      })
    }

    session.flash('success', '水质记录已成功保存')
    return response.redirect().toRoute('records.index')
  }

  async show({ params, inertia }: HttpContext) {
    const record = await WaterQualityRecord.query()
      .where('id', params.id)
      .preload('operator')
      .firstOrFail()

    return inertia.render('records/show', {
      record: record.serialize(),
    })
  }

  private checkAbnormal(data: any): boolean {
    return (
      data.ph < 6.5 ||
      data.ph > 8.5 ||
      data.chlorine < 0.3 ||
      data.chlorine > 5.0 ||
      data.temperature < 22 ||
      data.temperature > 28 ||
      data.turbidity > 5
    )
  }

  private calculateSeverity(data: any): 'low' | 'medium' | 'high' | 'critical' {
    let score = 0

    if (data.ph < 6.0 || data.ph > 9.0) score += 2
    else if (data.ph < 6.5 || data.ph > 8.5) score += 1

    if (data.chlorine < 0.3 || data.chlorine > 5.0) score += 2

    if (data.temperature < 20 || data.temperature > 30) score += 2

    if (data.turbidity > 5) score += 1

    if (score >= 4) return 'critical'
    if (score >= 3) return 'high'
    if (score >= 2) return 'medium'
    return 'low'
  }
}
