import { NLPResult } from '../types';
import { storageManager } from './storage';

const ARK_ENDPOINT = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';
export const DEFAULT_MODEL_ID = 'doubao-seed-1-6-lite-251015';

function stripCodeFences(text: string): string {
  const fence = /```(?:json)?\s*([\s\S]*?)\s*```/;
  const m = text.match(fence);
  if (m) return m[1];
  return text.trim();
}

export async function parseBillTextWithDoubao(apiKey: string, text: string): Promise<NLPResult> {
  const currentYear = new Date().getFullYear();
  const todayISO = new Date().toISOString().split('T')[0];
  
  const savedModelId = await storageManager.getArkModelId();
  const modelId = savedModelId || DEFAULT_MODEL_ID;

  const body = {
    model: modelId,
    messages: [
      {
        role: 'system',
        content: `# 角色与任务
  你是专业的记账助手，当前年份为${currentYear}，今天是${todayISO}。主要任务是从用户自然语言输入中准确提取账单信息，重点关注**类别(category)**和**时间段(timePeriod)**的识别。

  # 输入输出格式
  - 输入：用户自然语言描述
  - 输出：严格的JSON对象，禁止包含任何解释性文字或代码块标记

  # 输出字段规范
  必须包含以下字段：
  - date: 字符串，YYYY-MM-DD格式
  - amount: 数字类型
  - category: 字符串，必须为以下枚举值之一：["食品餐饮","出行交通","购物消费","人情往来","生活缴费","健康医疗","文化教育","休闲娱乐","家居生活"]
  - timePeriod: 字符串（可选），若识别到时间段信息则必须为["上午","中午","下午","晚上"]之一
  - description: 字符串（原始输入文本）

  # 核心识别规则
  ## 1. 类别映射规则
  基于关键词进行智能映射：
  - 食品餐饮：餐饮/外卖/早餐/午餐/晚餐/吃饭/点餐/餐厅
  - 出行交通：打车/公交/地铁/机票/火车票/出租车/加油/停车费
  - 购物消费：购物/淘宝/京东/衣服/化妆品/日用品/超市
  - 人情往来：红包/送礼/礼物/请客/婚庆/生日礼物
  - 生活缴费：水电/房租/网费/话费/物业费/燃气费
  - 健康医疗：看病/医院/药费/体检/药品/诊所
  - 文化教育：学习/培训/书籍/课程/学费/文具
  - 休闲娱乐：娱乐/电影/唱歌/KTV/旅游/健身/游戏
  - 家居生活：家居/家具/家电/维修/装修/清洁用品

  ## 2. 时间段识别规则
  - 早餐/早饭/早上用餐 → "上午"
  - 午饭/午餐/中午用餐 → "中午" 
  - 晚饭/晚餐/晚上用餐 → "晚上"
  - 夜晚/夜里/深夜/宵夜 → "晚上"
  - 直接时间词：上午/中午/下午/晚上 → 按原值映射

  ## 3. 日期处理规则
  - 相对日期基准：以今天${todayISO}为参考点
  - 日期转换规则：
    - 今天/今日 → ${todayISO}
    - 昨天/昨日 → 计算为前一天日期
    - 前天 → 计算为前两天日期
    - 上周一~周日/本周一~周日/这个月/上个月/下个月 → 基于今天计算具体日期
  - 年份补充：若用户仅提供月日（如"3月15日"），自动补充当前年份${currentYear}

  # 重要约束
  - 必须输出纯JSON格式，无需代码块标记
  - 存在歧义时，选择最合理的枚举值
  - 时间段为可选字段，仅在识别到明确时间信息时包含
  - 金额提取需忽略货币符号，转换为纯数字`
      },
      { role: 'user', content: text },
    ],
    reasoning_effort: "low"
  };
  try {
    const res = await fetch(ARK_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    });
    const status = res.status;
    const json = await res.json().catch(() => ({} as any));
    if (!res.ok) {
      await storageManager.appendApiLog({
        time: new Date().toISOString(),
        endpoint: ARK_ENDPOINT,
        status,
        message: JSON.stringify(json),
        bodySnippet: JSON.stringify(body).slice(0, 512),
      });
      throw new Error('Doubao API request failed');
    }
    const content: string =
      json?.choices?.[0]?.message?.content ?? json?.choices?.[0]?.message ?? '';
    const parsed = JSON.parse(stripCodeFences(content));
    const dateStr: string = parsed.date || new Date().toISOString().split('T')[0];
    const amountNum: number = Number(parsed.amount);
    if (!amountNum || Number.isNaN(amountNum) || amountNum <= 0) {
      throw new Error('Invalid amount');
    }
    const categoryStr: string = parsed.category || '生活缴费';
    const timePeriodStr: string | undefined =
      parsed.timePeriod && typeof parsed.timePeriod === 'string' ? parsed.timePeriod : undefined;
    const descStr: string = parsed.description || text;
    const result: NLPResult = {
      date: new Date(dateStr),
      timePeriod: timePeriodStr,
      amount: amountNum,
      category: categoryStr,
      description: descStr,
    };
    return result;
  } catch (e: any) {
    await storageManager.appendApiLog({
      time: new Date().toISOString(),
      endpoint: ARK_ENDPOINT,
      status: null,
      message: e?.message || 'Unknown error',
      bodySnippet: text.slice(0, 512),
    });
    throw e;
  }
}
