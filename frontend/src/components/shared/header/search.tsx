import { SearchIcon } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { getAllCategories } from '@/lib/actions/product.actions'
import { BRAND_CONFIG } from '@/lib/constants'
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
        <SelectTrigger className='w-auto min-w-[100px] h-10 bg-[#e6e6e6] hover:bg-[#d4d4d4] border-[#e6e6e6] hover:border-[#d4d4d4] text-[#0f1111] rounded-l-md rounded-r-none border-r-0 focus:ring-2 focus:ring-[#22c55e] focus:border-[#f3f3f3] rtl:rounded-r-md rtl:rounded-l-none rtl:border-l-0 rtl:border-r'>
          <SelectValue placeholder={t('Header.All')} />
        </SelectTrigger>
        <SelectContent position='popper'>
          <SelectItem value='all'>{t('Header.All')}</SelectItem>
          {categories.map((category) => (
            <SelectItem key={category} value={category}>
              {category}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Search Input */}
      <Input
        className='flex-1 h-10 bg-white border-[#e6e6e6] text-[#0f1111] rounded-none border-l-0 border-r-0 focus:ring-2 focus:ring-[#22c55e] focus:border-[#f3f3f3] focus:z-10'
        placeholder={BRAND_CONFIG.SEARCH_PLACEHOLDER}
        name='q'
        type='search'
        dir='ltr'
      />

      {/* Search Button */}
      <button
        type='submit'
        className='h-10 px-4 bg-[#f3f3f3] hover:bg-[#e3e6e6] text-[#0f1111] rounded-r-md border border-[#f3f3f3] focus:ring-2 focus:ring-[#22c55e] focus:outline-none transition-colors rtl:rounded-l-md rtl:rounded-r-none'
      >
        <SearchIcon className='w-5 h-5' />
      </button>
    </form>
  )
}