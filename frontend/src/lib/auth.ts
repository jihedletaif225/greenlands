import NextAuth, { type DefaultSession } from 'next-auth'
import authConfig from '@/config/auth.config'

declare module 'next-auth' {
  interface Session {
    user: {
      role: string
    } & DefaultSession['user']
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  pages: {
    signIn: '/sign-in',
    error: '/sign-in',
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    ...authConfig.callbacks,
    jwt: async ({ token, user }) => {
      if (user) {
        token.role = (user as { role: string }).role || 'customer'
        token.name = user.name || user.email?.split('@')[0] || 'User'
      }
      return token
    },
    session: async ({ session, token }) => {
      if (session.user) {
        session.user.id = token.sub as string
        session.user.role = (token.role as string) || 'customer'
        session.user.name = token.name
      }
      return session
    },
  },
})

