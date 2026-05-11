import { getDatabase, insertSampleData } from '~/server/utils/database'

export default defineNitroPlugin(() => {
  const db = getDatabase()
  insertSampleData()
  console.log('数据库初始化完成，示例数据已插入')
})
