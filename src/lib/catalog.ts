/**
 * CURATED 플랫폼용 카탈로그 데이터
 * - 합법적인 공개 소스 기반 시드 데이터
 * - 자동 수집 없음, 내부 시드 데이터만 사용
 * - 이미지 없음 (텍스트 중심)
 */

import type { CatalogItem, Provider } from '@/types'

// 각 플랫폼별 트렌딩 시드 데이터 (정기적으로 수동 업데이트)
const CATALOG: Record<Provider, CatalogItem[]> = {
  melon: [
    { id: 'm001', title: '아파트', artist: 'ROSÉ & Bruno Mars', genre: '팝', platform: 'melon', trending: true },
    { id: 'm002', title: 'Whiplash', artist: 'aespa', genre: 'K-Pop', platform: 'melon', trending: true },
    { id: 'm003', title: 'Magnetic', artist: 'ILLIT', genre: 'K-Pop', platform: 'melon', trending: true },
    { id: 'm004', title: 'Love wins all', artist: 'IU', genre: '발라드', platform: 'melon', trending: true },
    { id: 'm005', title: 'Who', artist: 'Jimin', genre: 'K-Pop', platform: 'melon', trending: true },
    { id: 'm006', title: 'Whatever', artist: 'Illenium', genre: '일렉트로닉', platform: 'melon' },
    { id: 'm007', title: 'Too Sweet', artist: 'Hozier', genre: '팝', platform: 'melon' },
    { id: 'm008', title: 'Supernova', artist: 'aespa', genre: 'K-Pop', platform: 'melon' },
    { id: 'm009', title: 'Sticky', artist: 'KISS OF LIFE', genre: 'R&B', platform: 'melon' },
    { id: 'm010', title: '그 밤', artist: '10cm', genre: '인디', platform: 'melon' },
    { id: 'm011', title: 'SPOT!', artist: 'ZICO ft. JENNIE', genre: 'K-Pop', platform: 'melon' },
    { id: 'm012', title: 'Heartsick', artist: 'LE SSERAFIM', genre: 'K-Pop', platform: 'melon' },
    { id: 'm013', title: '사랑은 늘 도망가', artist: '임영웅', genre: '발라드', platform: 'melon' },
    { id: 'm014', title: 'Armageddon', artist: 'aespa', genre: 'K-Pop', platform: 'melon' },
    { id: 'm015', title: 'God of Music', artist: 'SEVENTEEN', genre: 'K-Pop', platform: 'melon' },
    { id: 'm016', title: 'Sheesh', artist: 'BABYMONSTER', genre: 'K-Pop', platform: 'melon' },
    { id: 'm017', title: '봄날', artist: 'BTS', genre: 'K-Pop', platform: 'melon' },
    { id: 'm018', title: 'Celebrity', artist: 'IU', genre: '팝', platform: 'melon' },
    { id: 'm019', title: 'Dynamite', artist: 'BTS', genre: 'K-Pop', platform: 'melon' },
    { id: 'm020', title: 'Eleven', artist: 'IVE', genre: 'K-Pop', platform: 'melon' },
  ],
  genie: [
    { id: 'g001', title: '아파트', artist: 'ROSÉ & Bruno Mars', genre: '팝', platform: 'genie', trending: true },
    { id: 'g002', title: 'Love wins all', artist: 'IU', genre: '발라드', platform: 'genie', trending: true },
    { id: 'g003', title: 'Magnetic', artist: 'ILLIT', genre: 'K-Pop', platform: 'genie', trending: true },
    { id: 'g004', title: 'Whiplash', artist: 'aespa', genre: 'K-Pop', platform: 'genie', trending: true },
    { id: 'g005', title: '살아있다', artist: 'BIGBANG', genre: 'K-Pop', platform: 'genie' },
    { id: 'g006', title: 'SPOT!', artist: 'ZICO ft. JENNIE', genre: 'K-Pop', platform: 'genie' },
    { id: 'g007', title: 'Who', artist: 'Jimin', genre: 'K-Pop', platform: 'genie' },
    { id: 'g008', title: 'Supernova', artist: 'aespa', genre: 'K-Pop', platform: 'genie' },
    { id: 'g009', title: 'Sticky', artist: 'KISS OF LIFE', genre: 'R&B', platform: 'genie' },
    { id: 'g010', title: '그 밤', artist: '10cm', genre: '인디', platform: 'genie' },
    { id: 'g011', title: 'God of Music', artist: 'SEVENTEEN', genre: 'K-Pop', platform: 'genie' },
    { id: 'g012', title: 'Sheesh', artist: 'BABYMONSTER', genre: 'K-Pop', platform: 'genie' },
    { id: 'g013', title: '사랑은 늘 도망가', artist: '임영웅', genre: '발라드', platform: 'genie' },
    { id: 'g014', title: 'Celebrity', artist: 'IU', genre: '팝', platform: 'genie' },
    { id: 'g015', title: 'Dynamite', artist: 'BTS', genre: 'K-Pop', platform: 'genie' },
    { id: 'g016', title: 'Eleven', artist: 'IVE', genre: 'K-Pop', platform: 'genie' },
    { id: 'g017', title: 'After LIKE', artist: 'IVE', genre: 'K-Pop', platform: 'genie' },
    { id: 'g018', title: 'OMG', artist: 'NewJeans', genre: 'K-Pop', platform: 'genie' },
    { id: 'g019', title: 'Hype Boy', artist: 'NewJeans', genre: 'K-Pop', platform: 'genie' },
    { id: 'g020', title: '봄날', artist: 'BTS', genre: 'K-Pop', platform: 'genie' },
  ],
  netflix: [
    { id: 'n001', title: '오징어 게임 2', genre: '스릴러/드라마', platform: 'netflix', year: 2024, trending: true },
    { id: 'n002', title: '폭군', genre: '액션/드라마', platform: 'netflix', year: 2024, trending: true },
    { id: 'n003', title: '정년이', genre: '드라마', platform: 'netflix', year: 2024, trending: true },
    { id: 'n004', title: '흑백요리사', genre: '예능', platform: 'netflix', year: 2024, trending: true },
    { id: 'n005', title: '사랑의 이해', genre: '로맨스', platform: 'netflix', year: 2023 },
    { id: 'n006', title: '지금 거신 전화는', genre: '미스터리/스릴러', platform: 'netflix', year: 2024 },
    { id: 'n007', title: 'Stranger Things 4', genre: 'SF/호러', platform: 'netflix', year: 2022 },
    { id: 'n008', title: '더 글로리', genre: '복수극', platform: 'netflix', year: 2023 },
    { id: 'n009', title: 'Wednesday', genre: '판타지/코미디', platform: 'netflix', year: 2022 },
    { id: 'n010', title: '나는 솔로', genre: '리얼리티', platform: 'netflix', year: 2024 },
    { id: 'n011', title: '사이렌: 불의 섬', genre: '서바이벌', platform: 'netflix', year: 2024 },
    { id: 'n012', title: '지옥 2', genre: '호러/드라마', platform: 'netflix', year: 2024 },
    { id: 'n013', title: '기생수: 더 그레이', genre: 'SF/액션', platform: 'netflix', year: 2024 },
    { id: 'n014', title: 'Squid Game', genre: '스릴러', platform: 'netflix', year: 2021 },
    { id: 'n015', title: '돌풍', genre: '정치 드라마', platform: 'netflix', year: 2024 },
    { id: 'n016', title: 'Bridgerton S3', genre: '로맨스', platform: 'netflix', year: 2024 },
    { id: 'n017', title: '마스크걸', genre: '스릴러', platform: 'netflix', year: 2023 },
    { id: 'n018', title: '이상한 변호사 우영우', genre: '드라마', platform: 'netflix', year: 2022 },
    { id: 'n019', title: '종이의 집: 공동경제구역', genre: '범죄', platform: 'netflix', year: 2022 },
    { id: 'n020', title: '솔로지옥', genre: '리얼리티', platform: 'netflix', year: 2021 },
  ],
  tving: [
    { id: 't001', title: '환승연애3', genre: '리얼리티', platform: 'tving', year: 2024, trending: true },
    { id: 't002', title: '눈물의 여왕', genre: '로맨스/드라마', platform: 'tving', year: 2024, trending: true },
    { id: 't003', title: '선재 업고 튀어', genre: '타임슬립 로맨스', platform: 'tving', year: 2024, trending: true },
    { id: 't004', title: '가족X멜로', genre: '드라마', platform: 'tving', year: 2024, trending: true },
    { id: 't005', title: '세상에서 제일 예쁜 내 딸', genre: '드라마', platform: 'tving', year: 2024 },
    { id: 't006', title: '삼남매가 용감하게', genre: '드라마', platform: 'tving', year: 2024 },
    { id: 't007', title: '피라미드 게임', genre: '스릴러', platform: 'tving', year: 2024 },
    { id: 't008', title: '마이 데몬', genre: '판타지 로맨스', platform: 'tving', year: 2023 },
    { id: 't009', title: '아직 낫서른', genre: '드라마', platform: 'tving', year: 2024 },
    { id: 't010', title: '정신병동에도 아침이 와요', genre: '드라마', platform: 'tving', year: 2023 },
    { id: 't011', title: '무인도의 디바', genre: '드라마', platform: 'tving', year: 2023 },
    { id: 't012', title: '이재, 곧 죽습니다', genre: '판타지', platform: 'tving', year: 2023 },
    { id: 't013', title: '연인', genre: '사극 로맨스', platform: 'tving', year: 2023 },
    { id: 't014', title: '괴물 (MONSTER)', genre: '스릴러', platform: 'tving', year: 2024 },
    { id: 't015', title: '커넥션', genre: '미스터리/범죄', platform: 'tving', year: 2024 },
    { id: 't016', title: '사랑의 이해', genre: '로맨스', platform: 'tving', year: 2023 },
    { id: 't017', title: '내 남편과 결혼해줘', genre: '판타지 로맨스', platform: 'tving', year: 2024 },
    { id: 't018', title: '세작: 매혹된 자들', genre: '사극', platform: 'tving', year: 2024 },
    { id: 't019', title: '슈룹', genre: '사극', platform: 'tving', year: 2022 },
    { id: 't020', title: '갯마을 차차차', genre: '로맨스', platform: 'tving', year: 2021 },
  ],
  watcha: [
    { id: 'w001', title: '무빙', genre: '슈퍼히어로/드라마', platform: 'watcha', year: 2023, trending: true },
    { id: 'w002', title: '좋아하면 울리는', genre: '로맨스/SF', platform: 'watcha', year: 2019, trending: true },
    { id: 'w003', title: '체르노빌', genre: '다큐드라마', platform: 'watcha', year: 2019 },
    { id: 'w004', title: 'Succession', genre: '드라마', platform: 'watcha', year: 2023 },
    { id: 'w005', title: '체인소맨', genre: '애니메이션', platform: 'watcha', year: 2022, trending: true },
    { id: 'w006', title: '스파이 패밀리', genre: '애니메이션', platform: 'watcha', year: 2022 },
    { id: 'w007', title: '귀멸의 칼날 (오락편)', genre: '애니메이션', platform: 'watcha', year: 2023 },
    { id: 'w008', title: '나 혼자만 레벨업', genre: '애니메이션', platform: 'watcha', year: 2024 },
    { id: 'w009', title: 'THE BEAR S2', genre: '드라마', platform: 'watcha', year: 2023 },
    { id: 'w010', title: '더 라스트 오브 어스', genre: 'SF/드라마', platform: 'watcha', year: 2023 },
    { id: 'w011', title: '성재기', genre: '드라마', platform: 'watcha', year: 2024 },
    { id: 'w012', title: 'The White Lotus S2', genre: '코미디/드라마', platform: 'watcha', year: 2022 },
    { id: 'w013', title: 'White Collar', genre: '범죄/드라마', platform: 'watcha', year: 2014 },
    { id: 'w014', title: 'Fleabag', genre: '코미디/드라마', platform: 'watcha', year: 2019 },
    { id: 'w015', title: 'Normal People', genre: '로맨스', platform: 'watcha', year: 2020 },
    { id: 'w016', title: '카우보이 비밥', genre: '애니메이션', platform: 'watcha', year: 1998 },
    { id: 'w017', title: '진격의 거인 파이널', genre: '애니메이션', platform: 'watcha', year: 2023 },
    { id: 'w018', title: '원피스', genre: '애니메이션', platform: 'watcha', year: 2023 },
    { id: 'w019', title: 'Twin Peaks', genre: '미스터리', platform: 'watcha', year: 1990 },
    { id: 'w020', title: 'Mindhunter', genre: '범죄/스릴러', platform: 'watcha', year: 2019 },
  ],
  youtube: [], // YouTube는 CONNECTED 모드 (API 사용)
}

/**
 * 플랫폼 트렌딩 아이템 가져오기 (기본 TopN)
 */
export function getTrendingItems(provider: Provider, topN = 10): CatalogItem[] {
  const items = CATALOG[provider] ?? []
  const trending = items.filter((i) => i.trending)
  const rest = items.filter((i) => !i.trending)

  // 트렌딩 먼저, 나머지 랜덤 섞어서
  const shuffled = [...trending, ...shuffleArray(rest)]
  return shuffled.slice(0, topN)
}

/**
 * 검색
 */
export function searchCatalog(provider: Provider, query: string): CatalogItem[] {
  const items = CATALOG[provider] ?? []
  const q = query.toLowerCase()
  return items.filter(
    (i) =>
      i.title.toLowerCase().includes(q) ||
      (i.artist && i.artist.toLowerCase().includes(q)) ||
      (i.genre && i.genre.toLowerCase().includes(q))
  )
}

/**
 * ID로 조회
 */
export function getCatalogItem(provider: Provider, id: string): CatalogItem | undefined {
  return CATALOG[provider]?.find((i) => i.id === id)
}

/**
 * 플랫폼 전체 목록
 */
export function getAllItems(provider: Provider): CatalogItem[] {
  return CATALOG[provider] ?? []
}

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
