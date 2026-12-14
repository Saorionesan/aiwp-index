export interface RunMetric {
  id: string;
  label: string;
  shortLabel: string;
  stage: string;
  strictCount: number;
  relaxedCount: number;
  strictPct: number;
  relaxedPct: number;
  totalTokens: number;
  avgTokens: number;
  avgTokensK: number;
  inputTokensM: number | null;
  cacheReadPct: number | null;
  uncachedInputTokens: number | null;
  outputTokens: number | null;
  modelCalls: number | null;
  sqlDispatches: number;
  sqlFailures: number | null;
  retrievalErrors: number | null;
  avgLatency: number;
  p25Latency: number;
  p50Latency: number;
  p75Latency: number;
  p95Latency: number;
  maxLatency: number;
  latencyBuckets: [number, number, number, number, number]; // <20, 20-40, 40-60, 60-100, >=100
  csvHttp200: number | null;
  csv429: number | null;
  receiptPct: number;
}

export const RUN_METRICS: RunMetric[] = [
  {
    id: 'run06',
    label: 'Run06 · 无语义层基线',
    shortLabel: 'Run06',
    stage: '无语义层',
    strictCount: 21,
    relaxedCount: 27,
    strictPct: 42.0,
    relaxedPct: 54.0,
    totalTokens: 9_214_540,
    avgTokens: 184_291,
    avgTokensK: 184.3,
    inputTokensM: null,
    cacheReadPct: null,
    uncachedInputTokens: null,
    outputTokens: null,
    modelCalls: null,
    sqlDispatches: 210,
    sqlFailures: null,
    retrievalErrors: null,
    avgLatency: 33.6,
    p25Latency: 17.0,
    p50Latency: 23.6,
    p75Latency: 33.9,
    p95Latency: 93.8,
    maxLatency: 241.9,
    latencyBuckets: [18, 25, 2, 3, 2],
    csvHttp200: null,
    csv429: null,
    receiptPct: 98.0,
  },
  {
    id: 'run07',
    label: 'Run07 · 初代语义层',
    shortLabel: 'Run07',
    stage: '旧语义层',
    strictCount: 24,
    relaxedCount: 29,
    strictPct: 48.0,
    relaxedPct: 58.0,
    totalTokens: 12_968_748,
    avgTokens: 259_375,
    avgTokensK: 259.4,
    inputTokensM: 12.74,
    cacheReadPct: 85.8,
    uncachedInputTokens: 1_806_967,
    outputTokens: 226_869,
    modelCalls: 486,
    sqlDispatches: 203,
    sqlFailures: 0,
    retrievalErrors: 3,
    avgLatency: 47.55,
    p25Latency: 20.9,
    p50Latency: 32.1,
    p75Latency: 50.9,
    p95Latency: 155.1,
    maxLatency: 240.0,
    latencyBuckets: [12, 19, 8, 6, 5],
    csvHttp200: 47,
    csv429: 1,
    receiptPct: 96.0,
  },
  {
    id: 'run08',
    label: 'Run08 · 紧凑检索迭代',
    shortLabel: 'Run08',
    stage: 'Batch 0/1 中期',
    strictCount: 25,
    relaxedCount: 30,
    strictPct: 50.0,
    relaxedPct: 60.0,
    totalTokens: 12_658_064,
    avgTokens: 253_161,
    avgTokensK: 253.2,
    inputTokensM: 12.45,
    cacheReadPct: 93.8,
    uncachedInputTokens: 773_372,
    outputTokens: 211_732,
    modelCalls: 496,
    sqlDispatches: 208,
    sqlFailures: 4,
    retrievalErrors: 7,
    avgLatency: 37.67,
    p25Latency: 17.4,
    p50Latency: 27.6,
    p75Latency: 42.4,
    p95Latency: 108.3,
    maxLatency: 201.3,
    latencyBuckets: [16, 20, 7, 4, 3],
    csvHttp200: 47,
    csv429: 3,
    receiptPct: 100.0,
  },
  {
    id: 'run09',
    label: 'Run09 · 语义层冷启动 v1',
    shortLabel: 'Run09',
    stage: '开箱即用 v1',
    strictCount: 26,
    relaxedCount: 31,
    strictPct: 52.0,
    relaxedPct: 62.0,
    totalTokens: 11_274_691,
    avgTokens: 225_494,
    avgTokensK: 225.5,
    inputTokensM: 11.1,
    cacheReadPct: 93.5,
    uncachedInputTokens: 726_793,
    outputTokens: 174_778,
    modelCalls: 467,
    sqlDispatches: 197,
    sqlFailures: 0,
    retrievalErrors: 1,
    avgLatency: 30.33,
    p25Latency: 17.1,
    p50Latency: 26.5,
    p75Latency: 36.7,
    p95Latency: 59.9,
    maxLatency: 101.9,
    latencyBuckets: [18, 21, 9, 1, 1],
    csvHttp200: 47,
    csv429: 3,
    receiptPct: 100.0,
  },
  {
    id: 'run10',
    label: 'Run10 · 语义层 + 反馈闭环 v7',
    shortLabel: 'Run10',
    stage: '语义+闭环 v7',
    strictCount: 26,
    relaxedCount: 33,
    strictPct: 52.0,
    relaxedPct: 66.0,
    totalTokens: 9_411_659,
    avgTokens: 188_233,
    avgTokensK: 188.2,
    inputTokensM: 9.25,
    cacheReadPct: 94.0,
    uncachedInputTokens: 554_805,
    outputTokens: 162_841,
    modelCalls: 395,
    sqlDispatches: 159,
    sqlFailures: 0,
    retrievalErrors: 0,
    avgLatency: 29.81,
    p25Latency: 17.1,
    p50Latency: 24.3,
    p75Latency: 37.8,
    p95Latency: 68.1,
    maxLatency: 79.1,
    latencyBuckets: [21, 18, 6, 5, 0],
    csvHttp200: 50,
    csv429: 0,
    receiptPct: 100.0,
  },
];

export interface DifficultyRow {
  key: 'simple' | 'moderate' | 'challenging';
  label: string;
  zhLabel: string;
  total: number;
  r06Strict: number;
  r06Relaxed: number;
  r09Strict: number;
  r09Relaxed: number;
  r10Strict: number;
  r10Relaxed: number;
  tokenDeltaVsR09: string;
}

export const DIFFICULTY_ROWS: DifficultyRow[] = [
  {
    key: 'simple',
    label: 'Simple',
    zhLabel: '简单题（单表 / 轻量聚合）',
    total: 14,
    r06Strict: 11,
    r06Relaxed: 12,
    r09Strict: 11,
    r09Relaxed: 13,
    r10Strict: 10,
    r10Relaxed: 11,
    tokenDeltaVsR09: '+14.4%',
  },
  {
    key: 'moderate',
    label: 'Moderate',
    zhLabel: '中等题（多表 JOIN / 条件过滤）',
    total: 26,
    r06Strict: 10,
    r06Relaxed: 12,
    r09Strict: 13,
    r09Relaxed: 15,
    r10Strict: 14,
    r10Relaxed: 17,
    tokenDeltaVsR09: '-24.8%',
  },
  {
    key: 'challenging',
    label: 'Challenging',
    zhLabel: '困难题（复杂子查询 / 业务口径）',
    total: 10,
    r06Strict: 0,
    r06Relaxed: 3,
    r09Strict: 2,
    r09Relaxed: 3,
    r10Strict: 2,
    r10Relaxed: 5,
    tokenDeltaVsR09: '-19.9%',
  },
];

export interface DomainRow {
  id: string;
  zhName: string;
  total: number;
  r06Relaxed: number;
  r09Relaxed: number;
  r10Relaxed: number;
  r10Strict: number;
  tokenDeltaVsR09: string;
  highlight?: string;
}

export const DOMAIN_ROWS: DomainRow[] = [
  {
    id: 'codebase_community',
    zhName: '技术问答社区',
    total: 4,
    r06Relaxed: 3,
    r09Relaxed: 4,
    r10Relaxed: 4,
    r10Strict: 4,
    tokenDeltaVsR09: '+27.1%',
    highlight: '连续满分',
  },
  {
    id: 'superhero',
    zhName: '实体属性图谱',
    total: 5,
    r06Relaxed: 4,
    r09Relaxed: 4,
    r10Relaxed: 4,
    r10Strict: 4,
    tokenDeltaVsR09: '-24.3%',
  },
  {
    id: 'toxicology',
    zhName: '化学分子毒理',
    total: 5,
    r06Relaxed: 3,
    r09Relaxed: 4,
    r10Relaxed: 4,
    r10Strict: 3,
    tokenDeltaVsR09: '-15.1%',
    highlight: '桥表自动寻路',
  },
  {
    id: 'formula_1',
    zhName: 'F1 赛事数据',
    total: 7,
    r06Relaxed: 4,
    r09Relaxed: 4,
    r10Relaxed: 5,
    r10Strict: 2,
    tokenDeltaVsR09: '-1.2%',
    highlight: '反馈提分',
  },
  {
    id: 'thrombosis_prediction',
    zhName: '临床检验诊断',
    total: 6,
    r06Relaxed: 1,
    r09Relaxed: 1,
    r10Relaxed: 4,
    r10Strict: 3,
    tokenDeltaVsR09: '-34.2%',
    highlight: 'DBC +50pp',
  },
  {
    id: 'student_club',
    zhName: '社团预算活动',
    total: 5,
    r06Relaxed: 3,
    r09Relaxed: 3,
    r10Relaxed: 3,
    r10Strict: 3,
    tokenDeltaVsR09: '+2.3%',
  },
  {
    id: 'card_games',
    zhName: '卡牌超宽表库',
    total: 5,
    r06Relaxed: 4,
    r09Relaxed: 4,
    r10Relaxed: 3,
    r10Strict: 2,
    tokenDeltaVsR09: '-23.4%',
  },
  {
    id: 'european_football_2',
    zhName: '欧洲足球统计',
    total: 5,
    r06Relaxed: 4,
    r09Relaxed: 4,
    r10Relaxed: 3,
    r10Strict: 2,
    tokenDeltaVsR09: '-2.0%',
  },
  {
    id: 'debit_card_specializing',
    zhName: '加油卡交易流水',
    total: 2,
    r06Relaxed: 1,
    r09Relaxed: 2,
    r10Relaxed: 1,
    r10Strict: 1,
    tokenDeltaVsR09: '-54.2%',
  },
  {
    id: 'california_schools',
    zhName: '加州学区考试',
    total: 3,
    r06Relaxed: 0,
    r09Relaxed: 1,
    r10Relaxed: 1,
    r10Strict: 1,
    tokenDeltaVsR09: '-3.9%',
    highlight: '冷启动破零',
  },
  {
    id: 'financial',
    zhName: '银行信贷账务',
    total: 3,
    r06Relaxed: 0,
    r09Relaxed: 0,
    r10Relaxed: 1,
    r10Strict: 1,
    tokenDeltaVsR09: '-16.2%',
    highlight: '反馈破零',
  },
];

export interface ClosedLoopGroup {
  name: string;
  desc: string;
  total: number;
  beforeRelaxed: number;
  afterRelaxed: number;
  beforeStrict: number;
  afterStrict: number;
  sqlNote: string;
  tokenNote: string;
}

export const CLOSED_LOOP_GROUPS: ClosedLoopGroup[] = [
  {
    name: '全量配对实验集',
    desc: '7 道盲码/口径失败题 + 4 道回归守卫题',
    total: 11,
    beforeRelaxed: 4,
    afterRelaxed: 10,
    beforeStrict: 4,
    afterStrict: 8,
    sqlNote: '45 → 18 条 (-60%)',
    tokenNote: 'Token 显著下降',
  },
  {
    name: 'DBC 增量编译通道',
    desc: 'Q1208 / Q1209 / Q1241 / Q125（17.6s 增量编译）',
    total: 4,
    beforeRelaxed: 0,
    afterRelaxed: 3,
    beforeStrict: 0,
    afterStrict: 2,
    sqlNote: '24 → 7 条 (-70.8%)',
    tokenNote: 'Token -47.3%',
  },
  {
    name: '在线自然语言纠偏通道',
    desc: 'Q137 / Q880 / Q881（零手写 SQL 一键提炼）',
    total: 3,
    beforeRelaxed: 0,
    afterRelaxed: 3,
    beforeStrict: 0,
    afterStrict: 2,
    sqlNote: '9 → 3 条（全 1 SQL 命中）',
    tokenNote: '单题 Token 降 51%–54%',
  },
  {
    name: '已通过回归守卫组',
    desc: 'Q859 / Q915 / Q1153 / Q1501（验证零副作用）',
    total: 4,
    beforeRelaxed: 4,
    afterRelaxed: 4,
    beforeStrict: 4,
    afterStrict: 4,
    sqlNote: '12 → 9 条 (-25.0%)',
    tokenNote: 'Token -24.3% · 0 回归',
  },
];
