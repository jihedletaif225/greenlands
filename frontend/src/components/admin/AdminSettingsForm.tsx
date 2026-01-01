'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { uploadStaticFile, getBanners, updateBannerTranslations, getBannerTranslations, BannerTranslations } from '@/lib/actions/admin-settings.actions'
import { Loader2, Upload, ImageIcon, Save } from 'lucide-react'
import { toast } from 'sonner'

interface UploadSectionProps {
    title: string
    description: string
    type: string
    accept?: string
    currentPreview?: string
}

function UploadSection({ title, description, type, accept = 'image/*', currentPreview }: UploadSectionProps) {
    const [loading, setLoading] = useState(false)
    const [preview, setPreview] = useState<string | null>(null)

    const previewUrl = currentPreview ? `${currentPreview}?v=${Date.now()}` : null

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        const objectUrl = URL.createObjectURL(file)
        setPreview(objectUrl)

        const formData = new FormData()
        formData.append('file', file)
        formData.append('type', type)

        setLoading(true)
        try {
            const result = await uploadStaticFile(formData)
            if (result.success) {
                toast.success(`Successfully updated ${title}`)
                setTimeout(() => window.location.reload(), 1500)
            } else {
                toast.error(result.message)
            }
        } catch (error) {
            toast.error('An unexpected error occurred')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Card className='mb-6'>
            <CardHeader>
                <CardTitle className='text-lg'>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent className='flex items-center gap-6'>
                <div className='w-32 h-32 bg-gray-100 border border-dashed rounded-lg flex items-center justify-center relative overflow-hidden'>
                    {(preview || previewUrl) ? (
                        <img
                            src={preview || previewUrl || ''}
                            alt='Preview'
                            className='w-full h-full object-contain'
                        />
                    ) : (
                        <ImageIcon className='w-8 h-8 text-gray-400' />
                    )}
                </div>
                <div className='flex-1'>
                    <Label htmlFor={`upload-${type}`} className='cursor-pointer'>
                        <div className='flex items-center gap-4'>
                            <Button disabled={loading} asChild variant='outline'>
                                <span>
                                    {loading ? <Loader2 className='mr-2 h-4 w-4 animate-spin' /> : <Upload className='mr-2 h-4 w-4' />}
                                    {loading ? 'Uploading...' : 'Choose File'}
                                </span>
                            </Button>
                            <Input
                                id={`upload-${type}`}
                                type='file'
                                accept={accept}
                                className='hidden'
                                onChange={handleFileChange}
                                disabled={loading}
                            />
                        </div>
                    </Label>
                </div>
            </CardContent>
        </Card>
    )
}

function BannerTranslationEditor({ index, bannerId }: { index: number, bannerId: string }) {
    const [saving, setSaving] = useState(false)
    const [translations, setTranslations] = useState<BannerTranslations>({
        en: { title: '', button: '' },
        fr: { title: '', button: '' },
        ar: { title: '', button: '' }
    })

    useEffect(() => {
        // Load current translations from server
        getBannerTranslations(bannerId).then(setTranslations)
    }, [bannerId])

    const handleSave = async () => {
        setSaving(true)
        try {
            const result = await updateBannerTranslations(bannerId, translations)
            if (result.success) {
                toast.success('Translations updated successfully')
            } else {
                toast.error(result.message || 'Failed to save')
            }
        } catch (error) {
            toast.error('Failed to save')
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="bg-gray-50 p-4 rounded-b-lg border-x border-b border-gray-200 -mt-6 mb-6 mx-1">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">Banner Text (All Languages)</h3>
            <Tabs defaultValue="en" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="en">🇬🇧 English</TabsTrigger>
                    <TabsTrigger value="fr">🇫🇷 Français</TabsTrigger>
                    <TabsTrigger value="ar">🇹🇳 العربية</TabsTrigger>
                </TabsList>

                {(['en', 'fr', 'ar'] as const).map(locale => (
                    <TabsContent key={locale} value={locale} className="space-y-4 mt-4">
                        <div>
                            <Label className="text-xs mb-1 block">Title</Label>
                            <Input
                                value={translations[locale].title}
                                onChange={(e) => setTranslations({
                                    ...translations,
                                    [locale]: { ...translations[locale], title: e.target.value }
                                })}
                                placeholder="Banner Title"
                                dir={locale === 'ar' ? 'rtl' : 'ltr'}
                            />
                        </div>
                        <div>
                            <Label className="text-xs mb-1 block">Button Text</Label>
                            <Input
                                value={translations[locale].button}
                                onChange={(e) => setTranslations({
                                    ...translations,
                                    [locale]: { ...translations[locale], button: e.target.value }
                                })}
                                placeholder="Shop Now"
                                dir={locale === 'ar' ? 'rtl' : 'ltr'}
                            />
                        </div>
                    </TabsContent>
                ))}
            </Tabs>

            <div className="flex justify-end mt-4">
                <Button size="sm" onClick={handleSave} disabled={saving}>
                    {saving ? <Loader2 className="w-3 h-3 mr-2 animate-spin" /> : <Save className="w-3 h-3 mr-2" />}
                    Save All Languages
                </Button>
            </div>
        </div>
    )
}

export default function AdminSettingsForm() {
    return (
        <div className='max-w-4xl mx-auto'>
            <div className='mb-8'>
                <h1 className='text-2xl font-bold mb-2'>Site Settings</h1>
                <p className='text-gray-600'>Change your website branding assets and text.</p>
            </div>

            <div className='grid gap-6'>
                <div className='space-y-6'>
                    <h2 className='text-xl font-semibold border-b pb-2'>Logo Settings</h2>
                    <UploadSection
                        title="Main Logo"
                        description="This logo appears in the Header."
                        type="logo"
                        accept=".svg,.png,.jpg"
                        currentPreview="/icons/logo.svg"
                    />
                    <UploadSection
                        title="White Logo"
                        description="This logo appears on dark backgrounds."
                        type="logo-white"
                        accept=".svg,.png,.jpg"
                        currentPreview="/icons/logo-white.svg"
                    />
                </div>

                <div className='space-y-6'>
                    <h2 className='text-xl font-semibold border-b pb-2'>Homepage Banners</h2>
                    <div>
                        <UploadSection
                            title="Banner 1 Image"
                            description="First slide image."
                            type="banner1"
                            currentPreview="/images/banner1.jpg"
                        />
                        <BannerTranslationEditor index={0} bannerId="banner1" />
                    </div>

                    <div>
                        <UploadSection
                            title="Banner 2 Image"
                            description="Second slide image."
                            type="banner2"
                            currentPreview="/images/banner2.jpg"
                        />
                        <BannerTranslationEditor index={1} bannerId="banner2" />
                    </div>

                    <div>
                        <UploadSection
                            title="Banner 3 Image"
                            description="Third slide image."
                            type="banner3"
                            currentPreview="/images/banner3.jpg"
                        />
                        <BannerTranslationEditor index={2} bannerId="banner3" />
                    </div>
                </div>
            </div>
        </div>
    )
}
