import NextAuth from 'next-auth'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      email: string
      name: string
      hospital?: string
      specialty?: string
    }
  }

  interface User {
    id: string
    email: string
    name: string
    hospital?: string
    specialty?: string
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    hospital?: string
    specialty?: string
  }
}