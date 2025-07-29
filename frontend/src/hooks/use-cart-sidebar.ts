import { usePathname } from 'next/navigation'
import useDeviceType from './use-device-type'
import useCartStore from '@/hooks/use-cart-store'

// Define supported locales manually since i18n-config is not available
const locales = ['en', 'fr', 'es'] // Add your supported locales here

const isNotInPaths = (s: string) => {
  const localePattern = `/(?:${locales.join('|')})` // Match locales
  const pathsPattern = `^(?:${localePattern})?(?:/$|/cart$|/checkout$|/login$|/register$|/order(?:/.*)?$|/account(?:/.*)?$|/admin(?:/.*)?$)?$`
  return !new RegExp(pathsPattern).test(s)
}

function useCartSidebar() {
  const { items } = useCartStore()
  const deviceType = useDeviceType()
  const currentPath = usePathname()

  return (
    items.length > 0 && deviceType === 'desktop' && isNotInPaths(currentPath ?? '')
  )
}

export default useCartSidebar
