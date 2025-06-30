from django.test import TestCase, override_settings
from django.urls import reverse
from rest_framework.test import APIClient
from decimal import Decimal

from users.models import User
from products.models import Product
from orders.models import Order, OrderItem, AffiliateReferral

@override_settings(AFFILIATE_COMMISSION_RATE=Decimal('0.10')) # Set a test commission rate
class AffiliateOrderTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # Create users
        self.admin_user = User.objects.create_user(
            username='admin', email='admin@example.com', password='password123', role=User.Role.ADMIN
        )
        # This user will get an affiliate_code automatically via the model's save() method.
        self.affiliate_user = User.objects.create_user(
            username='affiliate', email='affiliate@example.com', password='password123', role=User.Role.AFFILIATE
        )
        # Assign a coupon code for testing
        self.affiliate_user.coupon_code = 'SAVE10'
        self.affiliate_user.save()

        # This user will also get an affiliate_code automatically.
        self.customer_user = User.objects.create_user(
            username='customer', email='customer@example.com', password='password123'
        )
        # A second customer for testing referrals.
        self.customer_user_2 = User.objects.create_user(
            username='customer2', email='customer2@example.com', password='password123'
        )

        # Create a product
        self.product = Product.objects.create(
            title='Test Product', description='Desc', price=Decimal('100.00'), stock=10, vendor=self.affiliate_user,
            affiliate_enabled=True,
            affiliate_commission_rate=Decimal('0.15') # 15% commission for this product
        )

        # URLs
        self.create_order_url = reverse('create-order')
        self.admin_order_detail_url = lambda pk: reverse('admin-order-detail', kwargs={'pk': pk})

    def _create_order_payload(self, payment_method, coupon_code=None):
        payload = {
            "payment_method": payment_method,
            "items": [
                {"product_id": self.product.id, "quantity": 1}
            ],
            "shipping_address": "123 Test St, Test City",
            "phone_number": "1234567890"
        }
        if coupon_code:
            payload['coupon_code'] = coupon_code
        return payload

    def test_affiliate_referral_creation_via_signal(self):
        """
        Verify that an AffiliateReferral record is created when an order
        is placed with a valid affiliate cookie.
        """
        self.client.force_authenticate(user=self.customer_user)
        
        # Simulate affiliate cookie being present
        self.client.cookies['affiliate_ref_code'] = self.affiliate_user.affiliate_code

        payload = self._create_order_payload(Order.PaymentMethodChoices.CASH_ON_DELIVERY)
        response = self.client.post(self.create_order_url, payload, format='json')
        self.assertEqual(response.status_code, 201)

        order = Order.objects.get(id=response.data['order_id'])
        self.assertIsNotNone(order.referred_by)
        self.assertEqual(order.referred_by, self.affiliate_user)

        # Check if the signal created the AffiliateReferral
        referral = AffiliateReferral.objects.filter(order=order).first()
        self.assertIsNotNone(referral)
        self.assertEqual(referral.affiliate, self.affiliate_user)
        self.assertEqual(referral.referred_user, self.customer_user)
        self.assertEqual(referral.order, order)
        self.assertEqual(referral.status, AffiliateReferral.ReferralStatus.PENDING)
        self.assertEqual(referral.commission_amount, Decimal('0.00')) # Should be 0 initially

    def test_cod_referral_completion_by_admin(self):
        """
        Verify that a PENDING COD referral is marked COMPLETED and commission
        is calculated when an admin updates the order status to DELIVERED.
        """
        # 1. Customer places a COD order with affiliate referral
        self.client.force_authenticate(user=self.customer_user)
        self.client.cookies['affiliate_ref_code'] = self.affiliate_user.affiliate_code
        payload = self._create_order_payload(Order.PaymentMethodChoices.CASH_ON_DELIVERY)
        response = self.client.post(self.create_order_url, payload, format='json')
        self.assertEqual(response.status_code, 201)
        order = Order.objects.get(id=response.data['order_id'])
        referral = AffiliateReferral.objects.get(order=order)
        self.assertEqual(referral.status, AffiliateReferral.ReferralStatus.PENDING)

        # 2. Admin updates the order status to DELIVERED
        self.client.force_authenticate(user=self.admin_user)
        update_payload = {"status": Order.StatusChoices.DELIVERED}
        response = self.client.patch(self.admin_order_detail_url(order.id), update_payload, format='json')
        self.assertEqual(response.status_code, 200)

        # 3. Verify the order and referral status
        order.refresh_from_db()
        referral.refresh_from_db()

        self.assertEqual(order.status, Order.StatusChoices.DELIVERED)
        self.assertEqual(referral.status, AffiliateReferral.ReferralStatus.COMPLETED)
        
        # Commission should be 15% of total_amount (100.00 * 0.15 = 15.00)
        expected_commission = order.total_amount * self.product.affiliate_commission_rate
        self.assertEqual(referral.commission_amount, expected_commission)

    def test_cod_referral_completion_no_referral(self):
        """
        Verify no error occurs if a COD order without a referral is marked DELIVERED.
        """
        self.client.force_authenticate(user=self.customer_user)
        payload = self._create_order_payload(Order.PaymentMethodChoices.CASH_ON_DELIVERY)
        response = self.client.post(self.create_order_url, payload, format='json')
        self.assertEqual(response.status_code, 201)
        order = Order.objects.get(id=response.data['order_id'])
        
        # Verify no referral exists by checking for the DoesNotExist exception
        with self.assertRaises(AffiliateReferral.DoesNotExist):
            _ = order.referral

        self.client.force_authenticate(user=self.admin_user)
        update_payload = {"status": Order.StatusChoices.DELIVERED}
        response = self.client.patch(self.admin_order_detail_url(order.id), update_payload, format='json')
        self.assertEqual(response.status_code, 200)
        order.refresh_from_db()
        self.assertEqual(order.status, Order.StatusChoices.DELIVERED)
        # No referral should have been created or modified
        self.assertFalse(AffiliateReferral.objects.filter(order=order).exists())

    def test_cod_referral_completion_already_completed(self):
        """
        Verify that a COMPLETED COD referral is not re-processed.
        """
        # 1. Customer places a COD order with affiliate referral
        self.client.force_authenticate(user=self.customer_user)
        self.client.cookies['affiliate_ref_code'] = self.affiliate_user.affiliate_code
        payload = self._create_order_payload(Order.PaymentMethodChoices.CASH_ON_DELIVERY)
        response = self.client.post(self.create_order_url, payload, format='json')
        self.assertEqual(response.status_code, 201)
        order = Order.objects.get(id=response.data['order_id'])
        referral = AffiliateReferral.objects.get(order=order)
        
        # Manually set referral to COMPLETED and give it a commission
        referral.status = AffiliateReferral.ReferralStatus.COMPLETED
        referral.commission_amount = Decimal('5.00') # Some arbitrary initial commission
        referral.save()
        
        # 2. Admin updates the order status to DELIVERED (again, or from another status)
        self.client.force_authenticate(user=self.admin_user)
        update_payload = {"status": Order.StatusChoices.DELIVERED}
        response = self.client.patch(self.admin_order_detail_url(order.id), update_payload, format='json')
        self.assertEqual(response.status_code, 200)

        # 3. Verify the referral status and commission remain unchanged
        referral.refresh_from_db()
        self.assertEqual(referral.status, AffiliateReferral.ReferralStatus.COMPLETED)
        self.assertEqual(referral.commission_amount, Decimal('5.00')) # Should not have been recalculated

    def test_self_referral_is_ignored(self):
        """
        Verify that an affiliate cannot refer themselves.
        """
        # Authenticate as the affiliate user
        self.client.force_authenticate(user=self.affiliate_user)
        # Set the cookie to their own affiliate code
        self.client.cookies['affiliate_ref_code'] = self.affiliate_user.affiliate_code

        payload = self._create_order_payload(Order.PaymentMethodChoices.CASH_ON_DELIVERY)
        response = self.client.post(self.create_order_url, payload, format='json')
        self.assertEqual(response.status_code, 201)

        order = Order.objects.get(id=response.data['order_id'])
        # The 'referred_by' field should be None
        self.assertIsNone(order.referred_by)
        # No AffiliateReferral object should have been created
        self.assertFalse(AffiliateReferral.objects.filter(order=order).exists())

    def test_inactive_affiliate_code_is_ignored(self):
        """
        Verify that a code from an inactive affiliate is ignored.
        """
        # Deactivate the affiliate user
        self.affiliate_user.is_active = False
        self.affiliate_user.save()

        self.client.force_authenticate(user=self.customer_user)
        self.client.cookies['affiliate_ref_code'] = self.affiliate_user.affiliate_code

        payload = self._create_order_payload(Order.PaymentMethodChoices.CASH_ON_DELIVERY)
        response = self.client.post(self.create_order_url, payload, format='json')
        self.assertEqual(response.status_code, 201)

        order = Order.objects.get(id=response.data['order_id'])
        self.assertIsNone(order.referred_by)
        self.assertFalse(AffiliateReferral.objects.filter(order=order).exists())

    def test_invalid_affiliate_code_is_ignored(self):
        """
        Verify that an invalid (non-existent) affiliate code in the cookie is ignored.
        """
        self.client.force_authenticate(user=self.customer_user)
        self.client.cookies['affiliate_ref_code'] = 'INVALIDCODE'

        payload = self._create_order_payload(Order.PaymentMethodChoices.CASH_ON_DELIVERY)
        response = self.client.post(self.create_order_url, payload, format='json')
        self.assertEqual(response.status_code, 201)

        order = Order.objects.get(id=response.data['order_id'])
        self.assertIsNone(order.referred_by)
        self.assertFalse(AffiliateReferral.objects.filter(order=order).exists())

    def test_affiliate_cookie_is_deleted_after_use(self):
        """
        Verify that the affiliate cookie is deleted from the response after use.
        """
        self.client.force_authenticate(user=self.customer_user)
        self.client.cookies['affiliate_ref_code'] = self.affiliate_user.affiliate_code

        payload = self._create_order_payload(Order.PaymentMethodChoices.CASH_ON_DELIVERY)
        response = self.client.post(self.create_order_url, payload, format='json')
        self.assertEqual(response.status_code, 201)

        # Check that the cookie was set to be deleted (empty value, max_age=0)
        self.assertIn('affiliate_ref_code', response.cookies)
        cookie = response.cookies['affiliate_ref_code']
        self.assertEqual(cookie.value, '')
        self.assertEqual(cookie['max-age'], 0)

    def test_customer_can_refer_another_customer(self):
        """
        Verify a regular CUSTOMER user can refer another user via their auto-generated affiliate code.
        """
        # self.customer_user is the affiliate in this test
        # self.customer_user_2 is the one making the purchase
        self.client.force_authenticate(user=self.customer_user_2)

        # Use the first customer's affiliate code in the cookie
        self.assertIsNotNone(self.customer_user.affiliate_code)
        self.client.cookies['affiliate_ref_code'] = self.customer_user.affiliate_code

        payload = self._create_order_payload(Order.PaymentMethodChoices.CASH_ON_DELIVERY)
        response = self.client.post(self.create_order_url, payload, format='json')
        self.assertEqual(response.status_code, 201)

        order = Order.objects.get(id=response.data['order_id'])
        self.assertEqual(order.referred_by, self.customer_user)
        self.assertTrue(AffiliateReferral.objects.filter(order=order).exists())

    def test_coupon_code_referral_works(self):
        """
        Verify that using a valid affiliate coupon code at checkout creates a referral.
        """
        # self.customer_user makes the purchase using self.affiliate_user's coupon
        self.client.force_authenticate(user=self.customer_user)

        payload = self._create_order_payload(
            Order.PaymentMethodChoices.CASH_ON_DELIVERY,
            coupon_code=self.affiliate_user.coupon_code
        )
        response = self.client.post(self.create_order_url, payload, format='json')
        self.assertEqual(response.status_code, 201)

        order = Order.objects.get(id=response.data['order_id'])
        self.assertEqual(order.referred_by, self.affiliate_user)
        self.assertTrue(AffiliateReferral.objects.filter(order=order).exists())

    def test_coupon_code_overrides_cookie(self):
        """
        Verify that if both a coupon code and a referral cookie are present,
        the coupon code takes precedence.
        """
        self.client.force_authenticate(user=self.customer_user)

        # Set a cookie for a DIFFERENT user (the admin user, who also has an affiliate code)
        self.assertIsNotNone(self.admin_user.affiliate_code)
        self.client.cookies['affiliate_ref_code'] = self.admin_user.affiliate_code

        # Use the coupon code for the main affiliate_user
        payload = self._create_order_payload(
            Order.PaymentMethodChoices.CASH_ON_DELIVERY,
            coupon_code=self.affiliate_user.coupon_code
        )
        response = self.client.post(self.create_order_url, payload, format='json')
        self.assertEqual(response.status_code, 201)

        order = Order.objects.get(id=response.data['order_id'])
        # The referral should be attributed to the coupon code's owner, not the cookie's owner
        self.assertEqual(order.referred_by, self.affiliate_user)
        self.assertNotEqual(order.referred_by, self.admin_user)

    def test_invalid_coupon_code_is_ignored(self):
        """
        Verify that an invalid coupon code is ignored and no referral is created.
        """
        self.client.force_authenticate(user=self.customer_user)

        payload = self._create_order_payload(
            Order.PaymentMethodChoices.CASH_ON_DELIVERY,
            coupon_code='INVALID_COUPON'
        )
        response = self.client.post(self.create_order_url, payload, format='json')
        self.assertEqual(response.status_code, 201)

        order = Order.objects.get(id=response.data['order_id'])
        self.assertIsNone(order.referred_by)
        self.assertFalse(AffiliateReferral.objects.filter(order=order).exists())

    def test_cod_referral_completion_by_model_save(self):
        """
        Verify that a PENDING COD referral is marked COMPLETED when an admin
        saves the order instance directly (simulating Django Admin save).
        """
        # 1. Customer places a COD order with affiliate referral
        self.client.force_authenticate(user=self.customer_user)
        self.client.cookies['affiliate_ref_code'] = self.affiliate_user.affiliate_code
        payload = self._create_order_payload(Order.PaymentMethodChoices.CASH_ON_DELIVERY)
        response = self.client.post(self.create_order_url, payload, format='json')
        self.assertEqual(response.status_code, 201)
        order = Order.objects.get(id=response.data['order_id'])
        referral = AffiliateReferral.objects.get(order=order)
        self.assertEqual(referral.status, AffiliateReferral.ReferralStatus.PENDING)

        # 2. Simulate an admin changing the status and saving the model instance
        order.status = Order.StatusChoices.DELIVERED
        order.save()  # This directly triggers the post_save signal

        # 3. Verify the referral status
        referral.refresh_from_db()
        self.assertEqual(referral.status, AffiliateReferral.ReferralStatus.COMPLETED)

        expected_commission = order.total_amount * Decimal('0.10')
        self.assertEqual(referral.commission_amount, expected_commission)
