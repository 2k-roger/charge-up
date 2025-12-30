import { NLPResult } from '../types';

/**
 * BillNLPEngine
 * 解析账单相关的自然语言文本，提取日期、时间段、金额、类别和原始描述。
 * 保持运行时稳定性与性能，避免误判日期为金额等常见问题。
 */
export class BillNLPEngine {
  private static instance: BillNLPEngine;

  /** 固定日期格式匹配：MM.DD */
  private static readonly DATE_MM_DOT_D = /(\d{1,2})\.(\d{1,2})/;
  /** 含单位金额匹配：数字后跟“元/块” */
  private static readonly AMOUNT_WITH_UNIT = /(\d+(?:\.\d{1,2})?)\s*[元块]/;
  /** 通用数字匹配：整数或两位以内小数 */
  private static readonly NUMBER_PATTERN = /(\d+(?:\.\d{1,2})?)/g;
  /** 中文金额匹配：中文数字可选“元”单位 */
  private static readonly CHINESE_AMOUNT = /([零一二三四五六七八九十百千]+)元?/;

  private readonly dateKeywords: Readonly<Record<string, number>> = {
    今天: 0,
    今日: 0,
    昨天: -1,
    昨日: -1,
    前天: -2,
    前日: -2,
    明天: 1,
    明日: 1,
    这个月: 0,
    本月: 0,
    上个月: -1,
    上月: -1,
    下个月: 1,
    下月: 1,
  } as const;

  private readonly timeKeywords: Readonly<Record<string, string>> = {
    早饭: '上午',
    早餐: '上午',
    午饭: '中午',
    午餐: '中午',
    晚饭: '晚上',
    晚餐: '晚上',
    上午: '上午',
    中午: '中午',
    下午: '下午',
    晚上: '晚上',
    夜里: '晚上',
    夜晚: '晚上',
    深夜: '晚上',
  } as const;

  private readonly categoryKeywords: Readonly<Record<string, string>> = {
    餐饮: '食品餐饮',
    吃饭: '食品餐饮',
    餐费: '食品餐饮',
    伙食: '食品餐饮',
    食物: '食品餐饮',
    外卖: '食品餐饮',
    早餐: '食品餐饮',
    早饭: '食品餐饮',
    午餐: '食品餐饮',
    午饭: '食品餐饮',
    晚餐: '食品餐饮',
    晚饭: '食品餐饮',
    夜宵: '食品餐饮',

    交通: '出行交通',
    打车: '出行交通',
    公交: '出行交通',
    地铁: '出行交通',
    火车: '出行交通',
    高铁: '出行交通',
    飞机: '出行交通',
    机票: '出行交通',
    油费: '出行交通',
    加油: '出行交通',
    停车: '出行交通',
    过路费: '出行交通',

    购物: '购物消费',
    买东西: '购物消费',
    消费: '购物消费',
    淘宝: '购物消费',
    京东: '购物消费',
    拼多多: '购物消费',
    衣服: '购物消费',
    鞋子: '购物消费',
    化妆品: '购物消费',
    日用品: '购物消费',
    会员: '购物消费',

    人情: '人情往来',
    红包: '人情往来',
    送礼: '人情往来',
    礼物: '人情往来',
    份子钱: '人情往来',
    请客: '人情往来',
    聚餐: '人情往来',
    聚会: '人情往来',

    缴费: '生活缴费',
    水电: '生活缴费',
    电费: '生活缴费',
    水费: '生活缴费',
    燃气: '生活缴费',
    煤气: '生活缴费',
    网费: '生活缴费',
    话费: '生活缴费',
    物业费: '生活缴费',
    房租: '生活缴费',
    租金: '生活缴费',

    医疗: '健康医疗',
    看病: '健康医疗',
    医院: '健康医疗',
    药费: '健康医疗',
    药品: '健康医疗',
    体检: '健康医疗',
    牙医: '健康医疗',
    药店: '健康医疗',
    医保: '健康医疗',

    教育: '文化教育',
    学习: '文化教育',
    培训: '文化教育',
    书籍: '文化教育',
    书本: '文化教育',
    教材: '文化教育',
    课程: '文化教育',
    学费: '文化教育',
    文具: '文化教育',

    娱乐: '休闲娱乐',
    休闲: '休闲娱乐',
    游戏: '休闲娱乐',
    电影: '休闲娱乐',
    唱歌: '休闲娱乐',
    KTV: '休闲娱乐',
    旅游: '休闲娱乐',
    旅行: '休闲娱乐',
    健身: '休闲娱乐',
    运动: '休闲娱乐',
    足球: '休闲娱乐',
    篮球: '休闲娱乐',
    羽毛球: '休闲娱乐',
    乒乓球: '休闲娱乐',
    马戏: '休闲娱乐',

    家居: '家居生活',
    家具: '家居生活',
    家电: '家居生活',
    装修: '家居生活',
    维修: '家居生活',
    清洁: '家居生活',
  } as const;

  private constructor() {}

  static getInstance(): BillNLPEngine {
    if (!BillNLPEngine.instance) {
      BillNLPEngine.instance = new BillNLPEngine();
    }
    return BillNLPEngine.instance;
  }

  /**
   * 解析文本，返回结构化结果
   * @param text 原始输入文本
   * @returns NLPResult 或 null（当解析失败时）
   */
  parseText(text: string): NLPResult | null {
    try {
      const trimmed = text.trim();
      if (!trimmed) return null;

      const date = this.parseDate(trimmed);
      const amount = this.parseAmount(trimmed);
      const category = this.matchCategory(trimmed);
      const timePeriod = this.parseTimePeriod(trimmed);

      if (amount == null || !category) {
        return null;
      }

      return {
        date,
        timePeriod,
        amount,
        category,
        description: trimmed,
      };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error('[BillNLPEngine] parseText error:', msg);
      return null;
    }
  }

  /**
   * 解析日期，支持固定格式 MM.DD 和相对日期关键词
   */
  private parseDate(text: string): Date {
    const today = new Date();
    const wMap: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 7, 天: 7 };
    const upper = text.match(/上周([一二三四五六日天])/);
    const current = text.match(/本周([一二三四五六日天])/);
    if (upper || current) {
      const ch = (upper ? upper[1] : current![1]) as keyof typeof wMap;
      const idx = wMap[ch];
      const jsDay = today.getDay();
      const isoStartOffset = (jsDay + 6) % 7;
      const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - isoStartOffset + (upper ? -7 : 0));
      return new Date(start.getFullYear(), start.getMonth(), start.getDate() + (idx - 1));
    }

    const fixed = text.match(BillNLPEngine.DATE_MM_DOT_D);
    if (fixed) {
      const month = parseInt(fixed[1]);
      const day = parseInt(fixed[2]);
      // 验证日期合法性，并检查前文是否为类别（若是类别，则该数字极可能是金额而非日期）
      if (this.isValidDate(month, day)) {
        const preText = text.substring(0, fixed.index || 0);
        if (!this.isEndsWithCategory(preText)) {
          return new Date(today.getFullYear(), month - 1, day);
        }
      }
    }

    for (const [keyword, daysOffset] of Object.entries(this.dateKeywords)) {
      if (text.includes(keyword)) {
        const date = new Date(today);
        date.setDate(date.getDate() + daysOffset);
        return date;
      }
    }
    return today;
  }

  /**
   * 解析金额，优先识别带单位的数字，避免与日期数字冲突
   */
  private parseAmount(text: string): number | null {
    const unit = text.match(BillNLPEngine.AMOUNT_WITH_UNIT);
    if (unit) return parseFloat(unit[1]);

    const numsIter = text.matchAll(BillNLPEngine.NUMBER_PATTERN);
    const nums = Array.from(numsIter).map((m) => ({
      val: parseFloat(m[1]),
      index: m.index || 0,
      raw: m[1],
    }));

    if (nums.length === 0) {
      const cn = text.match(BillNLPEngine.CHINESE_AMOUNT);
      if (cn) return this.parseChineseNumber(cn[1]);
      return null;
    }

    const fixed = text.match(BillNLPEngine.DATE_MM_DOT_D);
    let ds = -1;
    let de = -1;
    if (fixed) {
      const m = parseInt(fixed[1]);
      const d = parseInt(fixed[2]);
      // 验证日期合法性，并检查前文是否为类别
      if (this.isValidDate(m, d)) {
        const preText = text.substring(0, fixed.index || 0);
        // 如果前面不是类别，才将其视为日期并进行排除；否则视为金额，不排除
        if (!this.isEndsWithCategory(preText)) {
          ds = fixed.index ?? -1;
          de = ds + fixed[0].length;
        }
      }
    }

    const candidates = ds === -1
      ? nums
      : nums.filter((n) => {
          const end = n.index + n.raw.length;
          return !(n.index >= ds && end <= de);
        });

    if (candidates.length > 0) {
      return candidates[candidates.length - 1].val;
    }
    return null;
  }

  /**
   * 将中文数字解析为阿拉伯数字
   */
  private parseChineseNumber(chinese: string): number {
    const dict: Record<string, number> = {
      零: 0,
      一: 1,
      二: 2,
      三: 3,
      四: 4,
      五: 5,
      六: 6,
      七: 7,
      八: 8,
      九: 9,
      十: 10,
      百: 100,
      千: 1000,
    };
    let result = 0;
    let temp = 0;
    for (let i = 0; i < chinese.length; i++) {
      const ch = chinese[i];
      const v = dict[ch];
      if (v >= 10) {
        if (temp === 0) temp = 1;
        result += temp * v;
        temp = 0;
      } else {
        temp = v;
      }
    }
    return result + temp;
  }

  /**
   * 匹配类别关键词，必要时根据时间关键词推断
   */
  private matchCategory(text: string): string {
    for (const [kw, cat] of Object.entries(this.categoryKeywords)) {
      if (text.includes(kw)) return cat;
    }
    return '购物消费';
  }

  /**
   * 检查日期是否合法（简单检查）
   */
  private isValidDate(m: number, d: number): boolean {
    if (m < 1 || m > 12) return false;
    const days = [0, 31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return d >= 1 && d <= days[m];
  }

  /**
   * 检查文本是否以类别关键词结尾（忽略末尾空格）
   */
  private isEndsWithCategory(text: string): boolean {
    const trimmed = text.trim();
    for (const kw of Object.keys(this.categoryKeywords)) {
      if (trimmed.endsWith(kw)) return true;
    }
    return false;
  }

  /**
   * 解析时间段关键词为标准枚举值
   */
  private parseTimePeriod(text: string): string | undefined {
    for (const [kw, period] of Object.entries(this.timeKeywords)) {
      if (text.includes(kw)) return period;
    }
    return undefined;
  }

  /**
   * 返回示例输入供前端展示与用户参考
   */
  getExamples(): string[] {
    return [
      '今天早餐10块',
      '昨天午饭15元',
      '上周三出行交通50元',
      '本月购物消费200块',
      '11.23晚饭30元',
      '上周六娱乐100块',
      '昨天医疗看病200元',
      '今天交通打车25元',
    ];
  }
}

export const nlpEngine = BillNLPEngine.getInstance();
