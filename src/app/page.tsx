'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { Stethoscope } from 'lucide-react'

export default function Home() {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === 'loading') return // Still loading

    if (session) {
      router.push('/dashboard')
    } else {
      router.push('/auth/signin')
    }
  }, [session, status, router])

  // Show loading spinner while determining auth status
  return (
    <div className="min-h-screen bg-gradient-to-br from-medical-blue to-blue-600 flex items-center justify-center">
      <div className="text-center">
        <div className="mx-auto w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4 animate-pulse">
          <Stethoscope className="w-8 h-8 text-medical-blue" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">MedCall Tracker</h1>
        <p className="text-blue-100">Loading...</p>
      </div>
    </div>
  )
}