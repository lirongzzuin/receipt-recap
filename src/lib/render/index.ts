/**
 * 영수증 PNG 렌더링 파이프라인
 * Satori(SVG 생성) → @resvg/resvg-wasm(SVG→PNG) 방식
 * Cloudflare Workers 호환: WASM 기반, fs 미사용
 */

import satori from 'satori'
import type { ReceiptSpec, Theme, Tone, Font, Ratio } from '@/types'
import { buildReceiptElement } from './builder'

// 비율별 크기 (기본 1x)
const RATIO_SIZES: Record<Ratio, { width: number; height: number }> = {
  '1:1': { width: 1080, height: 1080 },
  '4:5': { width: 1080, height: 1350 },
  '9:16': { width: 1080, height: 1920 },
}

const RESOLUTION_SCALE: Record<string, number> = {
  '1x': 1,
  '2x': 2,
  '4x': 4,
}

// 폰트 캐시
let fontCache: Uint8Array | null = null

async function loadFont(): Promise<Uint8Array> {
  if (fontCache) return fontCache

  // 1순위: 로컬 파일 (Node.js 환경에서만 시도, Edge/Workers에서는 스킵)
  const isNodeJs =
    typeof process !== 'undefined' &&
    typeof process.versions?.node === 'string' &&
    typeof (globalThis as Record<string, unknown>).Deno === 'undefined'

  if (isNodeJs) {
    for (const fileName of ['NotoSansKR-Regular.woff2', 'NotoSansKR-Regular.otf', 'NotoSansKR-Regular.ttf']) {
      try {
        const { readFileSync } = await import('fs')
        const { join } = await import('path')
        const fontPath = join(process.cwd(), 'public', 'fonts', fileName)
        fontCache = readFileSync(fontPath)
        return fontCache
      } catch {
        // 해당 파일 없음 → 다음 시도
      }
    }
  }

  // 2순위: Google Fonts CDN (Edge/Workers 환경 또는 로컬 파일 없을 때)
  try {
    const res = await fetch(
      'https://fonts.gstatic.com/s/notosanskr/v36/PbykFmXiEBPT4ITbgNA5Cgm203Tq4JJWq209pU0DPdWuqxJFA4GNDCBYtw.0.woff2'
    )
    if (res.ok) {
      const buf = await res.arrayBuffer()
      fontCache = new Uint8Array(buf)
      return fontCache
    }
  } catch {
    // CDN 실패 → 폴백
  }

  // 3순위: 빈 폰트 (영문 렌더링은 가능, 한글은 □ 표시)
  fontCache = new Uint8Array(0)
  return fontCache
}

// resvg-wasm 초기화 (1회만 실행)
let resvgInitialized = false

async function initResvg() {
  if (resvgInitialized) return
  const { initWasm } = await import('@resvg/resvg-wasm')
  // WASM 바이너리를 CDN 또는 번들에서 로드
  const wasmUrl =
    process.env.RESVG_WASM_URL ??
    'https://cdn.jsdelivr.net/npm/@resvg/resvg-wasm@2.6.2/index_bg.wasm'
  const wasmRes = await fetch(wasmUrl)
  await initWasm(wasmRes)
  resvgInitialized = true
}

export interface RenderOptions {
  spec: ReceiptSpec
  theme: Theme
  tone: Tone
  font: Font
  texture: boolean
  ratio: Ratio
  resolution: '1x' | '2x' | '4x'
  watermark: boolean
}

export async function renderReceiptPNG(options: RenderOptions): Promise<Buffer> {
  const { ratio, resolution } = options
  const scale = RESOLUTION_SCALE[resolution] ?? 1
  const { width: baseWidth, height: baseHeight } = RATIO_SIZES[ratio]

  const width = baseWidth
  const height = baseHeight

  // React 요소 빌드 (JSX 없이 React.createElement 사용)
  const element = buildReceiptElement({
    ...options,
    width,
    height,
  })

  const fontData = await loadFont()

  // Satori로 SVG 생성
  const satoriOptions: Parameters<typeof satori>[1] = {
    width,
    height,
    fonts: fontData.length > 0
      ? [
          {
            name: 'NotoSansKR',
            data: Buffer.from(fontData),
            weight: 400,
            style: 'normal' as const,
          },
        ]
      : [
          {
            name: 'sans',
            data: Buffer.alloc(0),
            weight: 400,
            style: 'normal' as const,
          },
        ],
  }

  const svg = await satori(element, satoriOptions)

  // SVG → PNG (resvg-wasm)
  await initResvg()
  const { Resvg } = await import('@resvg/resvg-wasm')
  const resvg = new Resvg(svg, {
    fitTo: {
      mode: 'width',
      value: width * scale,
    },
  })
  const pngData = resvg.render()
  return Buffer.from(pngData.asPng())
}

export async function renderAllRatios(
  options: Omit<RenderOptions, 'ratio'>
): Promise<{ '1:1': Buffer; '4:5': Buffer; '9:16': Buffer }> {
  const [r11, r45, r916] = await Promise.all([
    renderReceiptPNG({ ...options, ratio: '1:1' }),
    renderReceiptPNG({ ...options, ratio: '4:5' }),
    renderReceiptPNG({ ...options, ratio: '9:16' }),
  ])

  return { '1:1': r11, '4:5': r45, '9:16': r916 }
}
