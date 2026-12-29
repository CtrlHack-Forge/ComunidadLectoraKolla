import React from 'react'
import Footer from '@/components/footer/footer'
import Biblioteca from '../../modules/biblioteca/biblioteca'

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) || null

  return (
    <div className="flex flex-col min-h-[calc(100dvh-var(--header-height))]">
      <main className="flex-1">
        <Biblioteca genre={first(params.genre)} search={first(params.q)} />
      </main>
      <Footer />
    </div>
  )
}
