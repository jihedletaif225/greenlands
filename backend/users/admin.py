

from django.contrib import admin
from django.contrib.auth import get_user_model
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.contrib.auth.forms import UserCreationForm, UserChangeForm # Import forms
from django import forms # Import forms module
from django.utils.translation import gettext_lazy as _

# Custom validator for username (allows spaces)
from django.core.validators import RegexValidator
class EasyUsernameValidator(RegexValidator):
    # This regex will allow almost any character.
    # It looks for characters that are NOT a newline or carriage return.
    # Effectively, this allows any single-line string.
    regex = r'[\n\r]' # Disallow newline/carriage return
    message = _(
        'Enter a valid username. Newlines are not allowed.'
    )
    inverse_match = True # Fails if regex *finds* a disallowed character (newline/carriage return)
    flags = 0

User = get_user_model() # Get your custom User model

# Custom UserCreationForm for the admin
class CustomUserCreationForm(UserCreationForm):
    class Meta(UserCreationForm.Meta):
        model = User
        fields = ("username", "email", "role", "affiliate_code", "coupon_code") # Ensure all desired fields are here
    username = forms.CharField(label=_("Username"), validators=[EasyUsernameValidator()], help_text=_("Required. 150 characters or fewer. Almost any character is allowed except newlines."))

from import_export.admin import ImportExportModelAdmin # Import ImportExportModelAdmin

@admin.register(User)
class UserAdmin(ImportExportModelAdmin, BaseUserAdmin): # Inherit from ImportExportModelAdmin
    # Add 'role' which *does* exist on your model
    list_display = BaseUserAdmin.list_display + ('role', 'affiliate_code', 'coupon_code', 'is_active') # Added coupon_code
    # Only include fields that actually exist on the User model
    fieldsets = BaseUserAdmin.fieldsets + (
        ('Custom Info', {'fields': ('role', 'affiliate_code', 'coupon_code')}), # Added coupon_code
    )
    add_form = CustomUserCreationForm # Use our custom form for adding users
    # Correctly define add_fieldsets to include email and custom fields
    # BaseUserAdmin.add_fieldsets is typically:
    # (
    #     (None, {'classes': ('wide',), 'fields': ('username', 'password', 'password2')}),
    # )
    add_fieldsets = (
        (None, {'classes': ('wide',), 'fields': ('username', 'email', 'password1', 'password2')}), # Added 'email' here
        ('Custom Info', {'fields': ('role', 'affiliate_code', 'coupon_code')}), # Added coupon_code
    )
    # Only search fields that exist
    search_fields = BaseUserAdmin.search_fields + ('role', 'affiliate_code', 'coupon_code', 'email') # Added coupon_code
    list_filter = BaseUserAdmin.list_filter + ('role', 'is_active') # Added is_active
    readonly_fields = ('affiliate_code',) # affiliate_code is auto-generated, coupon_code is editable
