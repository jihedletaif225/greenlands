import AdminSettingsForm from '@/components/admin/AdminSettingsForm'
import RoleProtected from '@/components/auth/RoleProtected'

export default function AdminSettingsPage() {
    return (
        <RoleProtected allowedRoles={['ADMIN']}>
            <div className='p-8 min-h-screen bg-gray-50'>
                <AdminSettingsForm />
            </div>
        </RoleProtected>
    )
}
