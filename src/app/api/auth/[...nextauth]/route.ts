import NextAuth, { AuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { createUser, getUserByEmail } from '@/lib/database'

export const authOptions: AuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        name: { label: 'Name', type: 'text' },
        hospital: { label: 'Hospital', type: 'text' },
        specialty: { label: 'Specialty', type: 'text' },
        isSignUp: { label: 'Is Sign Up', type: 'text' }
      },
      async authorize(credentials) {
        if (!credentials?.email) return null

        try {
          // Check if this is a sign-up request
          if (credentials.isSignUp === 'true') {
            // Create new user
            if (!credentials.name) {
              throw new Error('Name is required for sign up')
            }

            const existingUser = await getUserByEmail(credentials.email)
            if (existingUser) {
              throw new Error('User already exists')
            }

            const newUser = await createUser({
              email: credentials.email,
              name: credentials.name,
              hospital: credentials.hospital,
              specialty: credentials.specialty
            })

            return {
              id: newUser.id,
              email: newUser.email,
              name: newUser.name,
              hospital: newUser.hospital,
              specialty: newUser.specialty
            }
          } else {
            // Sign in existing user
            const user = await getUserByEmail(credentials.email)
            if (!user) {
              throw new Error('No user found with this email')
            }

            // In a real app, you'd verify the password here
            // For this demo, we'll just check if the user exists
            return {
              id: user.id,
              email: user.email,
              name: user.name,
              hospital: user.hospital,
              specialty: user.specialty
            }
          }
        } catch (error) {
          console.error('Auth error:', error)
          return null
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.hospital = user.hospital
        token.specialty = user.specialty
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub!
        session.user.hospital = token.hospital as string
        session.user.specialty = token.specialty as string
      }
      return session
    }
  },
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error'
  },
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60 // 24 hours
  }
}

const handler = NextAuth(authOptions)
export { handler as GET, handler as POST }