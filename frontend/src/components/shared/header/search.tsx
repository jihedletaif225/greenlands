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
    <form
      action='/search'
      method='GET'
      className='flex h-10 w-full items-stretch rounded-md border border-transparent shadow-sm focus-within:border-brand-primary/70 focus-within:ring-2 focus-within:ring-brand-primary/30'
    >
      {/* Category Selector */}
      <Select name='category'>
        <SelectTrigger className='h-full w-auto min-w-[100px] rounded-l-md rounded-r-none border-r-0 border-greenland-border-light bg-greenland-background text-greenland-text-primary hover:bg-greenland-bg-light hover:border-greenland-border-hover focus:ring-0 focus:border-greenland-border-light rtl:rounded-r-md rtl:rounded-l-none rtl:border-l-0 rtl:border-r'>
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
        className='h-full flex-1 rounded-none border-x-0 border-greenland-border-light bg-greenland-background text-greenland-text-primary focus-visible:ring-0'
        placeholder={BRAND.SEARCH_PLACEHOLDER}
        name='q'
        type='search'
        dir='ltr'
      />

      {/* Search Button */}
      <button
        type='submit'
        className='h-full rounded-r-md border border-brand-primary bg-brand-primary px-4 text-brand-primary-foreground transition-colors hover:bg-brand-secondary focus:outline-none focus-visible:ring-0 rtl:rounded-l-md rtl:rounded-r-none'
      >
        <SearchIcon className='h-5 w-5 text-brand-primary-foreground' />
      </button>
    </form>
  )
}
