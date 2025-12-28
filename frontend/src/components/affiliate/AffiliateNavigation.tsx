'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { 
  BarChart3, 
  Package, 
  DollarSign, 
  Settings, 
  FileText,
  TrendingUp,
  Users
} from 'lucide-react'

const navigationItems = [
  {
    name: 'Dashboard',
    href: '/account/affiliate/dashboard',
    icon: BarChart3,
    description: 'Overview & Stats'
  },
  {
    name: 'Products',
    href: '/account/affiliate/products',
    icon: Package,
    description: 'Generate Links'
  },
  // {
  //   name: 'Earnings',
  //   href: '/account/affiliate/earnings',
  //   icon: DollarSign,
  //   description: 'Commission History'
  // },
  // {
  //   name: 'Analytics',
  //   href: '/account/affiliate/analytics',
  //   icon: TrendingUp,
  //   description: 'Performance Metrics'
  // },
  // {
  //   name: 'Referrals',
  //   href: '/account/affiliate/referrals',
  //   icon: Users,
  //   description: 'Track Referrals'
  // },
  // {
  //   name: 'Reports',
  //   href: '/account/affiliate/reports',
  //   icon: FileText,
  //   description: 'Download Reports'
  // },
  // {
  //   name: 'Settings',
  //   // href: '/account/affiliate/settings',
  //   icon: Settings,
  //   description: 'Account Settings'
  // }
]

export default function AffiliateNavigation() {
  const pathname = usePathname()

  return (
    <Card className="sticky top-8">
      <CardContent className="p-0">
        <div className="p-6 border-b">
          <h2 className="text-lg font-semibold text-gray-900">Affiliate Center</h2>
          <p className="text-sm text-gray-600">Manage your affiliate business</p>
        </div>
        
        <nav className="p-2">
          {navigationItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href
            
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`
                  flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors
                  ${isActive 
                    ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-700' 
                    : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                  }
                `}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-blue-700' : 'text-gray-400'}`} />
                <div className="flex-1">
                  <div className="font-medium">{item.name}</div>
                  <div className={`text-xs ${isActive ? 'text-blue-600' : 'text-gray-500'}`}>
                    {item.description}
                  </div>
                </div>
              </Link>
            )
          })}
        </nav>
      </CardContent>
    </Card>
  )
}