
'use client'

import { useEffect, useState, useCallback } from 'react'
import axios, { AxiosError } from 'axios'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useUser } from '@/components/providers/client-user-provider'
import { useToast } from '@/hooks/use-toast'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertCircle,
  CheckCircle,
  Edit,
  Home,
  Loader2,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react'
import { clientApi as api } from '@/lib/api/client'
import { API_ENDPOINTS } from '@/lib/api/endpoints'
interface Address {
  id: number
  street_address: string
  city: string
  state: string
  postal_code: string
  country: string
  is_default_shipping: boolean
  is_default_billing: boolean
  created_at: string
  updated_at: string
}

interface AddressFormData {
  street_address: string
  city: string
  state: string
  postal_code: string
  country: string
  is_default_shipping: boolean
  is_default_billing: boolean
}

const PAGE_TITLE = 'Addresses'



export default function AddressesPage() {
  const { user, isLoading } = useUser()
  const { toast } = useToast()
  const [addresses, setAddresses] = useState<Address[]>([])
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingAddress, setEditingAddress] = useState<Address | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [formData, setFormData] = useState<AddressFormData>({
    street_address: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'Tunisie',
    is_default_shipping: false,
    is_default_billing: false
  })

  // Fetch addresses
  const fetchAddresses = useCallback(async () => {
    if (!user) return

    try {
      setIsLoadingAddresses(true)
      const response = await api.get(API_ENDPOINTS.USERS.ADDRESSES(user.id))
      setAddresses(response.data)
      setError(null)
    } catch (error) {
      console.error('Failed to fetch addresses:', error)
      setError('Failed to load addresses. Please try again.')
    } finally {
      setIsLoadingAddresses(false)
    }
  }, [user])

  useEffect(() => {
    if (!isLoading && user) {
      fetchAddresses()
    }
  }, [user, isLoading, fetchAddresses])

  // Reset form
  const resetForm = () => {
    setFormData({
      street_address: '',
      city: '',
      state: '',
      postal_code: '',
      country: 'Tunisie',
      is_default_shipping: false,
      is_default_billing: false
    })
    setEditingAddress(null)
  }

  // Open dialog for new address
  const handleAddAddress = () => {
    resetForm()
    setIsDialogOpen(true)
  }

  // Open dialog for editing address
  const handleEditAddress = (address: Address) => {
    setFormData({
      street_address: address.street_address,
      city: address.city,
      state: address.state,
      postal_code: address.postal_code,
      country: address.country,
      is_default_shipping: address.is_default_shipping,
      is_default_billing: address.is_default_billing
    })
    setEditingAddress(address)
    setIsDialogOpen(true)
  }

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return

    try {
      setIsSubmitting(true)

      if (editingAddress) {
        // Update existing address
        await api.put(
          API_ENDPOINTS.USERS.ADDRESS_DETAIL(user.id, editingAddress.id),
          formData
        )
        toast({
          title: 'Address updated',
          description: 'Your address has been updated successfully.',
        })
      } else {
        // Create new address
        await api.post(API_ENDPOINTS.USERS.ADDRESSES(user.id), formData)
        toast({
          title: 'Address added',
          description: 'Your new address has been added successfully.',
        })
      }

      setIsDialogOpen(false)
      resetForm()
      fetchAddresses() // Refresh the list
    } catch (error) {
      console.error('Failed to save address:', error)
      let errorMessage = 'Failed to save address. Please try again.'

      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<{ detail?: string }>
        errorMessage = axiosError.response?.data?.detail || errorMessage
      }
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle address deletion
  const handleDeleteAddress = async (addressId: number) => {
    if (!user) return

    try {
      await api.delete(API_ENDPOINTS.USERS.ADDRESS_DETAIL(user.id, addressId))
      toast({
        title: 'Address deleted',
        description: 'Your address has been deleted successfully.',
      })
      fetchAddresses() // Refresh the list
    } catch (error) {
      console.error('Failed to delete address:', error)
      let errorMessage = 'Failed to delete address. Please try again.'

      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<{ detail?: string }>
        errorMessage = axiosError.response?.data?.detail || errorMessage
      }
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      })
    }
  }

  // Format address for display
  const formatAddress = (address: Address) => {
    return `${address.street_address}, ${address.city}, ${address.state} ${address.postal_code}, ${address.country}`
  }

  if (isLoading) {
    return (
      <div className='mb-24'>
        <div className='flex items-center justify-center min-h-64'>
          <div className='text-center'>
            <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4'></div>
            <p className='text-foreground'>Loading...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className='mb-24'>
        <div className='flex items-center justify-center min-h-64'>
          <div className='text-center'>
            <p className='text-foreground'>Please sign in to view your addresses.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className='mb-24'>
      <div className='max-w-4xl mx-auto'>
        {/* Header */}
        <div className='mb-8'>
          <h1 className='h1-bold mb-2'>{PAGE_TITLE}</h1>
          <p className='text-muted-foreground'>
            Manage your shipping and billing addresses
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert className='mb-6' variant='destructive'>
            <AlertCircle className='h-4 w-4' />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Add Address Button */}
        <div className='mb-6'>
          <Button onClick={handleAddAddress} className='flex items-center gap-2'>
            <Plus className='h-4 w-4' />
            Add New Address
          </Button>
        </div>

        {/* Addresses List */}
        {isLoadingAddresses ? (
          <div className='flex items-center justify-center min-h-32'>
            <div className='text-center'>
              <Loader2 className='h-8 w-8 animate-spin mx-auto mb-2' />
              <p className='text-muted-foreground'>Loading addresses...</p>
            </div>
          </div>
        ) : addresses.length === 0 ? (
          <Card>
            <CardContent className='p-8 text-center'>
              <MapPin className='h-12 w-12 text-muted-foreground mx-auto mb-4' />
              <h3 className='text-lg font-semibold mb-2'>No addresses yet</h3>
              <p className='text-muted-foreground mb-4'>
                Add your first address to get started with faster checkout.
              </p>
              <Button onClick={handleAddAddress} className='flex items-center gap-2'>
                <Plus className='h-4 w-4' />
                Add Your First Address
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className='space-y-4'>
            {addresses.map((address) => (
              <Card key={address.id}>
                <CardContent className='p-6'>
                  <div className='flex items-start justify-between'>
                    <div className='flex-1'>
                      <div className='flex items-center gap-2 mb-2'>
                        <Home className='h-4 w-4 text-muted-foreground' />
                        <h3 className='font-semibold'>Address {addresses.indexOf(address) + 1}</h3>
                        <div className='flex gap-2'>
                          {address.is_default_shipping && (
                            <Badge variant='secondary' className='flex items-center gap-1'>
                              <CheckCircle className='h-3 w-3' />
                              Default Shipping
                            </Badge>
                          )}
                          {address.is_default_billing && (
                            <Badge variant='secondary' className='flex items-center gap-1'>
                              <CheckCircle className='h-3 w-3' />
                              Default Billing
                            </Badge>
                          )}
                        </div>
                      </div>
                      <p className='text-sm text-muted-foreground mb-2'>
                        {formatAddress(address)}
                      </p>
                      <p className='text-xs text-muted-foreground'>
                        Added {new Date(address.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className='flex items-center gap-2'>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => handleEditAddress(address)}
                      >
                        <Edit className='h-4 w-4' />
                      </Button>
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={() => handleDeleteAddress(address.id)}
                        className='text-destructive hover:text-destructive'
                      >
                        <Trash2 className='h-4 w-4' />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Add/Edit Address Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className='max-w-md'>
            <DialogHeader>
              <DialogTitle>
                {editingAddress ? 'Edit Address' : 'Add New Address'}
              </DialogTitle>
              <DialogDescription>
                {editingAddress
                  ? 'Update your address information below.'
                  : 'Add a new address for shipping and billing.'
                }
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className='space-y-4'>
              <div className='space-y-2'>
                <Label htmlFor='street_address'>Street Address *</Label>
                <Input
                  id='street_address'
                  value={formData.street_address}
                  onChange={(e) => setFormData({ ...formData, street_address: e.target.value })}
                  placeholder='Enter street address'
                  required
                />
              </div>

              <div className='grid grid-cols-2 gap-4'>
                <div className='space-y-2'>
                  <Label htmlFor='city'>City *</Label>
                  <Input
                    id='city'
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder='Enter city'
                    required
                  />
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='state'>State/Province *</Label>
                  <Input
                    id='state'
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    placeholder='Enter state'
                    required
                  />
                </div>
              </div>

              <div className='grid grid-cols-2 gap-4'>
                <div className='space-y-2'>
                  <Label htmlFor='postal_code'>Postal Code *</Label>
                  <Input
                    id='postal_code'
                    value={formData.postal_code}
                    onChange={(e) => setFormData({ ...formData, postal_code: e.target.value })}
                    placeholder='Enter postal code'
                    required
                  />
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='country'>Country *</Label>
                  <Input
                    id='country'
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    placeholder='Enter country'
                    required
                  />
                </div>
              </div>

              <Separator />

              <div className='space-y-3'>
                <div className='flex items-center space-x-2'>
                  <Checkbox
                    id='is_default_shipping'
                    checked={formData.is_default_shipping}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, is_default_shipping: checked as boolean })
                    }
                  />
                  <Label htmlFor='is_default_shipping'>Set as default shipping address</Label>
                </div>

                <div className='flex items-center space-x-2'>
                  <Checkbox
                    id='is_default_billing'
                    checked={formData.is_default_billing}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, is_default_billing: checked as boolean })
                    }
                  />
                  <Label htmlFor='is_default_billing'>Set as default billing address</Label>
                </div>
              </div>

              <DialogFooter>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => setIsDialogOpen(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type='submit' disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className='h-4 w-4 animate-spin mr-2' />}
                  {editingAddress ? 'Update Address' : 'Add Address'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
