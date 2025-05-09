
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
    UserUpdateView   # Import custom token view
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    # Add verification endpoints
    path('verify/<str:uidb64>/<str:token>/', VerifyAccountView.as_view(), name='verify-account'),
    path('verify/resend/', ResendVerificationView.as_view(), name='resend_verification'),

    path('profile/', ProfileView.as_view(), name='profile'),
    # Use the custom token view for login
    path('token/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('me/', MeView.as_view(), name='me'),
    path('dashboard/', DashboardView.as_view(), name='dashboard'),
    path('dashboard/admin/', AdminDashboardView.as_view(), name='admin_dashboard'),
    path('<int:pk>/', UserUpdateView.as_view(), name='user_update')  # Add user update url path
]
