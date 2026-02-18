'use client'

import { useRouter, usePathname } from 'next/navigation'

const NAV_ITEMS = [
  { label: '홈', icon: 'home', path: '/' },
  { label: '보관함', icon: 'receipt_long', path: '/library' },
  { label: '구독', icon: 'workspace_premium', path: '/pro' },
  { label: '마이', icon: 'person', path: '/account/billing' },
]

export default function BottomNav() {
  const router = useRouter()
  const pathname = usePathname()

  return (
    <nav className="safe-bottom fixed bottom-0 left-0 right-0 z-40">
      <div className="glass-card border-t border-white/5 rounded-t-3xl px-8 pt-4 pb-6 flex justify-between items-center max-w-md mx-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.path || (item.path !== '/' && pathname.startsWith(item.path))
          return (
            <button
              key={item.path}
              onClick={() => router.push(item.path)}
              className="flex flex-col items-center gap-1 transition-all active:scale-90"
            >
              <span
                className="material-symbols-outlined text-[26px]"
                style={{
                  color: isActive ? 'var(--primary)' : 'rgba(255,255,255,0.35)',
                  fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0",
                }}
              >
                {item.icon}
              </span>
              <span
                className="text-[10px] font-bold"
                style={{ color: isActive ? 'var(--primary)' : 'rgba(255,255,255,0.35)' }}
              >
                {item.label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
