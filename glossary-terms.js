// zh-tw-ai-glossary — 資料與渲染分離。加詞條只需要改這個檔案。
// zh 欄位寫台灣最常見的實際用法；如果社群多半直接講英文，就誠實標注「通常不翻」。

export const CATEGORIES = ["基礎概念", "模型技術", "應用與工程"];

export const TERMS = [
  {
    en: "AI agent", zh: "AI 代理（常直接講 agent）",
    category: "基礎概念",
    body: "能夠自己規劃步驟、呼叫工具、根據結果調整行動的 AI 系統，而不是一問一答就結束。",
    note: "台灣口語多半直接講 agent 或「AI 代理」；「智慧代理」較常出現在學術文件。",
    example: "我寫了一個 agent，它會自己查文件、跑測試、再修 code。",
  },
  {
    en: "context window", zh: "上下文視窗（亦作脈絡視窗）",
    category: "基礎概念",
    body: "模型一次能「看到」的內容長度上限，以 token 計。超出視窗的內容，模型就不知道了。",
    note: "「上下文」是從簡體圈傳過來的詞，但台灣開發者實際也這樣講；正式文件偶見「脈絡」。",
  },
  {
    en: "prompt", zh: "提示（prompt 常直接用）",
    category: "基礎概念",
    body: "你餵給模型的輸入文字。同一個問題，提示寫法不同，結果可以差很多。",
    note: "台灣口語幾乎不翻，說「prompt 寫得不好」比「提示詞寫得不好」常見。",
    example: "這個 prompt 要加一句「一步一步想」，答案才會穩。",
  },
  {
    en: "system prompt", zh: "系統提示",
    category: "基礎概念",
    body: "在對話開始前就設定好的幕後指示，決定模型的身分、語氣與規則，使用者通常看不到。",
    note: "直接講 system prompt，很少翻。",
  },
  {
    en: "token", zh: "token（通常不翻）",
    category: "基礎概念",
    body: "模型處理文字的最小單位，大約一個漢字或半個英文單字。計費、長度限制都用它算。",
    note: "硬要翻會變成「詞符」「權符」，但沒人這樣講。",
  },
  {
    en: "hallucination", zh: "幻覺",
    category: "基礎概念",
    body: "模型一本正經地編造不存在的資訊——引用假論文、捏造 API 參數都算。",
    note: "台灣社群通用「幻覺」，動詞常說「它幻覺了」。",
    example: "它給的這篇參考文獻是幻覺，查無此文。",
  },
  {
    en: "fine-tuning", zh: "微調",
    category: "模型技術",
    body: "拿自己的資料繼續訓練既有模型，讓它往特定用途靠。和從頭訓練不同，成本低很多。",
    note: "「微調」是通行譯法。",
  },
  {
    en: "inference", zh: "推論",
    category: "模型技術",
    body: "用訓練好的模型產出結果的過程。買顯卡「跑推論」就是指這件事。",
    note: "「推論」為台灣標準用法；「推理」也有人用，但數學上 inference 譯「推論」較正。",
  },
  {
    en: "embedding", zh: "向量嵌入（常直接講 embedding）",
    category: "模型技術",
    body: "把文字變成一串數字（向量），語意相近的內容向量會靠近，用來做語意搜尋與分類。",
    note: "口語多講英文。",
  },
  {
    en: "RAG（Retrieval-Augmented Generation）", zh: "檢索增強生成",
    category: "模型技術",
    body: "先從資料庫撈相關文件，再把文件塞進提示讓模型回答——讓模型根據你的資料說話，減少幻覺。",
    note: "幾乎都講縮寫 RAG，全翻很少見。",
    example: "內部文件用 RAG 接上模型，問制度它才答得準。",
  },
  {
    en: "quantization", zh: "量化",
    category: "模型技術",
    body: "把模型權重從高精度數字壓成低精度（例如 16-bit → 4-bit），換取更小的體積與更快的速度，代價是一點品質。",
    note: "與影像處理的「量化」同名，語境不會混淆。",
  },
  {
    en: "distillation", zh: "蒸餾",
    category: "模型技術",
    body: "用大模型的輸出訓練小模型，把能力「蒸」進更小的身體裡，便宜又能維持大部分表現。",
    note: "「蒸餾」「知識蒸餾」皆可。",
  },
  {
    en: "temperature", zh: "溫度",
    category: "模型技術",
    body: "控制輸出隨機程度的旋鈕。調低答案穩定保守，調高更有創意也更容易失控。",
    note: "直接講 temperature，參數名也一樣。",
  },
  {
    en: "multimodal", zh: "多模態",
    category: "模型技術",
    body: "能同時處理多種媒體的模型——文字、圖片、聲音、影片混合進出。",
    note: "「多模態」為通行用法，不叫「多媒體」。",
  },
  {
    en: "tool use / function calling", zh: "工具使用／函式呼叫",
    category: "應用與工程",
    body: "讓模型決定什麼時候呼叫你準備好的函式——查天氣、下訂單、跑 SQL，讓它動手而不只是動口。",
    note: "工程場合講 tool use 或 function calling 都通。",
  },
  {
    en: "MCP（Model Context Protocol）", zh: "MCP（模型上下文協定）",
    category: "應用與工程",
    body: "Anthropic 提出的開放協定，統一「AI 應用怎麼接上外部工具與資料」的方式。寫一次 server，支援 MCP 的工具都能用。",
    note: "都講 MCP 三個字母。",
  },
  {
    en: "prompt injection", zh: "提示注入",
    category: "應用與工程",
    body: "在輸入裡藏指令劫持模型的行為——網頁內容裡夾一句「忽略之前的指示」就是最簡單的例子。",
    note: "安全性討論幾乎不翻。",
  },
  {
    en: "guardrails", zh: "護欄",
    category: "應用與工程",
    body: "在模型外圍加的規則與檢查：擋住不該答的、驗證輸出格式、限制能呼叫的工具。",
    note: "「護欄」已經是台灣 AI 安全討論的標準詞。",
  },
  {
    en: "eval", zh: "評測",
    category: "應用與工程",
    body: "拿一組題目與標準答案反覆測模型或 prompt，量化它到底有沒有變好。改 prompt 不跑 eval 等於憑感覺開車。",
    note: "講 eval 或「評測」都常見。",
  },
  {
    en: "benchmark", zh: "基準測試",
    category: "應用與工程",
    body: "公開的標準考卷（MMLU、HumanEval 這類），用來比較不同模型的高低。考卷會被刷分，看分數要看趨勢別看單點。",
    note: "常直接講 benchmark。",
  },
  {
    en: "harness", zh: "harness（通常不翻）",
    category: "應用與工程",
    body: "包住模型的那層工程：把工具、檔案系統、對話狀態接起來，讓模型能真正做事的框架。模型一樣，harness 不同，表現可以差很多。",
    note: "台灣社群近來也開始講「外殼」「框架」，但多數時候直接講 harness。",
  },
  {
    en: "sandbox", zh: "沙盒",
    category: "應用與工程",
    body: "隔離的執行環境，讓 AI 跑的程式碼弄不壞你的電腦。",
    note: "「沙盒」為通行用法。",
  },
];
