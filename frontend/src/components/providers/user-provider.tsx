import { getSession } from '@/lib/actions/auth.actions'
import { ClientUserProvider } from './client-user-provider'

export async function UserProvider({ children }: { children: React.ReactNode }) {
    const user = await getSession()

    return (
        <ClientUserProvider initialUser={user}>
            {children}
        </ClientUserProvider>
    )
}
