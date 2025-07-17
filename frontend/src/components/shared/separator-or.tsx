import { ReactNode } from 'react'

const SeparatorWithOr = ({ children }: { children?: ReactNode }) => {
  return (
    <div className='relative h-5 border-b border-border my-5 text-center w-full'>
      <span className='bg-background absolute left-1/2 -translate-x-1/2 mt-2 px-2 text-muted-foreground text-sm'>
        {children ?? 'or'}
      </span>
    </div>
  )
}

export default SeparatorWithOr
