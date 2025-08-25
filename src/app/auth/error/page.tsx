'use client'

import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { AlertCircle, ArrowLeft, RefreshCw } from 'lucide-react'

export default function AuthError() {
  const searchParams = useSearchParams()
  const error = searchParams.get('error')

  const getErrorMessage = (error: string | null) => {
    switch (error) {
      case 'CredentialsSignin':
        return 'Invalid email or password. Please check your credentials and try again.'
      case 'EmailCreateAccount':
        return 'Could not create account with this email. Please try a different email.'
      case 'AccountNotLinked':
        return 'This email is already associated with another account.'
      case 'OAuthCreateAccount':
        return 'Could not create account. Please try again.'
      case 'EmailSignin':
        return 'Could not send verification email. Please try again.'
      case 'OAuthSignin':
        return 'Error occurred during sign in. Please try again.'
      case 'OAuthCallback':
        return 'Error occurred during authentication callback.'
      case 'OAuthAccountNotLinked':
        return 'This account is not linked. Please use the original sign in method.'
      case 'SessionRequired':
        return 'You need to be signed in to access this page.'
      case 'Callback':
        return 'Authentication callback error occurred.'
      default:
        return 'An unexpected error occurred. Please try again.'
    }
  }

  const getErrorTitle = (error: string | null) => {
    switch (error) {
      case 'CredentialsSignin':
        return 'Sign In Failed'
      case 'EmailCreateAccount':
        return 'Account Creation Failed'
      case 'SessionRequired':
        return 'Authentication Required'
      default:
        return 'Authentication Error'
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-medical-blue to-blue-600 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl p-8 w-full max-w-md text-center">
        <div className="mx-auto w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-6">
          <AlertCircle className="w-8 h-8 text-red-600" />
        </div>
        
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          {getErrorTitle(error)}
        </h1>
        
        <p className="text-gray-600 mb-8">
          {getErrorMessage(error)}
        </p>

        <div className="space-y-3">
          <Link
            href="/auth/signin"
            className="btn-primary w-full flex items-center justify-center"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Sign In
          </Link>
          
          <button
            onClick={() => window.location.reload()}
            className="btn-secondary w-full flex items-center justify-center"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </button>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-200">
          <p className="text-sm text-gray-500">
            If you continue to experience issues, please contact support or try again later.
          </p>
        </div>
      </div>
    </div>
  )
}