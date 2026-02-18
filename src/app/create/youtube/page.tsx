import { auth } from '@/lib/auth'
import YoutubeCreatePage from '@/components/receipt/YoutubeCreatePage'

export default async function YouTube() {
  const session = await auth()
  return <YoutubeCreatePage session={session} />
}
