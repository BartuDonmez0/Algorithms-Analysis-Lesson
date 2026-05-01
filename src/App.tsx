import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'

type ArrayKind = 'shuffled' | 'sorted'
type MissingPickMode = 'random' | 'manual'

type AlgorithmId = 'bit-shrink-lsb' | 'bit-shrink-msb'
type Language = 'tr' | 'en'
type CodeLang = 'ts' | 'py' | 'java' | 'cpp' | 'c'

type ExecControls = {
  run: string
  pause: string
  step: string
  back: string
  reset: string
}

type CostBreakdown = {
  scannedElements: number
  bitChecks: number
  comparisons: number
}

type AlgorithmStep = {
  stepNo: number
  currentArray: number[]
  currentMatrix: number[][] // rows: numbers, cols: bits (MSB..LSB)
  checkedColumn: number // 0..bits-1 (MSB..LSB)
  zeroCount: number
  oneCount: number
  delta: number
  foundBit: 0 | 1
  remainingCandidates: number[]
  foundBitsMSBToLSB: Array<0 | 1 | null>
  explanation: string
  cost: CostBreakdown
}

const I18N = {
  tr: {
    appTitle: 'Algoritma ve Analizi Dersi',
    appSubtitle: 'Algoritma görselleştirme + adım/maliyet analizi',
    lang: 'Dil',
    codeAnalysis: 'Kod analizi',
    close: 'Kapat',
    codeLanguage: 'Kod dili',
    memory: 'Bellek',
    estimatedTime: 'Tahmini süre',
    operations: 'İşlem',
    hexAddr: 'Adres',
    value: 'Değer',
    randomPick: 'Random seç',
    generateArray: 'Dizi üret',
    start: 'Başlat',
    controls: 'Kontroller',
    rangeN: 'n (0..n aralığı)',
    totalCount: (nMaxInclusive: number) => `Toplam sayı adedi: ${nMaxInclusive + 1} (1 tanesi eksik olacak)`,
    bitCount: 'bit sayısı',
    minBits: (minBits: number) => `Minimum gerekli bit: ${minBits}`,
    arrayType: 'dizi tipi',
    shuffled: 'karışık (sırasız)',
    sorted: 'sıralı',
    missingPick: 'eksik sayı seçimi',
    manual: 'elle',
    random: 'random',
    selectedMissing: (v: number) => `Seçilen eksik sayı: ${v}`,
    algorithm: 'algoritma',
    algoLSB: 'Bit say + daralt (LSB→MSB)',
    algoMSB: 'Bit say + daralt (MSB→LSB)',
    lsbRuleTitle: 'LSB kuralı (Δ ile)',
    lsbRuleBody: 'Δ ∈ {1,2} ⇒ bit=1;  Δ ∈ {-1,0} ⇒ bit=0',
    msbRuleTitle: 'MSB kuralı (klasik)',
    msbRuleBody:
      'Kural: 0..n aralığında (prefix’e göre) beklenen 0/1 sayıları ile adaylarda görülen 0/1 sayıları karşılaştırılır. Eksik olan taraftaki bit seçilir.',
    exec: {
      run: 'Çalıştır',
      pause: 'Durdur',
      step: 'İleri',
      back: 'Geri',
      reset: 'Sıfırla',
    } satisfies ExecControls,
    generatedArray: 'üretilen dizi',
    noArrayYet: 'Henüz dizi yok. “Dizi üret”e bas.',
    notGeneratedYet: 'Not: Dizi henüz üretilmedi.',
    missingInThisArray: (v: number) => `Bu dizide eksik bırakılan sayı: ${v}`,
    matrixTitle: 'Matris (bit görünümü)',
    matrixEmpty: '“Başlat” dediğinde burada adım adım daralan matrisi göreceksin.',
    shrunkCandidates: 'Daraltılmış adaylar',
    stepAndCost: 'Adım & maliyet',
    reset: 'Başa dön',
    prev: 'Önceki',
    next: 'Sonraki',
    play: 'Oynat',
    stop: 'Dur',
    step: 'Adım',
    column: 'Sütun',
    n0: 'n0',
    n1: 'n1',
    delta: 'Δ',
    foundBit: 'Bulunan bit',
    explanation: 'Açıklama',
    foundBits: 'Bulunan bitler (MSB→LSB)',
    costTable: 'Maliyet tablosu',
    scanned: 'Taranan',
    bitChecks: 'Bit kontrol',
    comparisons: 'Karşılaştırma',
    total: 'Toplam',
    theoreticalLSB: 'Teorik (LSB→MSB): T(n)=n·log₂(n) ⇒ Θ(n log n)',
    theoreticalMSB: 'Teorik (MSB→LSB): T(n)=log₂(n) ⇒ Θ(log n)',
    noStepsYet: 'Henüz adım yok.',
    emptySet: '(boş)',
    stepExplanation: (colHuman: number, zeroCount: number, oneCount: number, delta: number, foundBit: 0 | 1) =>
      `Sütun ${colHuman} (MSB→LSB) kontrol edildi. n0=${zeroCount}, n1=${oneCount}, Δ=${delta}. ` +
      `Kural: n0>n1 ise eksik bit=1, değilse 0. Bu adımda bulunan bit=${foundBit}.`,
    introTitle: 'Hoş geldin',
    introGoalTitle: 'Amaç',
    introGoalBody:
      'Bu sayfa, “0..n aralığında bir sayı eksik” problemini adım adım görselleştirir. Her adımda bit matrisi daralır; n0, n1 ve Δ değerlerini ve maliyeti görürsün.',
    introHowTitle: 'Nasıl kullanılır?',
    introHowBody:
      '1) n ve eksik sayı seçimini ayarla.\n2) Dizi tipini değiştir (sıralı/karışık).\n3) “Dizi üret” ile örneği oluştur.\n4) “Başlat” ile adım adım çözümü izle.\n5) “Kod analizi” ile akışı çalıştır/durdur.',
    introTipTitle: 'Not',
    introTipBody:
      'LSB→MSB seçeneği Δ kuralı ile, MSB→LSB seçeneği klasik n0/n1 kuralı ile bit seçer.',
  },
  en: {
    appTitle: 'Algorithms & Analysis Lesson',
    appSubtitle: 'Algorithm visualization + step/cost analysis',
    lang: 'Language',
    codeAnalysis: 'Code analysis',
    close: 'Close',
    codeLanguage: 'Language',
    memory: 'Memory',
    estimatedTime: 'Estimated time',
    operations: 'Ops',
    hexAddr: 'Address',
    value: 'Value',
    randomPick: 'Pick random',
    generateArray: 'Generate array',
    start: 'Start',
    controls: 'Controls',
    rangeN: 'n (range 0..n)',
    totalCount: (nMaxInclusive: number) => `Total numbers: ${nMaxInclusive + 1} (exactly 1 will be missing)`,
    bitCount: 'bit width',
    minBits: (minBits: number) => `Minimum required bits: ${minBits}`,
    arrayType: 'array type',
    shuffled: 'shuffled (unsorted)',
    sorted: 'sorted',
    missingPick: 'missing number',
    manual: 'manual',
    random: 'random',
    selectedMissing: (v: number) => `Selected missing: ${v}`,
    algorithm: 'algorithm',
    algoLSB: 'Count bits + shrink (LSB→MSB)',
    algoMSB: 'Count bits + shrink (MSB→LSB)',
    lsbRuleTitle: 'LSB rule (via Δ)',
    lsbRuleBody: 'Δ ∈ {1,2} ⇒ bit=1;  Δ ∈ {-1,0} ⇒ bit=0',
    msbRuleTitle: 'MSB rule (classic)',
    msbRuleBody:
      'Rule: compare expected 0/1 counts in range 0..n (given the current prefix) with observed counts in candidates; pick the missing side.',
    exec: {
      run: 'Run',
      pause: 'Pause',
      step: 'Step',
      back: 'Back',
      reset: 'Reset',
    } satisfies ExecControls,
    generatedArray: 'generated array',
    noArrayYet: 'No array yet. Click “Generate array”.',
    notGeneratedYet: 'Note: the array has not been generated yet.',
    missingInThisArray: (v: number) => `Missing in this array: ${v}`,
    matrixTitle: 'Matrix (bit view)',
    matrixEmpty: 'After you press “Start”, you will see the shrinking matrix step by step here.',
    shrunkCandidates: 'Shrunk candidates',
    stepAndCost: 'Step & cost',
    reset: 'Reset',
    prev: 'Prev',
    next: 'Next',
    play: 'Play',
    stop: 'Stop',
    step: 'Step',
    column: 'Column',
    n0: 'n0',
    n1: 'n1',
    delta: 'Δ',
    foundBit: 'Found bit',
    explanation: 'Explanation',
    foundBits: 'Found bits (MSB→LSB)',
    costTable: 'Cost table',
    scanned: 'Scanned',
    bitChecks: 'Bit checks',
    comparisons: 'Comparisons',
    total: 'Total',
    theoreticalLSB: 'Theory (LSB→MSB): T(n)=n·log₂(n) ⇒ Θ(n log n)',
    theoreticalMSB: 'Theory (MSB→LSB): T(n)=log₂(n) ⇒ Θ(log n)',
    noStepsYet: 'No steps yet.',
    emptySet: '(empty)',
    stepExplanation: (colHuman: number, zeroCount: number, oneCount: number, delta: number, foundBit: 0 | 1) =>
      `Checked column ${colHuman} (MSB→LSB). n0=${zeroCount}, n1=${oneCount}, Δ=${delta}. ` +
      `Rule: if n0>n1 then missing bit=1, else 0. Found bit=${foundBit}.`,
    introTitle: 'Welcome',
    introGoalTitle: 'Goal',
    introGoalBody:
      'This page visualizes the “one missing number in 0..n” problem step by step. Each step shrinks the bit matrix; you can see n0, n1, Δ and the cost.',
    introHowTitle: 'How to use',
    introHowBody:
      '1) Set n and missing-number mode.\n2) Change array type (sorted/shuffled).\n3) Click “Generate array”.\n4) Click “Start” to watch steps.\n5) Use “Code analysis” to run/pause the flow.',
    introTipTitle: 'Note',
    introTipBody:
      'LSB→MSB uses the Δ-rule; MSB→LSB uses the classic n0/n1 rule.',
  },
} satisfies Record<Language, Record<string, unknown>>

function toHex(n: number, width = 8) {
  const s = Math.max(0, n >>> 0).toString(16).toUpperCase()
  return '0x' + s.padStart(width, '0')
}

function clampInt(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, Math.trunc(value)))
}

function bitsNeededForMaxInclusive(nMaxInclusive: number) {
  if (nMaxInclusive <= 0) return 1
  return Math.max(1, Math.floor(Math.log2(nMaxInclusive)) + 1)
}

function toBitsMSBFirst(value: number, bits: number): number[] {
  const out: number[] = []
  for (let i = bits - 1; i >= 0; i--) out.push((value >> i) & 1)
  return out
}

function buildMatrix(values: number[], bits: number): number[][] {
  return values.map((v) => toBitsMSBFirst(v, bits))
}

function formatNumberList(values: number[], perLine = 10) {
  if (values.length === 0) return ''
  const lines: string[] = []
  for (let i = 0; i < values.length; i += perLine) {
    lines.push(values.slice(i, i + perLine).join(', '))
  }
  return lines.join('\n')
}

function buildCodeSnippets(bitsExpr: string) {
  const ts_msb = [
    'function findMissing(arr: number[], bits: number): number {',
    '  let candidates = [...arr];',
    '  const found: (0|1|null)[] = Array(bits).fill(null);',
    '  for (let col = 0; col < bits; col++) {',
    '    let n0 = 0, n1 = 0;',
    `    const shift = bits - 1 - col;`,
    '    for (const v of candidates) {',
    '      const b = (v >> shift) & 1;',
    '      if (b === 0) n0++; else n1++;',
    '    }',
    '    const bit: 0|1 = n0 > n1 ? 1 : 0;',
    '    found[col] = bit;',
    '    candidates = candidates.filter(v => (((v >> shift) & 1) === bit));',
    '    if (candidates.length <= 1) break;',
    '  }',
    '  return found.reduce((x, b) => (x << 1) | (b ?? 0), 0);',
    '}',
  ]

  const ts_lsb = [
    'function findMissing(arr: number[], bits: number): number {',
    '  let candidates = [...arr];',
    '  const found: (0|1|null)[] = Array(bits).fill(null);',
    '  for (let col = 0; col < bits; col++) {',
    '    let n0 = 0, n1 = 0;',
    `    const shift = col; // LSB -> MSB`,
    '    for (const v of candidates) {',
    '      const b = (v >> shift) & 1;',
    '      if (b === 0) n0++; else n1++;',
    '    }',
    '    const delta = n0 - n1;',
    '    const bit: 0|1 = (delta === 1 || delta === 2) ? 1 : 0;',
    '    found[col] = bit;',
    '    candidates = candidates.filter(v => (((v >> shift) & 1) === bit));',
    '  }',
    '  return found.reduce((x, b) => (x << 1) | (b ?? 0), 0);',
    '}',
  ]

  const py_msb = [
    'def find_missing(arr, bits):',
    '    candidates = list(arr)',
    '    found = [None] * bits',
    '    for col in range(bits):',
    '        n0 = n1 = 0',
    '        shift = bits - 1 - col',
    '        for v in candidates:',
    '            b = (v >> shift) & 1',
    '            if b == 0: n0 += 1',
    '            else: n1 += 1',
    '        bit = 1 if n0 > n1 else 0',
    '        found[col] = bit',
    '        candidates = [v for v in candidates if ((v >> shift) & 1) == bit]',
    '        if len(candidates) <= 1: break',
    '    out = 0',
    '    for b in found:',
    '        out = (out << 1) | (0 if b is None else b)',
    '    return out',
  ]

  const py_lsb = [
    'def find_missing(arr, bits):',
    '    candidates = list(arr)',
    '    found = [None] * bits',
    '    for col in range(bits):',
    '        n0 = n1 = 0',
    '        shift = col  # LSB -> MSB',
    '        for v in candidates:',
    '            b = (v >> shift) & 1',
    '            if b == 0: n0 += 1',
    '            else: n1 += 1',
    '        delta = n0 - n1',
    '        bit = 1 if delta in (1, 2) else 0',
    '        found[col] = bit',
    '        candidates = [v for v in candidates if ((v >> shift) & 1) == bit]',
    '    out = 0',
    '    for b in found:',
    '        out = (out << 1) | (0 if b is None else b)',
    '    return out',
  ]

  const java_msb = [
    'static int findMissing(int[] arr, int bits) {',
    '  int[] candidates = java.util.Arrays.copyOf(arr, arr.length);',
    '  int candLen = candidates.length;',
    '  int[] found = new int[bits]; // 0/1 (default 0)',
    '  for (int col = 0; col < bits; col++) {',
    '    int n0 = 0, n1 = 0;',
    `    int shift = bits - 1 - col;`,
    '    for (int i = 0; i < candLen; i++) {',
    '      int b = (candidates[i] >> shift) & 1;',
    '      if (b == 0) n0++; else n1++;',
    '    }',
    '    int bit = (n0 > n1) ? 1 : 0;',
    '    found[col] = bit;',
    '    int[] next = new int[candLen];',
    '    int nextLen = 0;',
    '    for (int i = 0; i < candLen; i++) {',
    '      int b = (candidates[i] >> shift) & 1;',
    '      if (b == bit) next[nextLen++] = candidates[i];',
    '    }',
    '    candidates = next; candLen = nextLen;',
    '    if (candLen <= 1) break;',
    '  }',
    '  int out = 0;',
    '  for (int col = 0; col < bits; col++) out = (out << 1) | found[col];',
    '  return out;',
    '}',
  ]

  const java_lsb = [
    'static int findMissing(int[] arr, int bits) {',
    '  int[] candidates = java.util.Arrays.copyOf(arr, arr.length);',
    '  int candLen = candidates.length;',
    '  int[] found = new int[bits];',
    '  for (int col = 0; col < bits; col++) {',
    '    int n0 = 0, n1 = 0;',
    '    int shift = col; // LSB -> MSB',
    '    for (int i = 0; i < candLen; i++) {',
    '      int b = (candidates[i] >> shift) & 1;',
    '      if (b == 0) n0++; else n1++;',
    '    }',
    '    int delta = n0 - n1;',
    '    int bit = (delta == 1 || delta == 2) ? 1 : 0;',
    '    found[col] = bit;',
    '    int[] next = new int[candLen];',
    '    int nextLen = 0;',
    '    for (int i = 0; i < candLen; i++) {',
    '      int b = (candidates[i] >> shift) & 1;',
    '      if (b == bit) next[nextLen++] = candidates[i];',
    '    }',
    '    candidates = next; candLen = nextLen;',
    '  }',
    '  int out = 0;',
    '  for (int col = 0; col < bits; col++) out = (out << 1) | found[col];',
    '  return out;',
    '}',
  ]

  const cpp_msb = [
    'int findMissing(const std::vector<int>& arr, int bits) {',
    '  std::vector<int> candidates = arr;',
    '  std::vector<int> found(bits, 0);',
    '  for (int col = 0; col < bits; col++) {',
    '    int n0 = 0, n1 = 0;',
    '    int shift = bits - 1 - col;',
    '    for (int v : candidates) {',
    '      int b = (v >> shift) & 1;',
    '      if (b == 0) n0++; else n1++;',
    '    }',
    '    int bit = (n0 > n1) ? 1 : 0;',
    '    found[col] = bit;',
    '    std::vector<int> next;',
    '    next.reserve(candidates.size());',
    '    for (int v : candidates) {',
    '      int b = (v >> shift) & 1;',
    '      if (b == bit) next.push_back(v);',
    '    }',
    '    candidates.swap(next);',
    '    if (candidates.size() <= 1) break;',
    '  }',
    '  int out = 0;',
    '  for (int b : found) out = (out << 1) | b;',
    '  return out;',
    '}',
  ]

  const cpp_lsb = [
    'int findMissing(const std::vector<int>& arr, int bits) {',
    '  std::vector<int> candidates = arr;',
    '  std::vector<int> found(bits, 0);',
    '  for (int col = 0; col < bits; col++) {',
    '    int n0 = 0, n1 = 0;',
    '    int shift = col; // LSB -> MSB',
    '    for (int v : candidates) {',
    '      int b = (v >> shift) & 1;',
    '      if (b == 0) n0++; else n1++;',
    '    }',
    '    int delta = n0 - n1;',
    '    int bit = (delta == 1 || delta == 2) ? 1 : 0;',
    '    found[col] = bit;',
    '    std::vector<int> next;',
    '    next.reserve(candidates.size());',
    '    for (int v : candidates) {',
    '      int b = (v >> shift) & 1;',
    '      if (b == bit) next.push_back(v);',
    '    }',
    '    candidates.swap(next);',
    '  }',
    '  int out = 0;',
    '  for (int b : found) out = (out << 1) | b;',
    '  return out;',
    '}',
  ]

  const c_msb = [
    'int find_missing(const int* arr, int n, int bits) {',
    '  int* cand = malloc(n * sizeof(int));',
    '  memcpy(cand, arr, n * sizeof(int));',
    '  int candLen = n;',
    '  int* found = calloc(bits, sizeof(int));',
    '  for (int col = 0; col < bits; col++) {',
    '    int n0 = 0, n1 = 0;',
    '    int shift = bits - 1 - col;',
    '    for (int i = 0; i < candLen; i++) {',
    '      int b = (cand[i] >> shift) & 1;',
    '      if (b == 0) n0++; else n1++;',
    '    }',
    '    int bit = (n0 > n1) ? 1 : 0;',
    '    found[col] = bit;',
    '    int* next = malloc(candLen * sizeof(int));',
    '    int nextLen = 0;',
    '    for (int i = 0; i < candLen; i++) {',
    '      int b = (cand[i] >> shift) & 1;',
    '      if (b == bit) next[nextLen++] = cand[i];',
    '    }',
    '    free(cand); cand = next; candLen = nextLen;',
    '    if (candLen <= 1) break;',
    '  }',
    '  int out = 0;',
    '  for (int col = 0; col < bits; col++) out = (out << 1) | found[col];',
    '  free(found); free(cand);',
    '  return out;',
    '}',
  ]

  const c_lsb = [
    'int find_missing(const int* arr, int n, int bits) {',
    '  int* cand = malloc(n * sizeof(int));',
    '  memcpy(cand, arr, n * sizeof(int));',
    '  int candLen = n;',
    '  int* found = calloc(bits, sizeof(int));',
    '  for (int col = 0; col < bits; col++) {',
    '    int n0 = 0, n1 = 0;',
    '    int shift = col; /* LSB -> MSB */',
    '    for (int i = 0; i < candLen; i++) {',
    '      int b = (cand[i] >> shift) & 1;',
    '      if (b == 0) n0++; else n1++;',
    '    }',
    '    int delta = n0 - n1;',
    '    int bit = (delta == 1 || delta == 2) ? 1 : 0;',
    '    found[col] = bit;',
    '    int* next = malloc(candLen * sizeof(int));',
    '    int nextLen = 0;',
    '    for (int i = 0; i < candLen; i++) {',
    '      int b = (cand[i] >> shift) & 1;',
    '      if (b == bit) next[nextLen++] = cand[i];',
    '    }',
    '    free(cand); cand = next; candLen = nextLen;',
    '  }',
    '  int out = 0;',
    '  for (int col = 0; col < bits; col++) out = (out << 1) | found[col];',
    '  free(found); free(cand);',
    '  return out;',
    '}',
  ]

  return {
    msb: { ts: ts_msb, py: py_msb, java: java_msb, cpp: cpp_msb, c: c_msb },
    lsb: { ts: ts_lsb, py: py_lsb, java: java_lsb, cpp: cpp_lsb, c: c_lsb },
    bitsExpr,
  }
}

function shuffleInPlace<T>(arr: T[], rnd = Math.random) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function generateArrayFromRange(params: {
  nMaxInclusive: number
  kind: ArrayKind
  missing: number
}) {
  const { nMaxInclusive, kind, missing } = params
  const arr: number[] = []
  for (let i = 0; i <= nMaxInclusive; i++) {
    if (i !== missing) arr.push(i)
  }
  if (kind === 'shuffled') shuffleInPlace(arr)
  return arr
}

function runBitShrinkUnsorted(params: {
  array: number[]
  bits: number
  algorithm: AlgorithmId
  lang: Language
}) {
  const { array, bits, algorithm, lang } = params
  let candidates = [...array]
  const steps: AlgorithmStep[] = []
  const foundBitsMSBToLSB: Array<0 | 1 | null> = Array(bits).fill(null)

  for (let i = 0; i < bits; i++) {
    const checkedColumn = algorithm === 'bit-shrink-msb' ? i : bits - 1 - i
    const shift = algorithm === 'bit-shrink-msb' ? bits - 1 - i : i

    let n0 = 0
    let n1 = 0
    for (const v of candidates) {
      const b = (v >> shift) & 1
      if (b === 0) n0++
      else n1++
    }

    const delta = n0 - n1
    const foundBit: 0 | 1 =
      algorithm === 'bit-shrink-msb'
        ? n0 > n1
          ? 1
          : 0
        : delta === 1 || delta === 2
          ? 1
          : 0

    foundBitsMSBToLSB[checkedColumn] = foundBit

    const nextCandidates: number[] = []
    for (const v of candidates) {
      const b = (v >> shift) & 1
      if (b === foundBit) nextCandidates.push(v)
    }

    const explanation =
      algorithm === 'bit-shrink-msb'
        ? lang === 'tr'
          ? `Sütun ${checkedColumn + 1} (MSB→LSB) kontrol edildi. n0=${n0}, n1=${n1}, Δ=${delta}. ` +
            `Kural: n0>n1 ise eksik bit=1, değilse 0. Bu adımda bulunan bit=${foundBit}.`
          : `Checked column ${checkedColumn + 1} (MSB→LSB). n0=${n0}, n1=${n1}, Δ=${delta}. ` +
            `Rule: if n0>n1 then missing bit=1, else 0. Found bit=${foundBit}.`
        : lang === 'tr'
          ? `Bit b${i} (LSB→MSB) kontrol edildi. n0=${n0}, n1=${n1}, Δ=${delta}. ` +
            `LSB kuralı: Δ∈{1,2} ⇒ bit=1; Δ∈{-1,0} ⇒ bit=0. Bu adımda bulunan bit=${foundBit}.`
          : `Checked bit b${i} (LSB→MSB). n0=${n0}, n1=${n1}, Δ=${delta}. ` +
            `LSB rule: Δ∈{1,2} ⇒ bit=1; Δ∈{-1,0} ⇒ bit=0. Found bit=${foundBit}.`

    steps.push({
      stepNo: steps.length + 1,
      currentArray: [...candidates],
      currentMatrix: buildMatrix(candidates, bits),
      checkedColumn,
      zeroCount: n0,
      oneCount: n1,
      delta,
      foundBit,
      remainingCandidates: [...nextCandidates],
      foundBitsMSBToLSB: [...foundBitsMSBToLSB],
      explanation,
      cost: {
        scannedElements: candidates.length,
        bitChecks: candidates.length,
        comparisons: candidates.length,
      },
    })

    candidates = nextCandidates
  }

  const missingValue = foundBitsMSBToLSB.reduce<number>((acc, b) => (acc << 1) | (b ?? 0), 0)
  return { steps, missingValue }
}

function App() {
  const [lang, setLang] = useState<Language>('tr')
  const t = I18N[lang]
  const [showIntro, setShowIntro] = useState(true)

  const [nMaxInclusive, setNMaxInclusive] = useState(15)
  const minBits = useMemo(() => bitsNeededForMaxInclusive(nMaxInclusive), [nMaxInclusive])
  const bits = minBits
  const [vizBits, setVizBits] = useState(bits)
  const [showCode, setShowCode] = useState(false)
  const [codeLang, setCodeLang] = useState<CodeLang>('py')
  const [codeRunning, setCodeRunning] = useState(false)
  const [codeTraceIndex, setCodeTraceIndex] = useState(0) // which line in trace
  const codeTimer = useRef<number | null>(null)
  const codeBlockRef = useRef<HTMLDivElement | null>(null)
  const activeCodeLineRef = useRef<HTMLDivElement | null>(null)

  const [arrayKind, setArrayKind] = useState<ArrayKind>('shuffled')
  const [missingPickMode, setMissingPickMode] = useState<MissingPickMode>('manual')
  const [manualMissing, setManualMissing] = useState(6)

  const [algorithm, setAlgorithm] = useState<AlgorithmId>('bit-shrink-lsb')

  const [array, setArray] = useState<number[]>([])
  const [missing, setMissing] = useState<number>(6)

  const [steps, setSteps] = useState<AlgorithmStep[]>([])
  const [activeStepIndex, setActiveStepIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const playTimer = useRef<number | null>(null)
  const [runAlgorithm, setRunAlgorithm] = useState<AlgorithmId | null>(null)

  useEffect(() => {
    if (!isPlaying) return
    if (steps.length === 0) return
    if (playTimer.current) window.clearInterval(playTimer.current)
    playTimer.current = window.setInterval(() => {
      setActiveStepIndex((i) => {
        const next = i + 1
        if (next >= steps.length) {
          setIsPlaying(false)
          return i
        }
        return next
      })
    }, 900)
    return () => {
      if (playTimer.current) window.clearInterval(playTimer.current)
      playTimer.current = null
    }
  }, [isPlaying, steps.length])

  useEffect(() => {
    if (!showIntro) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIntro(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showIntro])

  const totalCost = useMemo(() => {
    const sum: CostBreakdown = { scannedElements: 0, bitChecks: 0, comparisons: 0 }
    for (const s of steps) {
      sum.scannedElements += s.cost.scannedElements
      sum.bitChecks += s.cost.bitChecks
      sum.comparisons += s.cost.comparisons
    }
    return sum
  }, [steps])

  const estimated = useMemo(() => {
    // Basit ama tutarlı bir tahmin modeli:
    // ops = scanned + bitChecks + comparisons; 1 op ~ 35ns
    const ops = totalCost.scannedElements + totalCost.bitChecks + totalCost.comparisons
    const nsPerOp = 35
    const totalNs = ops * nsPerOp
    const ms = totalNs / 1_000_000
    return { ops, ms, nsPerOp }
  }, [totalCost])

  const code = useMemo(() => buildCodeSnippets('bits - 1 - col'), [])

  const activeStep = steps[activeStepIndex]
  const displayBits = activeStep ? vizBits : bits

  // Code panel açılınca senkron başlangıç: buton handler'larında yapılır (effect içinde state set etmeyelim).

  const algoForCode = algorithm
  const algoForUI = steps.length ? (runAlgorithm ?? algorithm) : algorithm

  const codeSteps = useMemo(() => {
    const variant = algoForCode === 'bit-shrink-lsb' ? 'lsb' : 'msb'
    const pack = variant === 'lsb' ? code.lsb : code.msb
    return pack[codeLang]
  }, [algoForCode, code, codeLang])

  const exec = t.exec as ExecControls

  const currentTrace = useMemo(() => {
    // Kodu “gerçekten” izlemek için satır numaralarını snippet içinden çıkar.
    const idxOf = (pred: (s: string) => boolean) => {
      const idx = codeSteps.findIndex(pred)
      return idx >= 0 ? idx + 1 : null
    }
    const outerFor = idxOf((s) => s.includes('for') && s.includes('col') && s.includes('bits'))
    const initCounts = idxOf((s) => s.includes('n0') && s.includes('n1') && (s.includes('= 0') || s.includes('=0')))
    const shiftLine = idxOf((s) => s.includes('shift') || s.includes('const shift'))
    const innerFor = idxOf(
      (s) =>
        s.includes('for') &&
        (s.includes('candidates') || s.includes('candLen') || s.includes('candLen')),
    )
    const bitLine = idxOf((s) => s.includes('>>') && s.includes('& 1'))
    const countLine = idxOf((s) => s.includes('n0') && (s.includes('++') || s.includes('+= 1')))
    const deltaLine = idxOf((s) => s.includes('delta') && s.includes('='))
    const decideLine = idxOf((s) => s.includes('bit') && (s.includes('n0 > n1') || s.includes('delta')))
    const assignLine = idxOf((s) => s.includes('found') && s.includes('= bit'))
    const filterLine = idxOf((s) => s.includes('filter') || s.includes('nextLen') || s.includes('next.push_back'))

    const seq = [outerFor, initCounts, shiftLine, innerFor, bitLine, countLine, deltaLine, decideLine, assignLine, filterLine]
      .filter((x): x is number => typeof x === 'number')

    return seq.length ? seq : [1]
  }, [codeSteps])

  function codeResetToMain() {
    setCodeRunning(false)
    setCodeTraceIndex(0)
    setActiveStepIndex(0)
  }

  const codeStepForward = useMemo(() => {
    return () => {
    setCodeTraceIndex((i) => {
      const next = i + 1
      if (next < currentTrace.length) return next
      // trace bitti -> bir sonraki algorithm step'e geç
      setActiveStepIndex((s) => {
        const last = Math.max(0, steps.length - 1)
        if (s >= last) {
          // son adım + trace bitti => dur
          setCodeRunning(false)
          return s
        }
        return Math.min(last, s + 1)
      })
      return 0
    })
    }
  }, [currentTrace.length, steps.length])

  function codeStepBack() {
    setCodeTraceIndex((i) => {
      if (i > 0) return i - 1
      // trace başındayız -> bir önceki step'e geç
      setActiveStepIndex((s) => Math.max(0, s - 1))
      return Math.max(0, currentTrace.length - 1)
    })
  }

  useEffect(() => {
    if (!codeRunning) {
      if (codeTimer.current) window.clearInterval(codeTimer.current)
      codeTimer.current = null
      return
    }
    if (codeTimer.current) window.clearInterval(codeTimer.current)
    codeTimer.current = window.setInterval(() => {
      codeStepForward()
    }, 450)
    return () => {
      if (codeTimer.current) window.clearInterval(codeTimer.current)
      codeTimer.current = null
    }
  }, [codeRunning, codeStepForward])

  useEffect(() => {
    if (!showCode) return
    if (!activeCodeLineRef.current) return
    activeCodeLineRef.current.scrollIntoView({ block: 'center', inline: 'nearest' })
  }, [showCode, codeTraceIndex, codeLang, algorithm, activeStepIndex])

  const memoryRows = useMemo(() => {
    // Adım değiştikçe “farklı bellek bölgesi” hissi vermek için base adresini kaydır.
    // (Gerçek adres değil, görselleştirme için tutarlı sahte adres.)
    const base = 0x00ff_1000 + activeStepIndex * 0x400
    // int (4 byte) gibi düşünelim
    const stride = 0x4
    let values = activeStep?.currentArray ?? array
    if (values.length === 0 && steps.length) {
      // Son adımda adaylar boşalabiliyor; en yakın boş olmayan adımı göster.
      for (let i = Math.min(activeStepIndex, steps.length - 1); i >= 0; i--) {
        const candidate = steps[i]?.currentArray ?? []
        if (candidate.length) {
          values = candidate
          break
        }
      }
    }
    const shown = values.slice(0, 48)
    if (shown.length === 0) {
      return [{ addr: toHex(base, 8), value: '-' as unknown as number }]
    }
    return shown.map((v, idx) => ({
      addr: toHex(base + idx * stride, 8),
      value: v,
    }))
  }, [activeStep, array, activeStepIndex, steps, lang])

  const resultBits = useMemo(() => {
    if (steps.length === 0) return Array(displayBits).fill(null) as Array<0 | 1 | null>
    return steps[Math.min(activeStepIndex, steps.length - 1)]?.foundBitsMSBToLSB ?? []
  }, [activeStepIndex, displayBits, steps])

  function chooseMissingValue() {
    // Random modda da seçilen sayı manuelMissing içinde tutuluyor (UI kutusu da güncellensin diye)
    return clampInt(manualMissing, 0, nMaxInclusive)
  }

  const plannedMissing = chooseMissingValue()
  const generatedMissing = array.length ? missing : null

  const validationBits = useMemo(() => {
    if (generatedMissing === null) return null
    return toBitsMSBFirst(generatedMissing, displayBits).map((b) => b as 0 | 1)
  }, [generatedMissing, displayBits])

  function pickRandomMissing() {
    const v = Math.floor(Math.random() * (nMaxInclusive + 1))
    setMissingPickMode('random')
    setManualMissing(v)
  }

  function handleGenerate() {
    const chosenMissing = chooseMissingValue()
    setMissing(chosenMissing)
    const arr = generateArrayFromRange({ nMaxInclusive, kind: arrayKind, missing: chosenMissing })
    setArray(arr)
    setVizBits(bits)
    setSteps([])
    setActiveStepIndex(0)
    setIsPlaying(false)
    setRunAlgorithm(null)
  }

  function handleRun() {
    if (array.length === 0) handleGenerate()
    const arr = array.length
      ? array
      : generateArrayFromRange({ nMaxInclusive, kind: arrayKind, missing: chooseMissingValue() })
    setVizBits(bits)
    const run = runBitShrinkUnsorted({ array: arr, bits, algorithm, lang })
    setSteps(run.steps)
    setActiveStepIndex(0)
    setIsPlaying(false)
    setRunAlgorithm(algorithm)
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="title">
          <div className="titleRow">
            <div className="titleLine">{t.appTitle as string}</div>
          </div>
          <div className="subtitle">{t.appSubtitle as string}</div>
        </div>
        <div className="topbarActions">
          <select
            aria-label={t.lang as string}
            value={lang}
            onChange={(e) => setLang(e.target.value as Language)}
            style={{ width: 'auto', padding: '8px 10px' }}
          >
            <option value="tr">TR</option>
            <option value="en">EN</option>
          </select>
          <button
            className="btn"
            type="button"
            onClick={() => {
              setCodeRunning(false)
              setCodeTraceIndex(0)
              setShowCode(true)
            }}
          >
            {t.codeAnalysis as string}
          </button>
        </div>
      </header>

      <main className="layout">
        <aside className="panel">
          <h2>{t.controls as string}</h2>
          <div className="field">
            <label>{t.rangeN as string}</label>
            <input
              type="number"
              value={nMaxInclusive}
              min={1}
              max={1023}
              onChange={(e) => setNMaxInclusive(clampInt(e.target.valueAsNumber, 1, 1023))}
            />
            <div className="hint">{(t.totalCount as (n: number) => string)(nMaxInclusive)}</div>
          </div>

          <div className="field">
            <label>{t.bitCount as string}</label>
            <input
              type="number"
              value={bits}
              min={minBits}
              max={16}
              disabled
              onChange={() => {}}
            />
            <div className="hint">{(t.minBits as (m: number) => string)(minBits)}</div>
          </div>

          <div className="field">
            <label>{t.arrayType as string}</label>
            <select value={arrayKind} onChange={(e) => setArrayKind(e.target.value as ArrayKind)}>
              <option value="shuffled">{t.shuffled as string}</option>
              <option value="sorted">{t.sorted as string}</option>
            </select>
          </div>

          <div className="field">
            <label>{t.missingPick as string}</label>
            <div className="missingRow">
              <select
                value={missingPickMode}
                onChange={(e) => {
                  const mode = e.target.value as MissingPickMode
                  setMissingPickMode(mode)
                  if (mode === 'random') {
                    const v = Math.floor(Math.random() * (nMaxInclusive + 1))
                    setManualMissing(v)
                  }
                }}
              >
                <option value="manual">{t.manual as string}</option>
                <option value="random">{t.random as string}</option>
              </select>
              <input
                type="number"
                value={manualMissing}
                min={0}
                max={nMaxInclusive}
                disabled={missingPickMode !== 'manual'}
                onChange={(e) => setManualMissing(clampInt(e.target.valueAsNumber, 0, nMaxInclusive))}
              />
              <button
                className="btn btnLink"
                type="button"
                onClick={() => {
                  pickRandomMissing()
                }}
              >
                {t.randomPick as string}
              </button>
            </div>
            <div className="hint">{(t.selectedMissing as (v: number) => string)(plannedMissing)}</div>
          </div>

          <div className="field">
            <label>{t.algorithm as string}</label>
            <select value={algorithm} onChange={(e) => setAlgorithm(e.target.value as AlgorithmId)}>
              <option value="bit-shrink-lsb">{t.algoLSB as string}</option>
              <option value="bit-shrink-msb">{t.algoMSB as string}</option>
            </select>
          </div>

          <div className="field">
            <label>{t.generatedArray as string}</label>
            <div className="codeBox">
              {array.length ? formatNumberList(array, 10) : (t.noArrayYet as string)}
            </div>
            <div className="hint">
              {generatedMissing === null ? (
                <>{t.notGeneratedYet as string}</>
              ) : (
                <>{(t.missingInThisArray as (v: number) => string)(generatedMissing)}</>
              )}
            </div>
          </div>

          <div className="controlsBottom">
            <button className="btn primary" type="button" onClick={handleGenerate}>
              {t.generateArray as string}
            </button>
            <button className="btn primary" type="button" onClick={handleRun}>
              {t.start as string}
            </button>
          </div>
        </aside>

        <section className="panel center" style={{ ['--bits' as never]: displayBits }}>
          <h2>{t.matrixTitle as string}</h2>
          {!activeStep ? (
            <div className="empty">
              {t.matrixEmpty as string}
            </div>
          ) : (
            <>
              <div
                className="matrixT"
                style={{ ['--cand' as never]: activeStep.currentArray.length }}
              >
                <div className="matrixTopLeft" />
                {activeStep.currentArray.map((v) => (
                  <div key={v} className="matrixColHead">
                    {v}
                  </div>
                ))}

                {Array.from({ length: displayBits }).map((_, bitRowIdx) => {
                  const bitLabel = `b${displayBits - 1 - bitRowIdx}`
                  const isCheckedRow = bitRowIdx === activeStep.checkedColumn
                  return (
                    <div key={bitLabel} className="matrixBitRow">
                      <div className={`matrixBitHead ${isCheckedRow ? 'checked' : ''}`}>{bitLabel}</div>
                      {activeStep.currentMatrix.map((rowBits, colIdx) => {
                        const b = rowBits[bitRowIdx]
                        return (
                          <div key={colIdx} className={`cell ${isCheckedRow ? 'checked' : ''}`}>
                            {b}
                          </div>
                        )
                      })}
                    </div>
                  )
                })}
              </div>
              <div className="shrink">
                <div className="shrinkTitle">{t.shrunkCandidates as string}</div>
                <div className="codeBox small">
                  {activeStep.remainingCandidates.length
                    ? activeStep.remainingCandidates.join(', ')
                    : (t.emptySet as string)}
                </div>
              </div>
            </>
          )}
        </section>

        <aside className="panel">
          <h2>{t.stepAndCost as string}</h2>

          <div className="stepNav">
            <button className="btn" type="button" onClick={() => setActiveStepIndex(0)} disabled={!steps.length}>
              {t.reset as string}
            </button>
            <button
              className="btn"
              type="button"
              onClick={() => setActiveStepIndex((i) => Math.max(0, i - 1))}
              disabled={!steps.length || activeStepIndex === 0}
            >
              {t.prev as string}
            </button>
            <button
              className="btn"
              type="button"
              onClick={() => setActiveStepIndex((i) => Math.min(steps.length - 1, i + 1))}
              disabled={!steps.length || activeStepIndex >= steps.length - 1}
            >
              {t.next as string}
            </button>
            <button className="btn primary" type="button" onClick={() => setIsPlaying((p) => !p)} disabled={!steps.length}>
              {isPlaying ? (t.stop as string) : (t.play as string)}
            </button>
          </div>

          {!activeStep ? (
            <div className="empty">{t.noStepsYet as string}</div>
          ) : (
            <>
              <div className="kv">
                <div>
                  <div className="k">{t.step as string}</div>
                  <div className="v">
                    {activeStep.stepNo} / {steps.length}
                  </div>
                </div>
                <div>
                  <div className="k">{t.column as string}</div>
                  <div className="v">b{displayBits - 1 - activeStep.checkedColumn}</div>
                </div>
                <div>
                  <div className="k">{t.n0 as string}</div>
                  <div className="v">{activeStep.zeroCount}</div>
                </div>
                <div>
                  <div className="k">{t.n1 as string}</div>
                  <div className="v">{activeStep.oneCount}</div>
                </div>
                <div>
                  <div className="k">{t.delta as string}</div>
                  <div className="v">{activeStep.delta}</div>
                </div>
                <div>
                  <div className="k">{t.foundBit as string}</div>
                  <div className="v">{activeStep.foundBit}</div>
                </div>
              </div>

              <div className="field">
                <label>{t.explanation as string}</label>
                <div className="codeBox">{activeStep.explanation}</div>
                <div className="hint" style={{ marginTop: 6 }}>
                  {algoForUI === 'bit-shrink-lsb' ? (
                    <>
                      <b>{t.lsbRuleTitle as string}:</b> {t.lsbRuleBody as string}
                    </>
                  ) : (
                    <>
                      <b>{t.msbRuleTitle as string}:</b> {t.msbRuleBody as string}
                    </>
                  )}
                </div>
              </div>

              <div className="field">
                <label>{t.foundBits as string}</label>
                <div className="bitsLine">
                  {resultBits.map((b, i) => (
                    <span key={i} className={`bitChip ${b === null ? 'unknown' : ''}`}>
                      {b === null ? '?' : b}
                    </span>
                  ))}
                </div>
                {validationBits ? (
                  <div className="hint" style={{ marginTop: 6 }}>
                    {lang === 'tr' ? 'Doğrulama (eksik sayının bitleri): ' : 'Validation (missing bits): '}
                    <span className="mono">{validationBits.join(' ')}</span>
                  </div>
                ) : null}
              </div>

              <div className="field">
                <label>{t.costTable as string}</label>
                <table className="costTable">
                  <thead>
                    <tr>
                      <th>{t.step as string}</th>
                      <th>{t.scanned as string}</th>
                      <th>{t.bitChecks as string}</th>
                      <th>{t.comparisons as string}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {steps.map((s, i) => (
                      <tr key={s.stepNo} className={i === activeStepIndex ? 'active' : ''}>
                        <td>{s.stepNo}</td>
                        <td>{s.cost.scannedElements}</td>
                        <td>{s.cost.bitChecks}</td>
                        <td>{s.cost.comparisons}</td>
                      </tr>
                    ))}
                    <tr className="total">
                      <td>{t.total as string}</td>
                      <td>{totalCost.scannedElements}</td>
                      <td>{totalCost.bitChecks}</td>
                      <td>{totalCost.comparisons}</td>
                    </tr>
                  </tbody>
                </table>
                <div className="hint">
                  {algoForUI === 'bit-shrink-lsb' ? (t.theoreticalLSB as string) : (t.theoreticalMSB as string)}
                </div>
              </div>
            </>
          )}
        </aside>
      </main>

      {showCode ? (
        <div className="codeOverlay" role="dialog" aria-modal="true">
          <div className="codeModal">
            <div className="codeModalTop">
              <div className="codeModalTitle">{t.codeAnalysis as string}</div>
              <div className="codeModalActions">
                <div className="execBar">
                  <button className="btn" type="button" onClick={codeStepBack} disabled={!steps.length}>
                    {exec.back}
                  </button>
                  <button className="btn" type="button" onClick={codeStepForward} disabled={!steps.length}>
                    {exec.step}
                  </button>
                  <button
                    className="btn primary"
                    type="button"
                    onClick={() => setCodeRunning((p) => !p)}
                    disabled={!steps.length}
                  >
                    {codeRunning ? exec.pause : exec.run}
                  </button>
                  <button className="btn" type="button" onClick={codeResetToMain} disabled={!steps.length}>
                    {exec.reset}
                  </button>
                </div>
                <div className="codeSelect">
                  <span className="codeSelectLabel">{t.codeLanguage as string}</span>
                  <select value={codeLang} onChange={(e) => setCodeLang(e.target.value as CodeLang)}>
                    <option value="py">Python</option>
                    <option value="java">Java</option>
                    <option value="cpp">C++</option>
                    <option value="c">C</option>
                    <option value="ts">TypeScript</option>
                  </select>
                </div>
                <button
                  className="btn"
                  type="button"
                  onClick={() => {
                    setCodeRunning(false)
                    setShowCode(false)
                  }}
                >
                  {t.close as string}
                </button>
              </div>
            </div>

            <div className="codeModalBody">
              <div className="codeBlock" ref={codeBlockRef}>
                {codeSteps.map((line, idx) => {
                  const lineNo = idx + 1
                  const isActive = currentTrace[Math.min(codeTraceIndex, currentTrace.length - 1)] === lineNo
                  return (
                    <div
                      key={lineNo}
                      className={`codeLine ${isActive ? 'active' : ''}`}
                      ref={(el) => {
                        if (isActive) activeCodeLineRef.current = el
                      }}
                    >
                      <div className="gutter">
                        <span className={`dot ${isActive ? 'on' : ''}`} />
                        <span className="lineNo">{lineNo}</span>
                      </div>
                      <pre className="codeText">{line || ' '}</pre>
                    </div>
                  )
                })}
              </div>

              <div className="codeSide">
                <div className="sideCard">
                  <div className="sideTitle">{t.costTable as string}</div>
                  <div className="sideRow">
                    <span>{lang === 'tr' ? 'Varyant' : 'Variant'}</span>
                    <span className="mono">{algorithm === 'bit-shrink-lsb' ? 'LSB→MSB (Δ)' : 'MSB→LSB (n0/n1)'}</span>
                  </div>
                  <div className="sideRow">
                    <span>{t.operations as string}</span>
                    <span className="mono">{estimated.ops}</span>
                  </div>
                  <div className="sideRow">
                    <span>{t.estimatedTime as string}</span>
                    <span className="mono">{estimated.ms.toFixed(4)} ms</span>
                  </div>
                  <div className="sideRow">
                    <span>
                      {algoForUI === 'bit-shrink-lsb' ? (t.theoreticalLSB as string) : (t.theoreticalMSB as string)}
                    </span>
                  </div>
                </div>

                <div className="sideCard">
                  <div className="sideTitle">{t.memory as string}</div>
                  <table className="memTable">
                    <thead>
                      <tr>
                        <th>{t.hexAddr as string}</th>
                        <th>{t.value as string}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {memoryRows.map((r) => (
                        <tr key={r.addr}>
                          <td className="mono">{r.addr}</td>
                          <td className="mono">{r.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="hint">
                    {lang === 'tr'
                      ? 'Not: Adresler görselleştirme amaçlı “sahte” fakat tutarlı hex değerlerdir.'
                      : 'Note: Addresses are “fake” but consistent hex values for visualization.'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {showIntro ? (
        <div className="codeOverlay" role="dialog" aria-modal="true">
          <div className="introModal">
            <div className="codeModalTop">
              <div className="codeModalTitle">{t.introTitle as string}</div>
              <div className="codeModalActions">
                <div className="codeSelect">
                  <span className="codeSelectLabel">{t.lang as string}</span>
                  <select value={lang} onChange={(e) => setLang(e.target.value as Language)}>
                    <option value="tr">TR</option>
                    <option value="en">EN</option>
                  </select>
                </div>
                <button
                  className="btn"
                  type="button"
                  onClick={() => {
                    setShowIntro(false)
                  }}
                >
                  {t.close as string}
                </button>
              </div>
            </div>

            <div className="introBody">
              <div className="introSection">
                <div className="introH">{t.introGoalTitle as string}</div>
                <div className="introP">{t.introGoalBody as string}</div>
              </div>
              <div className="introSection">
                <div className="introH">{t.introHowTitle as string}</div>
                <pre className="introPre">{t.introHowBody as string}</pre>
              </div>
              <div className="introSection">
                <div className="introH">{t.introTipTitle as string}</div>
                <div className="introP">{t.introTipBody as string}</div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default App
