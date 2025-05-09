
# products/permissions.py
from rest_framework import permissions

class IsVendorOrReadOnly(permissions.BasePermission):
    # ... (docstring) ...

    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        # Use the correct uppercase value from the model choices
        return request.user and \
               request.user.is_authenticated and \
               hasattr(request.user, 'role') and \
               request.user.role == 'VENDOR' # <<< CORRECTED TO UPPERCASE

    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        # Use the correct uppercase value and check ownership
        return (
            request.user and
            request.user.is_authenticated and
            hasattr(request.user, 'role') and
            request.user.role == 'VENDOR' and # <<< CORRECTED TO UPPERCASE
            obj.vendor == request.user
        )
