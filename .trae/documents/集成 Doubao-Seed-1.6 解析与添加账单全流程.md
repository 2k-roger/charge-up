## 总览
- 在账单添加表单提交时，优先调用 Doubao-Seed-1.6 模型解析用户文本，生成结构化字段；失败时退回本地 NLP 解析。
- 在设置页新增“AI解析设置”卡片，支持保存/读取 API Key（本地加密存储），并校验格式。
- 在调用前检查 Key；缺失时给出友好提示并跳转至设置页；所有失败场景记录到本地日志，便于排查。

## 依赖与接口
- 模型API：`POST https://ark.cn-beijing.volces.com/api/v3/chat/completions`，头部 `Authorization: Bearer <API_KEY>`，模型ID使用 `doubao-seed-1-6-251015`（官方文档示例）[文档1](https://www.volcengine.com/docs/82379/1399008)、[文档2](https://www.volcengine.com/docs/82379/1099455)。
- 返回内容读取 `choices[0].message.content`，要求模型仅返回 JSON 结构：`{ date: 'YYYY-MM-DD', amount: number, category: string, timePeriod?: string, description: string }`。

## 存储层改动（不触碰既有账单数据）
- 在 `src/services/storage.ts` 中新增：
  - `getArkApiKey(): Promise<string | null>`：读取并解密本地存储键 `accounting_ark_api_key`；
  - `saveArkApiKey(key: string): Promise<void>`：加密后写入；
  - `appendApiLog(entry)`: 追加写入 `accounting_api_logs`（数组），字段包含 `id/time/endpoint/status/message/bodySnippet`；
  - `getApiLogs(): Promise<ApiLog[]>`（可选，用于后续问题诊断）。
- 说明：沿用文件内 AES 能力（`CryptoJS.AES`）加密 Key；不将 Key 混入 `UserSettings`，避免数据导出时泄露。

## 设置页 UI 与逻辑
- 在 `src/pages/Settings.tsx` 增加“AI解析设置”卡片（建议放在预算卡片之后）：
  - 输入框 `ARK API Key`，加载时读取 `getArkApiKey()` 预填；
  - 保存按钮：校验 `>=20` 字符、无空格，成功后调用 `saveArkApiKey()` 并 `success('API Key 已保存')`；失败 `error('保存失败')`；
  - 文本说明：给出 Ark 控制台获取 Key 的地址提示。
- 代码参考位置：文件已有表单范式与 Toast，用同样风格实现；参考保存用户名逻辑 `handleSaveUsername` 在 `src/pages/Settings.tsx:69`。

## 模型调用封装
- 新建 `src/services/ai.ts`：
  - `export async function parseBillTextWithDoubao(apiKey: string, text: string): Promise<NLPResult>`：
    - 构建 prompt（system 设定“你是记账助手，仅返回 JSON，不要额外文本”），user 为用户输入；
    - `fetch` Ark v3 Chat Completions；
    - 解析 `content`，去除代码块围栏，`JSON.parse`；
    - 字段兜底：
      - `date` 缺失→取当天；
      - `amount` 非法→抛错；
      - `category` 不在 `state.categories` 时：走本地 `nlpEngine.matchCategory(text)` 或回退“其他”；
    - 异常：捕获并 `storageManager.appendApiLog(...)`。

## 账单添加流程接入
- 现有添加位于 `src/components/AddBillModal.tsx` 的 `handleSubmit`（参见 `src/components/AddBillModal.tsx:35`）：
  - 改为：
    1) `const key = await storageManager.getArkApiKey()`；
    2) 若 `!key`：`warning('未配置 API Key，前往设置页面')`，自动 `navigate('/settings')`（使用 `useNavigate`）；直接返回；
    3) 调用 `parseBillTextWithDoubao(key, inputText)` 获取解析结果 `aiResult`；
    4) 若失败：记录日志并回退到 `nlpEngine.parseText(inputText)`；若仍为空→提示用户修正输入；
    5) 用最终 `parsedResult` 构造 `Bill` 并 `addBill(newBill)`（沿用现有写法）；
  - UI：
    - 解析时 `isProcessing=true` 禁用按钮，按钮 loading（文件已有）；
    - 成功→清空输入，关闭弹窗并 `success('账单添加成功')`；
    - 失败→`error('添加账单失败')`，详细错误写入日志。
- 保持实时预览：输入变化仍用本地 `nlpEngine.parseText` 即时展示，不影响提交时以云端为准的结果。

## Home 页面触点
- `src/pages/Home.tsx` 已通过 `isAddModalOpen` 控制弹窗（参见 `src/pages/Home.tsx:254-257`）；无需大改，仅确保：
  - 在“添加账单”按钮打开弹窗后，提交路径按上文改动执行；
  - 缺 Key 场景由弹窗内统一处理并跳转设置页，用户回到 `Settings` 配置后即可返回。

## 错误处理与提示（统一策略）
- Key 缺失：Toast `warning` + 路由跳转至设置页；
- 网络失败/解析失败：Toast `error`，并 `appendApiLog` 记录 `status`、`message` 与输入样本；
- 解析成功但字段不合法：Toast `error` 指明具体字段；
- UI 状态：使用“加载中”“成功”“失败”三种视觉反馈，与现有按钮 loading、错误提示保持一致风格。

## 验证与回归
- 用示例输入（文件中已有 `nlpEngine.getExamples()`）逐条测试：
  - 有 Key：云端解析成功→添加账单→Home 卡片预算与列表更新；
  - Key 缺失：弹窗提示并跳转设置页；
  - API 报错：回退本地解析，或提示修正输入；
- 检查：`Settings` 重启后仍能读到 Key（加密存储），Home 页预算卡片与列表显示正常。

## 变更文件清单
- `src/services/storage.ts`（新增 API Key 与日志方法）
- `src/services/ai.ts`（新增 Doubao 调用封装）
- `src/components/AddBillModal.tsx`（提交逻辑接入云端解析与 Key 检查）
- `src/pages/Settings.tsx`（新增 AI 解析设置卡片）
- （不修改）`src/pages/Home.tsx`（保留弹窗触点与现有统计逻辑）

## 注意
- 模型 ID 默认用官方示例 `doubao-seed-1-6-251015`，若实际需“lite”版，可将常量提取为 `MODEL_ID` 方便替换，或改为兼容接口 `https://ark.cn-beijing.volces.com/api/compatible/v1/messages`（头部 `x-api-key`）。
- 不在任何数据导出路径包含 API Key；仅本地加密存储。
