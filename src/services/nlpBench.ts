import { performance } from 'perf_hooks'
import { nlpEngine } from './nlpEngine'
import type { NLPResult } from '../types'

const samples: string[] = [
  '今天早餐10块',
  '昨天午饭15元',
  '上周三出行交通50元',
  '本月购物消费200块',
  '11.23晚饭30元',
  '上周六娱乐100块',
  '昨天医疗看病200元',
  '今天交通打车25元',
  '11.23 晚饭 30',
  '11.23晚饭 30元',
  '11.23 30元 晚饭',
]

function legacyParseDate(text: string): Date {
  const today = new Date()
  const fixedDateMatch = text.match(/(\d{1,2})\.(\d{1,2})/)
  if (fixedDateMatch) {
    const month = parseInt(fixedDateMatch[1])
    const day = parseInt(fixedDateMatch[2])
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return new Date(today.getFullYear(), month - 1, day)
    }
  }
  const dateKeywords: Record<string, number> = {
    今天: 0, 今日: 0, 昨天: -1, 昨日: -1, 前天: -2, 前日: -2,
    明天: 1, 明日: 1,
    上周一: -7, 上周二: -8, 上周三: -9, 上周四: -10, 上周五: -11, 上周六: -12, 上周日: -13, 上周天: -13,
    本周一: -6, 本周二: -5, 本周三: -4, 本周四: -3, 本周五: -2, 本周六: -1, 本周日: 0, 本周天: 0,
    这个月: 0, 本月: 0, 上个月: -1, 上月: -1, 下个月: 1, 下月: 1,
  }
  for (const [keyword, daysOffset] of Object.entries(dateKeywords)) {
    if (text.includes(keyword)) {
      const date = new Date(today)
      date.setDate(date.getDate() + daysOffset)
      return date
    }
  }
  return today
}

function legacyParseAmount(text: string): number | null {
  const amountWithUnitMatch = text.match(/(\d+(?:\.\d{1,2})?)\s*[元块]/)
  if (amountWithUnitMatch) {
    return parseFloat(amountWithUnitMatch[1])
  }
  const allNumbers = text.matchAll(/(\d+(?:\.\d{1,2})?)/g)
  const numbers = Array.from(allNumbers).map((m) => ({
    val: parseFloat(m[1]),
    index: m.index || 0,
    raw: m[1],
  }))
  if (numbers.length === 0) {
    const chineseNumberMatch = text.match(/([零一二三四五六七八九十百千]+)元?/)
    if (chineseNumberMatch) {
      const dict: Record<string, number> = { 零: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 百: 100, 千: 1000 }
      let result = 0
      let temp = 0
      for (let i = 0; i < chineseNumberMatch[1].length; i++) {
        const v = dict[chineseNumberMatch[1][i]]
        if (v >= 10) {
          if (temp === 0) temp = 1
          result += temp * v
          temp = 0
        } else {
          temp = v
        }
      }
      return result + temp
    }
    return null
  }
  const fixedDateMatch = text.match(/(\d{1,2})\.(\d{1,2})/)
  let ds = -1
  let de = -1
  if (fixedDateMatch) {
    const m = parseInt(fixedDateMatch[1])
    const d = parseInt(fixedDateMatch[2])
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      ds = fixedDateMatch.index ?? -1
      de = ds + fixedDateMatch[0].length
    }
  }
  const valid = numbers.filter((n) => {
    if (ds !== -1) {
      const end = n.index + n.raw.length
      if (n.index >= ds && end <= de) return false
    }
    return true
  })
  if (valid.length > 0) return valid[valid.length - 1].val
  return null
}

function bench(name: string, fn: (s: string) => unknown, iterations = 5000) {
  const start = performance.now()
  for (let i = 0; i < iterations; i++) {
    const s = samples[i % samples.length]
    fn(s)
  }
  const end = performance.now()
  return end - start
}

function run() {
  const iterations = 10000
  const engineAny: { parseAmount: (t: string) => number | null; parseDate: (t: string) => Date; parseText: (t: string) => NLPResult | null } = nlpEngine as unknown as { parseAmount: (t: string) => number | null; parseDate: (t: string) => Date; parseText: (t: string) => NLPResult | null }

  const tAmountLegacy = bench('legacy amount', legacyParseAmount, iterations)
  const tAmountNew = bench('new amount', (s) => engineAny.parseAmount(s), iterations)
  const tDateLegacy = bench('legacy date', legacyParseDate, iterations)
  const tDateNew = bench('new date', (s) => engineAny.parseDate(s), iterations)
  const tParseText = bench('parseText', (s) => engineAny.parseText(s), iterations)

  const report = {
    iterations,
    amount_ms: { legacy: tAmountLegacy, optimized: tAmountNew, speedup: tAmountLegacy / tAmountNew },
    date_ms: { legacy: tDateLegacy, optimized: tDateNew, speedup: tDateLegacy / tDateNew },
    parseText_ms: tParseText,
  }
  console.log(JSON.stringify(report, null, 2))
}

run()
