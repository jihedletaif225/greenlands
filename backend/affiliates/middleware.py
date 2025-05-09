# affiliates/middleware.py
import logging
from django.conf import settings
from users.models import User # Import your User model

logger = logging.getLogger(__name__)

AFFILIATE_COOKIE_NAME = getattr(settings, 'AFFILIATE_COOKIE_NAME', 'affiliate_ref_code')
AFFILIATE_COOKIE_MAX_AGE = getattr(settings, 'AFFILIATE_COOKIE_MAX_AGE', 60 * 60 * 24 * 30) # Default: 30 days

class AffiliateMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response
        # One-time configuration and initialization.

    def __call__(self, request):
        # Code to be executed for each request before
        # the view (and later middleware) are called.

        ref_code = request.GET.get('ref')

        if ref_code:
            logger.debug(f"Referral code '{ref_code}' found in request URL.")
            try:
                # Check if a user with this affiliate code exists and is active
                affiliate_user = User.objects.filter(affiliate_code=ref_code, is_active=True).first()
                if affiliate_user:
                    logger.info(f"Valid affiliate code '{ref_code}' found for user {affiliate_user.username}. Setting cookie.")
                    # Prepare response early to set the cookie
                    response = self.get_response(request)
                    response.set_cookie(
                        AFFILIATE_COOKIE_NAME,
                        ref_code,
                        max_age=AFFILIATE_COOKIE_MAX_AGE,
                        httponly=True, # Recommended for security
                        samesite='Lax' # Good default for most cases
                    )
                    return response
                else:
                    logger.warning(f"Invalid or inactive affiliate code '{ref_code}' provided.")
            except Exception as e:
                # Catch potential errors during DB lookup, though unlikely here
                logger.error(f"Error processing affiliate code '{ref_code}': {e}")

        # If no ref code or invalid code, just process the request normally
        response = self.get_response(request)

        # Code to be executed for each request/response after
        # the view is called.

        return response