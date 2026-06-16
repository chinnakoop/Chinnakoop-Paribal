import BorrowPage from '@/components/BorrowPage'

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <BorrowPage paramsPromise={params} />
}
