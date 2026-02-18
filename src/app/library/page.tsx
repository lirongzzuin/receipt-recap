import { auth } from '@/lib/auth'
import LibraryPage from '@/components/receipt/LibraryPage'

export const metadata = { title: '내 영수증 보관함 | 취향영수증' }

export default async function Library() {
  const session = await auth()
  return <LibraryPage session={session} />
}
