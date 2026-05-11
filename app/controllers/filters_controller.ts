import type { HttpContext } from '@adonisjs/core/http'
import FilterRecord from '#models/filter_record'
import Alert from '#models/alert'
import { DateTime } from 'luxon'

export default class FiltersController {
  async index({ inertia }: HttpContext) {
    const filters = await FilterRecord.query()
      .preload('operator')
      .orderBy('filter_number', 'asc')
      .orderBy('created_at', 'desc')

    const latestFilters = this.getLatestFilters(filters)
    const stats = {
      totalFilters: latestFilters.length,
      needsReplacement: latestFilters.filter((f) => f.needsReplacement).length,
      avgLifePercentage: this.calculateAvgLifePercentage(latestFilters),
    }

    return inertia.render('filters/index', {
      filters: latestFilters.map((f) => f.serialize()),
      stats,
    })
  }

  async store({ request, response, session }: HttpContext) {
    const data = request.only(['filterNumber', 'lifeHours', 'currentHours', 'notes'])
    const needsReplacement = data.currentHours >= data.lifeHours * 0.9

    const record = await FilterRecord.create({
      ...data,
      lastReplacedAt: DateTime.now(),
      operatorId: 1,
      needsReplacement,
    })

    if (needsReplacement) {
      await Alert.create({
        type: 'filter',
        severity: data.currentHours >= data.lifeHours ? 'high' : 'medium',
        message: `滤芯 #${data.filterNumber} 需要更换`,
        recordId: record.id,
      })
    }

    session.flash('success', '滤芯记录已成功保存')
    return response.redirect().toRoute('filters.index')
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

  private calculateAvgLifePercentage(filters: FilterRecord[]): number {
    if (filters.length === 0) return 0
    const total = filters.reduce((sum, f) => sum + (f.currentHours / f.lifeHours) * 100, 0)
    return Math.round(total / filters.length)
  }
}
