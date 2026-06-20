import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import IncomeIdeasPage from '@/components/IncomeIdeasPage'

export default async function Page() {
  const cookieStore = await cookies()
  if (cookieStore.get('admin_auth')?.value !== 'true') {
    redirect('/admin/login')
  }
  return <IncomeIdeasPage />
}
