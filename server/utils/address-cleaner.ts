import type { AddressCleanResult } from '../../types'

const countryPatterns: Record<string, RegExp[]> = {
  '中国': [/中国|china|cn/i],
  '美国': [/美国|usa|united states/i],
  '英国': [/英国|uk|united kingdom/i],
  '德国': [/德国|germany|de/i],
  '法国': [/法国|france|fr/i],
  '日本': [/日本|japan|jp/i],
  '韩国': [/韩国|korea|kr/i],
  '澳大利亚': [/澳大利亚|australia|au/i],
}

const provincePatterns: Record<string, RegExp[]> = {
  '广东省': [/广东|guangdong/i],
  '浙江省': [/浙江|zhejiang/i],
  '江苏省': [/江苏|jiangsu/i],
  '上海市': [/上海|shanghai/i],
  '北京市': [/北京|beijing/i],
  '山东省': [/山东|shandong/i],
  '福建省': [/福建|fujian/i],
  '四川省': [/四川|sichuan/i],
  '湖北省': [/湖北|hubei/i],
  '河南省': [/河南|henan/i],
}

const cityPatterns: Record<string, RegExp[]> = {
  '深圳市': [/深圳|shenzhen/i],
  '广州市': [/广州|guangzhou/i],
  '杭州市': [/杭州|hangzhou/i],
  '南京市': [/南京|nanjing/i],
  '苏州市': [/苏州|suzhou/i],
  '宁波市': [/宁波|ningbo/i],
  '温州市': [/温州|wenzhou/i],
  '厦门市': [/厦门|xiamen/i],
  '成都市': [/成都|chengdu/i],
  '武汉市': [/武汉|wuhan/i],
}

const districtPatterns: Record<string, RegExp[]> = {
  '福田区': [/福田|futian/i],
  '南山区': [/南山|nanshan/i],
  '宝安区': [/宝安|bao'an/i],
  '罗湖区': [/罗湖|luohu/i],
  '龙岗区': [/龙岗|longgang/i],
  '龙华区': [/龙华|longhua/i],
  '浦东新区': [/浦东|pudong/i],
  '朝阳区': [/朝阳|chaoyang/i],
  '海淀区': [/海淀|haidian/i],
}

const zipPattern = /\b\d{5,6}\b/
const phonePattern = /(\+?\d{1,4}[-.\s]?)?(\(?\d{1,4}\)?[-.\s]?)?[\d-.\s]{7,12}/

export function cleanAddress(originalAddress: string): AddressCleanResult {
  let result: AddressCleanResult = {
    country: '',
    province: '',
    city: '',
    district: '',
    street: '',
    zip_code: '',
    confidence_score: 0,
    has_exception: false,
    exception_type: '',
    exception_note: '',
  }

  const address = originalAddress.toLowerCase()
  let confidence = 0
  const exceptions: string[] = []

  for (const [country, patterns] of Object.entries(countryPatterns)) {
    if (patterns.some(p => p.test(address))) {
      result.country = country
      confidence += 20
      break
    }
  }

  for (const [province, patterns] of Object.entries(provincePatterns)) {
    if (patterns.some(p => p.test(address))) {
      result.province = province
      confidence += 20
      break
    }
  }

  for (const [city, patterns] of Object.entries(cityPatterns)) {
    if (patterns.some(p => p.test(address))) {
      result.city = city
      confidence += 20
      break
    }
  }

  for (const [district, patterns] of Object.entries(districtPatterns)) {
    if (patterns.some(p => p.test(address))) {
      result.district = district
      confidence += 15
      break
    }
  }

  const zipMatch = originalAddress.match(zipPattern)
  if (zipMatch) {
    result.zip_code = zipMatch[0]
    confidence += 10
  }

  const streetParts = originalAddress
    .replace(/[，,。；;、]/g, ' ')
    .split(/\s+/)
    .filter(part => {
      if (!part || part.length < 2) return false
      if (zipPattern.test(part)) return false
      if (phonePattern.test(part)) return false
      for (const patterns of Object.values({ ...countryPatterns, ...provincePatterns, ...cityPatterns, ...districtPatterns })) {
        if (patterns.some(p => p.test(part))) return false
      }
      return true
    })

  result.street = streetParts.join(' ')

  if (!result.country) exceptions.push('未识别国家')
  if (!result.province) exceptions.push('未识别省份')
  if (!result.city) exceptions.push('未识别城市')
  if (!result.street) exceptions.push('未识别详细街道')
  if (!result.zip_code) exceptions.push('未识别邮编')

  result.confidence_score = Math.min(100, confidence)

  if (exceptions.length > 0) {
    result.has_exception = true
    result.exception_type = exceptions.length >= 3 ? '严重异常' : '轻微异常'
    result.exception_note = exceptions.join('; ')
  }

  return result
}

export function generateTrackingNumber(): string {
  const prefix = 'SF'
  const timestamp = Date.now().toString().slice(-8)
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0')
  return `${prefix}${timestamp}${random}`
}
