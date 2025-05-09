

from django.contrib import admin
from django.contrib.auth import get_user_model
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin # Import base UserAdmin

User = get_user_model() # Get your custom User model

@admin.register(User)
class UserAdmin(BaseUserAdmin): # Inherit from BaseUserAdmin for standard user fields/forms
    # Add 'role' which *does* exist on your model
    list_display = BaseUserAdmin.list_display + ('role', 'affiliate_code', 'is_active') # Added affiliate_code and is_active
    # Only include fields that actually exist on the User model
    fieldsets = BaseUserAdmin.fieldsets + (
        ('Custom Info', {'fields': ('role', 'affiliate_code')}), # Added affiliate_code
    )
    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        ('Custom Info', {'fields': ('role', 'affiliate_code')}), # Added affiliate_code
    )
    # Only search fields that exist
    search_fields = BaseUserAdmin.search_fields + ('role', 'affiliate_code', 'email') # Added affiliate_code and email
    list_filter = BaseUserAdmin.list_filter + ('role', 'is_active') # Added is_active
    readonly_fields = ('affiliate_code',) # Make affiliate code read-only in admin after creation
