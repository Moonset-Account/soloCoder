import type { HttpContext } from '@adonisjs/core/http'
import WaterQualityRecord from '#models/water_quality_record'
import FilterRecord from '#models/filter_record'
import { DateTime } from 'luxon'

export default class AnalyticsController {
  async index({ inertia, request }: HttpContext) {
    const timeRange = request.input('timeRange', 'week')
    const { startDate, endDate } = this.calculateDateRange(timeRange)

    const waterRecords = await WaterQualityRecord.query()
      .where('recorded_at', '>=', startDate.toSQL())
      .where('recorded_at', '<=', endDate.toSQL())
      .orderBy('recorded_at', 'asc')

    const filterRecords = await FilterRecord.query()
      .where('created_at', '>=', startDate.toSQL())
      .where('created_at', '<=', endDate.toSQL())
      .orderBy('created_at', 'asc')

    const trends = {
      ph: this.calculateTrend(waterRecords, 'ph'),
      chlorine: this.calculateTrend(waterRecords, 'chlorine'),
      temperature: this.calculateTrend(waterRecords, 'temperature'),
      turbidity: this.calculateTrend(waterRecords, 'turbidity'),
    }

    const summary = {
      totalRecords: waterRecords.length,
      abnormalCount: waterRecords.filter((r) => r.isAbnormal).length,
      avgPh: this.calculateAverage(waterRecords, 'ph'),
      avgChlorine: this.calculateAverage(waterRecords, 'chlorine'),
      avgTemperature: this.calculateAverage(waterRecords, 'temperature'),
      avgTurbidity: this.calculateAverage(waterRecords, 'turbidity'),
    }

    return inertia.render('analytics/index', {
      timeRange,
      trends,
      summary,
      timeSeriesData: waterRecords.map((r) => ({
        time: r.recordedAt.toFormat('yyyy-MM-dd HH:mm'),
        ph: r.ph,
        chlorine: r.chlorine,
        temperature: r.temperature,
        turbidity: r.turbidity,
      })),
      filterData: filterRecords.map((r) => ({
        time: r.createdAt.toFormat('yyyy-MM-dd HH:mm'),
        filterNumber: r.filterNumber,
        lifePercentage: (r.currentHours / r.lifeHours) * 100,
      })),
    })
  }

  private calculateDateRange(timeRange: string) {
    const endDate = DateTime.now()
    let startDate: DateTime

    switch (timeRange) {
      case 'day':
        startDate = endDate.minus({ days: 1 })
        break
      case 'week':
        startDate = endDate.minus({ weeks: 1 })
        break
      case 'month':
        startDate = endDate.minus({ months: 1 })
        break
      case 'quarter':
        startDate = endDate.minus({ months: 3 })
        break
      default:
        startDate = endDate.minus({ weeks: 1 })
    }

    return { startDate, endDate }
  }

  private calculateTrend(records: any[], field: string): 'up' | 'down' | 'stable' {
    if (records.length < 2) return 'stable'

    const firstHalf = records.slice(0, Math.floor(records.length / 2))
    const secondHalf = records.slice(Math.floor(records.length / 2))

    const firstAvg = firstHalf.reduce((sum, r) => sum + r[field], 0) / firstHalf.length
    const secondAvg = secondHalf.reduce((sum, r) => sum + r[field], 0) / secondHalf.length

    const diff = ((secondAvg - firstAvg) / firstAvg) * 100

    if (Math.abs(diff) < 2) return 'stable'
    return diff > 0 ? 'up' : 'down'
  }

  private calculateAverage(records: any[], field: string): number {
    if (records.length === 0) return 0
    const sum = records.reduce((acc, r) => acc + r[field], 0)
    return Math.round((sum / records.length) * 100) / 100
  }
}
