import type { HttpContext } from '@adonisjs/core/http'
import WaterQualityRecord from '#models/water_quality_record'
import FilterRecord from '#models/filter_record'
import Alert from '#models/alert'
import { DateTime } from 'luxon'

export default class DashboardController {
  async index({ inertia }: HttpContext) {
    const today = DateTime.now().startOf('day')

    const recentRecords = await WaterQualityRecord.query()
      .preload('operator')
      .orderBy('recorded_at', 'desc')
      .limit(10)

    const activeAlerts = await Alert.query()
      .whereIn('status', ['open', 'acknowledged'])
      .orderBy('created_at', 'desc')
      .limit(10)

    const allFilters = await FilterRecord.query()
      .preload('operator')
      .orderBy('created_at', 'desc')
    const latestFilters = this.getLatestFilters(allFilters)

    const stats = {
      todayRecords: await WaterQualityRecord.query()
        .where('recorded_at', '>=', today.toSQL())
        .count('* as total'),
      abnormalToday: await WaterQualityRecord.query()
        .where('recorded_at', '>=', today.toSQL())
        .where('is_abnormal', true)
        .count('* as total'),
      openAlerts: await Alert.query().where('status', 'open').count('* as total'),
      filtersNeedingReplacement: latestFilters.filter((f) => f.needsReplacement).length,
    }

    return inertia.render('dashboard/index', {
      recentRecords: recentRecords.map((r) => r.serialize()),
      activeAlerts: activeAlerts.map((a) => a.serialize()),
      filters: latestFilters.map((f) => f.serialize()),
      stats,
    })
  }

  private getLatestFilters(filters: FilterRecord[]): FilterRecord[] {
    const latestMap = new Map<number, FilterRecord>()
    filters.forEach((filter) => {
      const existing = latestMap.get(filter.filterNumber)
      if (!existing || filter.createdAt > existing.createdAt) {
        latestMap.set(filter.filterNumber, filter)
      }
    })
    return Array.from(latestMap.values())
  }
}
