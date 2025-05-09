
# users/backends.py
from django.contrib.auth.backends import ModelBackend
from django.contrib.auth import get_user_model
from django.db.models import Q

UserModel = get_user_model()

class EmailOrUsernameModelBackend(ModelBackend):
    """
    Authenticates against settings.AUTH_USER_MODEL using either username or email.
    """
    def authenticate(self, request, username=None, password=None, **kwargs):
        if username is None:
            username = kwargs.get(UserModel.USERNAME_FIELD)

        # Try finding user by username OR email (case-insensitive email match recommended)
        try:
            user = UserModel.objects.get(
                Q(**{UserModel.USERNAME_FIELD: username}) | Q(email__iexact=username)
            )
        except UserModel.DoesNotExist:
            # Run the default password hasher once to reduce timing attacks
            UserModel().set_password(password)
            return None
        except UserModel.MultipleObjectsReturned:
             # This case should ideally not happen if username/email are unique,
             # but handle it just in case. Log it and return None.
             # logger.error(f"Multiple users found for identifier: {username}")
             return None


        if user.check_password(password) and self.user_can_authenticate(user):
            return user
        else:
            # Run the default password hasher once to reduce timing attacks
            # Do this even if the user was found but password failed
            UserModel().set_password(password)
            return None

    def get_user(self, user_id):
        try:
            return UserModel.objects.get(pk=user_id)
        except UserModel.DoesNotExist:
            return None
