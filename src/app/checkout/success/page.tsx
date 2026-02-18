import { Suspense } from 'react'
import CheckoutSuccessPage from '@/components/payment/CheckoutSuccessPage'

export const metadata = { title: '결제 완료 | 취향영수증' }

export default function Success() {
  return (
    <Suspense fallback={<div className="aurora-bg min-h-dvh flex items-center justify-center"><div className="spinner" /></div>}>
      <CheckoutSuccessPage />
    </Suspense>
  )
}
