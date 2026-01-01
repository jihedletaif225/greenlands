'use server'

import { writeFile, access, rename, readFile } from 'fs/promises'
import { join } from 'path'
import { revalidatePath } from 'next/cache'

type UploadResult = {
    success: boolean
    message: string
}

export async function uploadStaticFile(formData: FormData): Promise<UploadResult> {
    try {
        const file = formData.get('file') as File
        const type = formData.get('type') as string

        if (!file) {
            return { success: false, message: 'No file provided' }
        }

        const bytes = await file.arrayBuffer()
        const buffer = Buffer.from(bytes)

        let filename = ''
        let directory = ''

        switch (type) {
            case 'logo':
                filename = 'logo.svg'
                directory = 'public/icons'
                break
            case 'logo-white':
                filename = 'logo-white.svg'
                directory = 'public/icons'
                break
            case 'banner1':
                filename = 'banner1.jpg'
                directory = 'public/images'
                break
            case 'banner2':
                filename = 'banner2.jpg'
                directory = 'public/images'
                break
            case 'banner3':
                filename = 'banner3.jpg'
                directory = 'public/images'
                break
            default:
                return { success: false, message: 'Invalid file type' }
        }

        const path = join(process.cwd(), directory, filename)

        // BACKUP LOGIC: Rename existing file if it exists
        try {
            await access(path)
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-').replace('T', '_').split('Z')[0]
            const extension = filename.split('.').pop()
            const nameWithoutExt = filename.replace(`.${extension}`, '')
            const backupFilename = `${nameWithoutExt}_backup_${timestamp}.${extension}`
            const backupPath = join(process.cwd(), directory, backupFilename)
            await rename(path, backupPath)
            console.log(`Backed up ${filename} to ${backupFilename}`)
        } catch (error) {
            // File doesn't exist, proceed
        }

        await writeFile(path, buffer)
        revalidatePath('/')
        revalidatePath('/admin/settings')

        return { success: true, message: `Successfully updated ${type}` }
    } catch (error) {
        console.error('Upload error:', error)
        return {
            success: false,
            message: error instanceof Error ? error.message : 'Failed to upload file'
        }
    }
}

// --- BANNER TEXT MANAGEMENT ---

const BANNERS_PATH = join(process.cwd(), 'src/lib/banners.json')

export interface BannerData {
    id: string
    titleKey: string
    buttonKey: string
    image: string
    url: string
    isPublished: boolean
}

export async function getBanners(): Promise<BannerData[]> {
    try {
        const data = await readFile(BANNERS_PATH, 'utf-8')
        return JSON.parse(data)
    } catch (error) {
        console.error('Failed to read banners:', error)
        return []
    }
}

export async function updateBanner(index: number, newData: Partial<BannerData>) {
    try {
        const banners = await getBanners()
        if (!banners[index]) return { success: false, message: 'Banner not found' }

        banners[index] = { ...banners[index], ...newData }
        await writeFile(BANNERS_PATH, JSON.stringify(banners, null, 2))

        revalidatePath('/')
        revalidatePath('/admin/settings')

        return { success: true, message: 'Banner updated successfully' }
    } catch (error) {
        console.error('Update banner error:', error)
        return { success: false, message: 'Failed to update banner' }
    }
}

// --- TRANSLATION MANAGEMENT ---

export interface BannerTranslations {
    en: { title: string; button: string }
    fr: { title: string; button: string }
    ar: { title: string; button: string }
}

export async function updateBannerTranslations(
    bannerId: string,
    translations: BannerTranslations
) {
    try {
        const locales = ['en', 'fr', 'ar'] as const

        for (const locale of locales) {
            const messagePath = join(process.cwd(), `messages/${locale}.json`)
            const fileContent = await readFile(messagePath, 'utf-8')
            const messages = JSON.parse(fileContent)

            // Update the Banners section
            if (!messages.Banners) messages.Banners = {}

            messages.Banners[`${bannerId}_title`] = translations[locale].title
            messages.Banners[`${bannerId}_button`] = translations[locale].button

            // Write back with proper formatting
            await writeFile(messagePath, JSON.stringify(messages, null, 2))
        }

        revalidatePath('/')
        revalidatePath('/admin/settings')

        return { success: true, message: 'Translations updated successfully' }
    } catch (error) {
        console.error('Update translations error:', error)
        return { success: false, message: 'Failed to update translations' }
    }
}

export async function getBannerTranslations(bannerId: string): Promise<BannerTranslations> {
    try {
        const locales = ['en', 'fr', 'ar'] as const
        const result: BannerTranslations = {
            en: { title: '', button: '' },
            fr: { title: '', button: '' },
            ar: { title: '', button: '' }
        }

        for (const locale of locales) {
            const messagePath = join(process.cwd(), `messages/${locale}.json`)
            const fileContent = await readFile(messagePath, 'utf-8')
            const messages = JSON.parse(fileContent)

            result[locale] = {
                title: messages.Banners?.[`${bannerId}_title`] || '',
                button: messages.Banners?.[`${bannerId}_button`] || ''
            }
        }

        return result
    } catch (error) {
        console.error('Get translations error:', error)
        return {
            en: { title: '', button: '' },
            fr: { title: '', button: '' },
            ar: { title: '', button: '' }
        }
    }
}

