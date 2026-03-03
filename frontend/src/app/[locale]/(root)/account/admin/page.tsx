import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/actions/auth.actions'
import { getAdminDashboardStats } from '@/lib/actions/admin.actions'
import { Card, CardContent } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  FiAlertCircle,
  FiUsers,
  FiShoppingCart,
  FiFileText,
  FiTag,
  FiUserCheck,
  FiSettings,
} from 'react-icons/fi'

export default async function AdminDashboardPage() {
  const user = await getSession()

  if (!user) {
    redirect('/sign-in?callbackUrl=/account/admin')
  }

  if ((user.role || '').toUpperCase() !== 'ADMIN') {
    redirect('/unauthorized')
  }

  const { stats, error } = await getAdminDashboardStats()

  const statItems = [
    { title: 'Total Users', value: stats?.totalUsers, icon: FiUsers },
    { title: 'Total Products', value: stats?.totalProducts, icon: FiShoppingCart },
    { title: 'Total Orders', value: stats?.totalOrders, icon: FiFileText },
    { title: 'Pending Orders', value: stats?.pendingOrders, icon: FiAlertCircle },
  ].filter((item) => item.value !== undefined && item.value !== null)

  const links = [
    { href: '/account/admin/users', label: 'Manage Users', icon: FiUsers },
    { href: '/account/admin/products', label: 'Manage Products', icon: FiShoppingCart },
    { href: '/account/admin/orders', label: 'Manage Orders', icon: FiFileText },
    { href: '/account/admin/categories', label: 'Manage Categories', icon: FiTag },
    { href: '/account/admin/affiliates/referrals', label: 'Manage Affiliate Referrals', icon: FiUserCheck },
    { href: '/account/admin/settings', label: 'Site Settings', icon: FiSettings },
  ]

  return (
    <div className='max-w-6xl mx-auto px-4 py-8 bg-background'>
      <h1 className='text-3xl font-bold text-foreground mb-2'>Admin Dashboard</h1>
      <p className='text-muted-foreground mb-8'>Welcome, {user.username} (Admin)!</p>

      {error && (
        <Alert variant='destructive' className='mb-6'>
          <FiAlertCircle className='h-4 w-4' />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!error && statItems.length > 0 && (
        <>
          <h2 className='text-xl font-semibold text-foreground mb-4'>Site Statistics</h2>
          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8'>
            {statItems.map((item) => (
              <Card key={item.title} className='border-border'>
                <CardContent className='p-4'>
                  <div className='flex justify-between items-start'>
                    <div>
                      <p className='text-xs font-bold text-muted-foreground uppercase'>{item.title}</p>
                      <p className='text-2xl font-bold text-foreground mt-2'>
                        {typeof item.value === 'number' ? item.value.toLocaleString() : item.value}
                      </p>
                    </div>
                    <item.icon className='h-6 w-6 text-muted-foreground' />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      <h2 className='text-xl font-semibold text-foreground mb-4'>Management</h2>
      <div className='grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8'>
        {links.map((link) => (
          <Card key={link.label} className='border-border hover:shadow-md transition-shadow'>
            <CardContent className='p-4'>
              <Link href={link.href} className='flex items-center gap-3 text-foreground hover:text-primary transition-colors'>
                <link.icon className='h-6 w-6' />
                <span className='font-medium'>{link.label}</span>
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
