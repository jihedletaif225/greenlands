'use client'

import * as React from 'react'
import { useMantineColorScheme } from '@mantine/core'
import useColorStore from '@/hooks/use-color-store'

export function ColorProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const { colorScheme } = useMantineColorScheme()
  const { color, updateCssVariables } = useColorStore(colorScheme)
  
  React.useEffect(() => {
    // Add a small delay to ensure the DOM is ready
    const timer = setTimeout(() => {
    updateCssVariables()
    }, 100)

    return () => clearTimeout(timer)
  }, [colorScheme, color, updateCssVariables])

  return <>{children}</>
}
