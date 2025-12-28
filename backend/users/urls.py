
# users/urls.py
from django.urls import path
# Remove default TokenObtainPairView import if you had it
# from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.views import TokenRefreshView # Keep RefreshView
from .views import (
    RegisterView, ProfileView, MeView, DashboardView, AdminDashboardView,
    LogoutView,
    VerifyAccountView,          # Import new view
    ResendVerificationView,     # Import new view    
    CustomTokenObtainPairView,
    UserUpdateView,   # Import custom token view
    AddressView       # Import address view
)
from .auth_views import (
    CookieTokenObtainPairView,
    CookieTokenRefreshView,
    CookieLogoutView,
    CookieMeView,
)
from .password_reset_views import (
    PasswordResetRequestView,
    PasswordResetConfirmView,
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    # Add verification endpoints
    path('verify/<str:uidb64>/<str:token>/', VerifyAccountView.as_view(), name='verify-account'),
    path('verify/resend/', ResendVerificationView.as_view(), name='resend_verification'),

    # Password reset endpoints
    path('password-reset/', PasswordResetRequestView.as_view(), name='password_reset_request'),
    path('password-reset-confirm/<str:uidb64>/<str:token>/', PasswordResetConfirmView.as_view(), name='password_reset_confirm'),

    path('profile/', ProfileView.as_view(), name='profile'),
    # Cookie-based auth endpoints (NEW - for Next.js)
    path('login/', CookieTokenObtainPairView.as_view(), name='cookie_login'),
    path('cookie/refresh/', CookieTokenRefreshView.as_view(), name='cookie_refresh'),
    path('cookie/logout/', CookieLogoutView.as_view(), name='cookie_logout'),
    path('cookie/me/', CookieMeView.as_view(), name='cookie_me'),
    
    # Legacy token endpoints (keep for backward compatibility)
    path('token/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('me/', MeView.as_view(), name='me'),
    path('dashboard/', DashboardView.as_view(), name='dashboard'),
    path('dashboard/admin/', AdminDashboardView.as_view(), name='admin_dashboard'),
    
    # RESTful user endpoints
    path('users/', UserUpdateView.as_view(), name='users_list'),  # For listing users (admin only)
    path('users/<int:pk>/', UserUpdateView.as_view(), name='user_detail'),  # For individual user operations
    
    # Address endpoints
    path('users/<int:user_id>/addresses/', AddressView.as_view(), name='user_addresses'),
    path('users/<int:user_id>/addresses/<int:address_id>/', AddressView.as_view(), name='user_address_detail'),
]
