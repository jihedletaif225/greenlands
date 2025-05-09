
# users/exceptions.py
from rest_framework_simplejwt.exceptions import InvalidToken
from rest_framework.views import exception_handler

def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)

    if isinstance(exc, InvalidToken):
        response.data = {'detail': 'Token expired or invalid.'}
        response.status_code = 401

    return response
