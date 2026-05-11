import { BaseSeeder } from '@adonisjs/lucid/seeders'
import User from '#models/user'
import WaterQualityRecord from '#models/water_quality_record'
import FilterRecord from '#models/filter_record'
import Alert from '#models/alert'
import { DateTime } from 'luxon'

export default class extends BaseSeeder {
  async run() {
    console.log('开始创建示例数据...')

    const admin = await User.firstOrCreate(
      { username: 'admin' },
      {
        username: 'admin',
        fullName: '张管理',
        email: 'admin@pool.com',
        role: 'admin',
      }
    )

    const staff = await User.firstOrCreate(
      { username: 'staff' },
      {
        username: 'staff',
        fullName: '李值班',
        email: 'staff@pool.com',
        role: 'staff',
      }
    )

    console.log('用户数据已创建')

    const now = DateTime.now()
    
    console.log('创建水质记录...')
    const waterRecords = []
    for (let i = 0; i < 30; i++) {
      const date = now.minus({ days: Math.floor(i / 3), hours: (i % 3) * 4 })
      
      const ph = 7.0 + (Math.random() - 0.5) * 2
      const chlorine = 1.5 + (Math.random() - 0.5) * 2
      const temperature = 25 + (Math.random() - 0.5) * 3
      const turbidity = 1 + Math.random() * 2
      
      const isAbnormal = i % 7 === 0
      const abnormalReason = isAbnormal 
        ? (i % 14 === 0 ? 'pH值偏低' : '余氯含量偏高')
        : null

      const record = await WaterQualityRecord.create({
        recordedAt: date,
        ph: isAbnormal ? (i % 2 === 0 ? 5.8 : 9.2) : Math.round(ph * 100) / 100,
        chlorine: isAbnormal ? (i % 2 === 0 ? 0.1 : 6.0) : Math.round(chlorine * 100) / 100,
        temperature: Math.round(temperature * 10) / 10,
        turbidity: Math.round(turbidity * 100) / 100,
        operatorId: i % 2 === 0 ? admin.id : staff.id,
        notes: i % 5 === 0 ? '常规检查记录' : null,
        isAbnormal,
        abnormalReason,
      })

      waterRecords.push(record)
    }
    console.log(`已创建 ${waterRecords.length} 条水质记录`)

    console.log('创建异常记录的告警...')
    for (const record of waterRecords.filter(r => r.isAbnormal)) {
      await Alert.create({
        type: 'water_quality',
        severity: record.ph < 6.0 || record.ph > 9.0 ? 'high' : 'medium',
        message: `水质异常: ${record.abnormalReason || '参数超出正常范围'}`,
        recordId: record.id,
        status: ['open', 'acknowledged', 'resolved'][Math.floor(Math.random() * 3)] as any,
      })
    }

    console.log('创建滤芯记录...')
    const filterNumbers = [1, 2, 3, 4]
    const filterRecords = []
    
    for (const num of filterNumbers) {
      const lifeHours = 2000
      const currentHours = num * 500 + Math.random() * 300
      const needsReplacement = currentHours >= lifeHours * 0.9

      const record = await FilterRecord.create({
        filterNumber: num,
        lastReplacedAt: now.minus({ days: num * 30 }),
        lifeHours,
        currentHours: Math.round(currentHours),
        needsReplacement,
        operatorId: num % 2 === 0 ? admin.id : staff.id,
        notes: needsReplacement ? '建议尽快更换滤芯' : null,
      })

      filterRecords.push(record)

      if (needsReplacement) {
        await Alert.create({
          type: 'filter',
          severity: currentHours >= lifeHours ? 'high' : 'medium',
          message: `滤芯 #${num} 需要更换`,
          recordId: record.id,
          status: currentHours >= lifeHours ? 'open' : 'acknowledged',
        })
      }
    }

    console.log(`已创建 ${filterRecords.length} 条滤芯记录`)
    console.log('示例数据创建完成！')
  }
}
