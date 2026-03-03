'use client'
import { zodResolver } from '@hookform/resolvers/zod'
import { Calendar, Check, StarIcon, User } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { SubmitHandler, useForm } from 'react-hook-form'
import { useInView } from 'react-intersection-observer'
import { z } from 'zod'

import Rating from '@/components/shared/product/rating'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import {
  createUpdateReview,
  getReviewById,
  getReviews,
} from '@/lib/actions/review.actions'
import { ReviewInputSchema } from '@/lib/validator'
import { Review } from '@/types'
import { useUser } from '@/components/providers/client-user-provider'
import { Separator } from '@/components/ui/separator'

const reviewFormDefaultValues = {
  title: '',
  comment: '',
  rating: 0,
}

export default function ReviewList({ product }: { product: { id: number; slug: string; title?: string; name?: string } }) {
  const { user, isLoading: isAuthLoading } = useUser()
  const userId = user?.id
  const [page, setPage] = useState(2)
  const [totalPages, setTotalPages] = useState(0)
  const [reviews, setReviews] = useState<Review[]>([])
  const { ref, inView } = useInView({ triggerOnce: true })
  const [loadingReviews, setLoadingReviews] = useState(false)
  const [open, setOpen] = useState(false)
  const { toast } = useToast()

  const reload = async () => {
    try {
      const res = await getReviews({ productId: product.id, page: 1 })
      // Handle different possible response structures
      let reviewsData: Review[] = []
      if (res && res.results) {
        if (Array.isArray(res.results)) {
          reviewsData = res.results
        } else {
          console.warn('Unexpected response structure:', res.results)
          reviewsData = []
        }
      }
      setReviews([...reviewsData])
      // Calculate total pages from total count
      const total = res.count || 0
      setTotalPages(Math.ceil(total / 10)) // Assuming 10 items per page
    } catch {
      toast({
        variant: 'destructive',
        description: 'Error in fetching reviews',
      })
      setReviews([])
      setTotalPages(0)
    }
  }

  const loadMoreReviews = async () => {
    if (totalPages !== 0 && page > totalPages) return
    setLoadingReviews(true)
    try {
      const res = await getReviews({ productId: product.id, page })
      // Handle different possible response structures
      let reviewsData: Review[] = []
      if (res && res.results) {
        if (Array.isArray(res.results)) {
          reviewsData = res.results
        } else {
          console.warn('Unexpected response structure:', res.results)
          reviewsData = []
        }
      }
      setReviews([...reviews, ...reviewsData])
      // Calculate total pages from total count
      const total = res.count || 0
      setTotalPages(Math.ceil(total / 10)) // Assuming 10 items per page
      setPage(page + 1)
    } catch (error) {
      console.error('Error loading more reviews:', error)
      toast({
        variant: 'destructive',
        description: 'Error loading more reviews',
      })
    } finally {
      setLoadingReviews(false)
    }
  }

  useEffect(() => {
    const loadReviews = async () => {
      setLoadingReviews(true)
      try {
        const res = await getReviews({ productId: product.id, page: 1 })
        console.log('API Response:', res)
        console.log('res.results type:', typeof res.results)
        console.log('res.results:', res.results)

        // Handle different possible response structures
        let reviewsData: Review[] = []
        if (res && res.results) {
          if (Array.isArray(res.results)) {
            reviewsData = res.results
          } else {
            console.warn('Unexpected response structure:', res.results)
            reviewsData = []
          }
        }

        console.log('reviewsData:', reviewsData)
        setReviews([...reviewsData])

        // Calculate total pages from total count
        const total = res.count || 0
        setTotalPages(Math.ceil(total / 10)) // Assuming 10 items per page
      } catch (error: unknown) {
        console.error('Error loading reviews:', error)
        setReviews([])
        setTotalPages(0)
        // Don't show error toast for 404s (endpoint might not exist yet)
        if (error && typeof error === 'object' && 'status' in error && (error as { status: number }).status !== 404) {
          toast({
            variant: 'destructive',
            description: 'Error loading reviews',
          })
        }
      } finally {
        setLoadingReviews(false)
      }
    }

    if (inView) {
      loadReviews()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView])

  type CustomerReview = z.infer<typeof ReviewInputSchema>
  const form = useForm<CustomerReview>({
    resolver: zodResolver(ReviewInputSchema),
    defaultValues: reviewFormDefaultValues,
  })

  const onSubmit: SubmitHandler<CustomerReview> = async (values) => {
    try {
      await createUpdateReview({
        productId: product.id,
        data: { ...values, is_verified_purchase: true, product: product.id },
      })
      setOpen(false)
      reload()
      toast({
        description: 'Review submitted successfully',
      })
    } catch {
      toast({
        variant: 'destructive',
        description: 'Error submitting review',
      })
    }
  }

  const handleOpenForm = async () => {
    try {
      const review = await getReviewById({ productId: product.id, reviewId: userId! })
      if (review) {
        form.setValue('title', review.title)
        form.setValue('comment', review.comment)
        form.setValue('rating', review.rating)
      }
    } catch {
      // No review found, use defaults
      form.reset(reviewFormDefaultValues)
    }
    setOpen(true)
  }

  if (isAuthLoading) return <div>Loading...</div>

  if (!product || !product.id) {
    return (
      <div className='text-center py-8 text-gray-500'>
        Product not available for reviews
      </div>
    )
  }

  return (
    <div className='space-y-2'>
      {reviews.length === 0 && <div>No reviews yet</div>}

      <div className='grid grid-cols-1 md:grid-cols-4 gap-8'>
        <div className='flex flex-col gap-2'>
          <Separator className='my-3 bg-gray-300 h-px' />
          <div className='space-y-3'>
            <h3 className='font-bold text-lg lg:text-xl'>
              Review this product
            </h3>
            <p className='text-sm'>
              Share your thoughts with other customers
            </p>
            {userId ? (
              <Dialog open={open} onOpenChange={setOpen}>
                <Button
                  onClick={handleOpenForm}
                  variant='outline'
                  className=' rounded-full w-full'
                >
                  Write a customer review
                </Button>

                <DialogContent className='sm:max-w-[425px]'>
                  <Form {...form}>
                    <form method='post' onSubmit={form.handleSubmit(onSubmit)}>
                      <DialogHeader>
                        <DialogTitle>
                          Write a customer review
                        </DialogTitle>
                        <DialogDescription>
                          Share your thoughts with other customers
                        </DialogDescription>
                      </DialogHeader>
                      <div className='grid gap-4 py-4'>
                        <div className='flex flex-col gap-5'>
                          <FormField
                            control={form.control}
                            name='title'
                            render={({ field }) => (
                              <FormItem className='w-full'>
                                <FormLabel>Title</FormLabel>
                                <FormControl>
                                  <Input
                                    placeholder='Enter title'
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <FormField
                            control={form.control}
                            name='comment'
                            render={({ field }) => (
                              <FormItem className='w-full'>
                                <FormLabel>Comment</FormLabel>
                                <FormControl>
                                  <Textarea
                                    placeholder='Enter comment'
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <div>
                          <FormField
                            control={form.control}
                            name='rating'
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Rating</FormLabel>
                                <Select
                                  onValueChange={field.onChange}
                                  value={field.value.toString()}
                                >
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue
                                        placeholder='Select a rating'
                                      />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {Array.from({ length: 5 }).map(
                                      (_, index) => (
                                        <SelectItem
                                          key={index}
                                          value={(index + 1).toString()}
                                        >
                                          <div className='flex items-center gap-1'>
                                            {index + 1}{' '}
                                            <StarIcon className='h-4 w-4' />
                                          </div>
                                        </SelectItem>
                                      )
                                    )}
                                  </SelectContent>
                                </Select>

                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>

                      <DialogFooter>
                        <Button
                          type='submit'
                          size='lg'
                          disabled={form.formState.isSubmitting}
                        >
                          {form.formState.isSubmitting
                            ? 'Submitting...'
                            : 'Submit'}
                        </Button>
                      </DialogFooter>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            ) : (
              <div>
                Please{' '}
                <Link
                  href={`/sign-in?callbackUrl=/product/${product.slug}`}
                  className='highlight-link'
                >
                  sign in
                </Link>{' '}
                to write a review
              </div>
            )}
          </div>
        </div>
        <div className='md:col-span-3 flex flex-col gap-3'>
          {reviews.map((review: Review) => (
            <Card key={review.id}>
              <CardHeader>
                <div className='flex-between'>
                  <CardTitle>{review.title}</CardTitle>
                  <div className='italic text-sm flex'>
                    <Check className='h-4 w-4' /> Verified Purchase
                  </div>
                </div>
                <CardDescription>{review.comment}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className='flex space-x-4 text-sm text-muted-foreground'>
                  <Rating rating={review.rating} />
                  <div className='flex items-center'>
                    <User className='mr-1 h-3 w-3' />
                    {typeof review.user === 'object' && review.user.name
                      ? review.user.name
                      : 'Deleted User'}
                  </div>
                  <div className='flex items-center'>
                    <Calendar className='mr-1 h-3 w-3' />
                    {review.createdAt ? review.createdAt.toString().substring(0, 10) : ''}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          <div ref={ref}>
            {page <= totalPages && (
              <Button variant={'link'} onClick={loadMoreReviews}>
                See more reviews
              </Button>
            )}

            {page < totalPages && loadingReviews && 'Loading'}
          </div>
        </div>
      </div>
    </div>
  )
}