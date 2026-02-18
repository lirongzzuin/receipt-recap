/**
 * 플랫폼 설정 정의
 */

import type { ProviderConfig } from '@/types'

export const PROVIDER_CONFIGS: Record<string, ProviderConfig> = {
  youtube: {
    id: 'youtube',
    nameKo: '유튜브',
    nameEn: 'YouTube',
    mode: 'connected',
    color: '#FF0000',
    bgColor: '#FFF0F0',
    emoji: '▶️',
    description: 'Google 로그인으로 자동 연동',
    defaultTheme: 'cinema',
  },
  melon: {
    id: 'melon',
    nameKo: '멜론',
    nameEn: 'Melon',
    mode: 'curated',
    color: '#00CD3C',
    bgColor: '#F0FFF4',
    emoji: '🍈',
    description: '추천 트렌딩 기반 즉시 생성',
    defaultTheme: 'cafe',
  },
  genie: {
    id: 'genie',
    nameKo: '지니뮤직',
    nameEn: 'Genie',
    mode: 'curated',
    color: '#00AEEF',
    bgColor: '#F0F8FF',
    emoji: '🧞',
    description: '추천 트렌딩 기반 즉시 생성',
    defaultTheme: 'convenience',
  },
  netflix: {
    id: 'netflix',
    nameKo: '넷플릭스',
    nameEn: 'Netflix',
    mode: 'curated',
    color: '#E50914',
    bgColor: '#FFF0F0',
    emoji: '🎬',
    description: '트렌딩 콘텐츠 기반 즉시 생성',
    defaultTheme: 'cinema',
  },
  tving: {
    id: 'tving',
    nameKo: '티빙',
    nameEn: 'Tving',
    mode: 'curated',
    color: '#E50914',
    bgColor: '#FFF5F5',
    emoji: '📺',
    description: '인기 콘텐츠 기반 즉시 생성',
    defaultTheme: 'delivery',
  },
  watcha: {
    id: 'watcha',
    nameKo: '왓챠',
    nameEn: 'Watcha',
    mode: 'curated',
    color: '#FF0558',
    bgColor: '#FFF0F5',
    emoji: '🎭',
    description: '취향 큐레이션 기반 즉시 생성',
    defaultTheme: 'mart',
  },
}

export const ALL_PROVIDERS = Object.values(PROVIDER_CONFIGS)
export const CURATED_PROVIDERS = ALL_PROVIDERS.filter((p) => p.mode === 'curated')
export const CONNECTED_PROVIDERS = ALL_PROVIDERS.filter((p) => p.mode === 'connected')

export function getProviderConfig(id: string): ProviderConfig | undefined {
  return PROVIDER_CONFIGS[id]
}
