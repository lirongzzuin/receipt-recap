import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import BillingHistoryPage from '@/components/payment/BillingHistoryPage'

export const metadata = { title: '결제 내역 | 취향영수증' }

export default async function BillingHistory() {
  const session = await auth()
  if (!session?.user) {
    redirect('/login')
  }
  return <BillingHistoryPage />
}
