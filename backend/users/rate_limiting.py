# users/rate_limiting.py
"""
Rate limiting decorators for authentication endpoints
"""

from functools import wraps
from django.core.cache import cache
from django.http import JsonResponse
from rest_framework import status
import time
import hashlib


def get_client_ip(request):
    """Get client IP address from request."""
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        ip = x_forwarded_for.split(',')[0]
    else:
        ip = request.META.get('REMOTE_ADDR')
    return ip


def rate_limit(max_attempts=5, window_minutes=15, block_minutes=15):
    """
    Rate limiting decorator for authentication endpoints.
    
    Args:
        max_attempts: Maximum attempts allowed in the window
        window_minutes: Time window for counting attempts
        block_minutes: How long to block after exceeding limit
    """
    def decorator(view_func):
        @wraps(view_func)
        def wrapper(request, *args, **kwargs):
            if request.method != 'POST':
                return view_func(request, *args, **kwargs)
            
            client_ip = get_client_ip(request)
            cache_key = f"rate_limit:{view_func.__name__}:{client_ip}"
            
            # Get current attempt data
            attempt_data = cache.get(cache_key, {'count': 0, 'first_attempt': time.time()})
            current_time = time.time()
            
            # Check if we're in a new window
            if current_time - attempt_data['first_attempt'] > window_minutes * 60:
                attempt_data = {'count': 0, 'first_attempt': current_time}
            
            # Check if blocked
            if attempt_data['count'] >= max_attempts:
                time_remaining = block_minutes * 60 - (current_time - attempt_data['first_attempt'])
                if time_remaining > 0:
                    return JsonResponse({
                        'detail': f'Too many attempts. Try again in {int(time_remaining/60)} minutes.',
                        'retry_after': int(time_remaining)
                    }, status=status.HTTP_429_TOO_MANY_REQUESTS)
                else:
                    # Block period expired, reset
                    attempt_data = {'count': 0, 'first_attempt': current_time}
            
            # Execute the view
            response = view_func(request, *args, **kwargs)
            
            # Increment counter on failed attempts (4xx/5xx status codes)
            if hasattr(response, 'status_code') and response.status_code >= 400:
                attempt_data['count'] += 1
                cache.set(cache_key, attempt_data, timeout=block_minutes * 60)
            elif hasattr(response, 'status_code') and response.status_code < 400:
                # Success - reset counter
                cache.delete(cache_key)
            
            return response
        return wrapper
    return decorator


def email_rate_limit(max_emails=3, window_hours=1):
    """
    Rate limiting for email sending (verification, password reset).
    """
    def decorator(view_func):
        @wraps(view_func)
        def wrapper(request, *args, **kwargs):
            if request.method != 'POST':
                return view_func(request, *args, **kwargs)
            
            # Use email from request data for rate limiting
            email = request.data.get('email', '')
            if not email:
                return view_func(request, *args, **kwargs)
            
            # Create hash of email for privacy
            email_hash = hashlib.sha256(email.lower().encode()).hexdigest()[:16]
            cache_key = f"email_rate_limit:{view_func.__name__}:{email_hash}"
            
            current_count = cache.get(cache_key, 0)
            if current_count >= max_emails:
                return JsonResponse({
                    'detail': f'Too many email requests. Try again in {window_hours} hour(s).',
                }, status=status.HTTP_429_TOO_MANY_REQUESTS)
            
            # Execute the view
            response = view_func(request, *args, **kwargs)
            
            # Increment counter on successful email send (2xx status codes)
            if hasattr(response, 'status_code') and 200 <= response.status_code < 300:
                cache.set(cache_key, current_count + 1, timeout=window_hours * 3600)
            
            return response
        return wrapper
    return decorator