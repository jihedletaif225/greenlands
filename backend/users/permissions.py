# users/permissions.py
import logging
from rest_framework.permissions import BasePermission
# Import User model to access Role choices if needed, or compare strings directly
from .models import User

logger = logging.getLogger(__name__)

class IsRole(BasePermission):
    """
    Custom permission to only allow users with a specific role
    defined on the view attribute 'required_role'.
    """
    message = "You do not have permission to perform this action based on your role."

    # REMOVE __init__ method
    # def __init__(self, role):
    #     self.role = role

    def has_permission(self, request, view):
        # Get the required role from the view class that uses this permission
        # Ensure the view defines a 'required_role' attribute
        required_role = getattr(view, 'required_role', None)

        if not required_role:
            logger.error(f"Permission check configuration error: 'required_role' attribute not set on view {view.__class__.__name__}")
            return False # Fail safe if view is not configured correctly

        if not request.user or not request.user.is_authenticated:
            return False

        # Check if the authenticated user's role matches the required role
        # Ensure your User model has a 'role' attribute
        has_perm = hasattr(request.user, 'role') and request.user.role == required_role

        if not has_perm:
            logger.warning(
                f"Unauthorized access attempt by {request.user.username} "
                f"(Role: {getattr(request.user, 'role', 'N/A')}). "
                f"Required role: {required_role} for view {view.__class__.__name__}"
            )
        # else:
        #     logger.debug(f"Role permission granted for user {request.user.username} (Role: {request.user.role})")

        return has_perm

    # Optional: Implement has_object_permission if needed for object-level checks
    # def has_object_permission(self, request, view, obj):
    #     # Similar logic, potentially checking obj attributes too
    #     return self.has_permission(request, view) # Example: Reuse view-level logic
