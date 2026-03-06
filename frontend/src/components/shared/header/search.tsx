import { SearchIcon } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { getAllCategories } from '@/lib/actions/product.actions'
import { BRAND } from '@/lib/constants'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../ui/select'
import { getTranslations } from 'next-intl/server'

export default async function Search() {
  const categories = await getAllCategories()
  const t = await getTranslations()

  return (
    <form action='/search' method='GET' className='flex items-center w-full max-w-3xl'>
      {/* Category Selector */}
      <Select name='category'>
        <SelectTrigger className='w-auto min-w-[100px] h-10 bg-greenland-background hover:bg-greenland-bg-light border-greenland-border-light hover:border-greenland-border-hover text-greenland-text-primary rounded-l-md rounded-r-none border-r-0 focus:ring-2 focus:ring-brand-primary focus:border-brand-primary rtl:rounded-r-md rtl:rounded-l-none rtl:border-l-0 rtl:border-r'>
          <SelectValue placeholder={t('Header.All')} />
        </SelectTrigger>
        <SelectContent position='popper'>
          <SelectItem value='all'>{t('Header.All')}</SelectItem>
          {categories.map((category) => (
            <SelectItem key={category.slug} value={category.slug}>
              {category.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Search Input */}
      <Input
        className='flex-1 h-10 bg-greenland-background border-greenland-border-light text-greenland-text-primary rounded-none border-l-0 border-r-0 focus:ring-2 focus:ring-brand-primary focus:border-brand-primary focus:z-10'
        placeholder={BRAND.SEARCH_PLACEHOLDER}
        name='q'
        type='search'
        dir='ltr'
      />

      {/* Search Button */}
      <button
        type='submit'
        className='h-10 px-4 bg-brand-primary hover:bg-brand-secondary text-brand-primary-foreground rounded-r-md border border-brand-primary focus:ring-2 focus:ring-brand-primary focus:outline-none transition-colors rtl:rounded-l-md rtl:rounded-r-none'
      >
        <SearchIcon className='w-5 h-5 text-brand-primary-foreground' />
      </button>
    </form>
  )
}