# affiliates/tests.py

from django.test import TestCase, override_settings
from django.urls import reverse
from rest_framework.test import APIClient
from decimal import Decimal
from django.contrib.admin.sites import AdminSite
from django.contrib.messages.storage.fallback import FallbackStorage
from django.http import HttpRequest

from users.models import User
from products.models import Product
from orders.models import Order, AffiliateReferral
from .admin import AffiliateReferralAdmin # Import the ModelAdmin


@override_settings(AFFILIATE_COMMISSION_RATE=Decimal('0.10'))
class AffiliateDashboardTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        # Create users
        self.affiliate_user = User.objects.create_user(
            username='affiliate', email='affiliate@example.com', password='password123',
            affiliate_code='AFFTEST456'
        )
        self.customer1 = User.objects.create_user(username='customer1', email='customer1@example.com', password='password123')
        self.customer2 = User.objects.create_user(username='customer2', email='customer2@example.com', password='password123')
        self.other_user = User.objects.create_user(username='other', email='other@example.com', password='password123')

        # Create a product
        self.product = Product.objects.create(
            title='Test Product', description='Desc', price=Decimal('100.00'), stock=50, vendor=self.other_user
        )

        # URL for the dashboard
        self.dashboard_url = reverse('affiliate-dashboard')

        # --- Create a set of orders and referrals for testing stats ---
        # 1. Completed referral, commission earned (100 * 0.10 = 10.00)
        order1 = Order.objects.create(user=self.customer1, total_amount=Decimal('100.00'), referred_by=self.affiliate_user, phone_number='111') # Signal creates PENDING referral
        referral1 = AffiliateReferral.objects.get(order=order1)
        referral1.status = AffiliateReferral.ReferralStatus.COMPLETED
        referral1.commission_amount = Decimal('10.00')
        referral1.save()

        # 2. Approved referral, commission awaiting payout (200 * 0.10 = 20.00)
        order2 = Order.objects.create(user=self.customer1, total_amount=Decimal('200.00'), referred_by=self.affiliate_user, phone_number='222') # Signal creates PENDING referral
        referral2 = AffiliateReferral.objects.get(order=order2)
        referral2.status = AffiliateReferral.ReferralStatus.APPROVED
        referral2.commission_amount = Decimal('20.00')
        referral2.save()

        # 3. Paid referral, commission paid out (50 * 0.10 = 5.00)
        order3 = Order.objects.create(user=self.customer2, total_amount=Decimal('50.00'), referred_by=self.affiliate_user, phone_number='333') # Signal creates PENDING referral
        referral3 = AffiliateReferral.objects.get(order=order3)
        referral3.status = AffiliateReferral.ReferralStatus.PAID
        referral3.commission_amount = Decimal('5.00')
        referral3.save()

        # 4. Pending referral, no commission yet
        order4 = Order.objects.create(user=self.customer2, total_amount=Decimal('150.00'), referred_by=self.affiliate_user, phone_number='444') # This one remains PENDING

        # 5. Cancelled referral, no commission
        order5 = Order.objects.create(user=self.customer1, total_amount=Decimal('300.00'), referred_by=self.affiliate_user, phone_number='555') # Signal creates PENDING referral
        referral5 = AffiliateReferral.objects.get(order=order5)
        referral5.status = AffiliateReferral.ReferralStatus.CANCELLED
        referral5.save()

    def test_dashboard_unauthenticated(self):
        """
        Verify that an unauthenticated user cannot access the dashboard.
        """
        response = self.client.get(self.dashboard_url)
        self.assertEqual(response.status_code, 401) # Or 403 depending on default permission

    def test_dashboard_stats_are_correct(self):
        """
        Verify that the affiliate dashboard correctly calculates and displays stats.
        """
        self.client.force_authenticate(user=self.affiliate_user)
        response = self.client.get(self.dashboard_url)
        self.assertEqual(response.status_code, 200)

        data = response.data
        
        # Check basic info
        self.assertEqual(data['affiliate_code'], self.affiliate_user.affiliate_code)
        self.assertIn(f"?ref={self.affiliate_user.affiliate_code}", data['referral_link_base'])

        # Check calculated stats
        # Total referrals = 5 (COMPLETED, APPROVED, PAID, PENDING, CANCELLED)
        self.assertEqual(data['total_referrals'], 5)
        
        # Total sales = sum of order amounts for COMPLETED, APPROVED, PAID referrals
        # 100 (COMPLETED) + 200 (APPROVED) + 50 (PAID) = 350
        self.assertEqual(data['total_sales_from_referrals'], '350.00')

        # Pending commission = sum of commission for COMPLETED referrals
        # 10.00
        self.assertEqual(data['pending_commission'], '10.00')

        # Approved commission = sum of commission for APPROVED referrals
        # 20.00
        self.assertEqual(data['approved_commission'], '20.00')

        # Paid commission = sum of commission for PAID referrals
        # 5.00
        self.assertEqual(data['paid_commission'], '5.00')

    def test_dashboard_recent_referrals_list(self):
        """
        Verify that the dashboard includes a list of recent referrals.
        """
        self.client.force_authenticate(user=self.affiliate_user)
        response = self.client.get(self.dashboard_url)
        self.assertEqual(response.status_code, 200)

        data = response.data
        self.assertIn('referrals', data)
        # We created 5 referrals, so we should see 5 in the list (since we ask for 10 max)
        self.assertEqual(len(data['referrals']), 5)

        # Check that the most recent referral is first
        first_referral_in_list = data['referrals'][0]
        # The last one we created was the CANCELLED one
        self.assertEqual(first_referral_in_list['status'], 'Cancelled')


class AdminReferralManagementTests(TestCase):
    def setUp(self):
        self.admin_user = User.objects.create_superuser(
            'admin', 'admin@example.com', 'password123'
        )
        self.affiliate_user = User.objects.create_user(
            username='affiliate', email='affiliate@example.com', password='password123',
            affiliate_code='AFFTEST456'
        )

        # Create referrals with different statuses
        self.completed_referral_1 = self._create_referral(status=AffiliateReferral.ReferralStatus.COMPLETED, amount=100, phone='100')
        self.completed_referral_2 = self._create_referral(status=AffiliateReferral.ReferralStatus.COMPLETED, amount=200, phone='200')
        self.pending_referral = self._create_referral(status=AffiliateReferral.ReferralStatus.PENDING, amount=50, phone='50')
        self.paid_referral = self._create_referral(status=AffiliateReferral.ReferralStatus.PAID, amount=80, phone='80')
        self.approved_referral = self._create_referral(status=AffiliateReferral.ReferralStatus.APPROVED, amount=75, phone='75')

        # Setup for admin action test
        self.site = AdminSite()
        self.referral_admin = AffiliateReferralAdmin(AffiliateReferral, self.site)

    def _create_referral(self, status, amount, phone):
        # Helper to create an order and its associated referral, then set the status
        order = Order.objects.create(
            total_amount=Decimal(amount),
            referred_by=self.affiliate_user,
            phone_number=phone
        )
        # The signal creates the referral in PENDING state
        referral = AffiliateReferral.objects.get(order=order)
        # We manually update it for the test setup, including commission
        referral.status = status
        if status in [AffiliateReferral.ReferralStatus.COMPLETED, AffiliateReferral.ReferralStatus.APPROVED, AffiliateReferral.ReferralStatus.PAID]:
            # Use the test commission rate
            referral.commission_amount = order.total_amount * Decimal('0.10')
        referral.save()
        return referral

    def test_approve_referrals_admin_action(self):
        """
        Verify the 'approve_referrals' admin action correctly updates statuses.
        """
        # Mock request object for the admin action
        request = HttpRequest()
        request.user = self.admin_user
        # Admin actions need a message storage backend
        setattr(request, 'session', 'session')
        messages = FallbackStorage(request)
        setattr(request, '_messages', messages)

        # Select all referrals for the action
        queryset = AffiliateReferral.objects.all()

        # Call the admin action
        self.referral_admin.approve_referrals(request, queryset)

        # Refresh objects from DB to get the latest status
        self.completed_referral_1.refresh_from_db()
        self.completed_referral_2.refresh_from_db()
        self.pending_referral.refresh_from_db()
        self.approved_referral.refresh_from_db()

        # Assert that only COMPLETED referrals were changed to APPROVED
        self.assertEqual(self.completed_referral_1.status, AffiliateReferral.ReferralStatus.APPROVED)
        self.assertEqual(self.completed_referral_2.status, AffiliateReferral.ReferralStatus.APPROVED)

        # Assert that other referrals were NOT changed
        self.assertEqual(self.pending_referral.status, AffiliateReferral.ReferralStatus.PENDING)
        self.assertEqual(self.approved_referral.status, AffiliateReferral.ReferralStatus.APPROVED)

        # Check the success message
        self.assertEqual(len(messages), 1)
        self.assertIn('2 referral(s) were successfully approved', str(list(messages)[0]))

    def test_mark_as_paid_admin_action(self):
        """
        Verify the 'mark_as_paid' admin action correctly updates statuses.
        """
        # Mock request object for the admin action
        request = HttpRequest()
        request.user = self.admin_user
        # Admin actions need a message storage backend
        setattr(request, 'session', 'session')
        messages = FallbackStorage(request)
        setattr(request, '_messages', messages)

        # Select all referrals for the action
        queryset = AffiliateReferral.objects.all()

        # Call the admin action
        self.referral_admin.mark_as_paid(request, queryset)

        # Refresh objects from DB to get the latest status
        self.approved_referral.refresh_from_db()
        self.completed_referral_1.refresh_from_db()
        self.paid_referral.refresh_from_db()

        # Assert that only APPROVED referrals were changed to PAID
        self.assertEqual(self.approved_referral.status, AffiliateReferral.ReferralStatus.PAID)

        # Assert that other referrals were NOT changed
        self.assertEqual(self.completed_referral_1.status, AffiliateReferral.ReferralStatus.COMPLETED)
        self.assertEqual(self.paid_referral.status, AffiliateReferral.ReferralStatus.PAID)

        # Check the success message (only one referral was in 'APPROVED' state)
        self.assertEqual(len(messages), 1)
        self.assertIn('1 referral(s) were successfully marked as Paid', str(list(messages)[0]))

    def test_export_as_csv_admin_action(self):
        """
        Verify the 'export_as_csv' admin action generates a correct CSV file.
        """
        # Mock request object
        import csv
        request = HttpRequest()

        # We'll test exporting the 'APPROVED' referrals
        queryset = AffiliateReferral.objects.filter(status=AffiliateReferral.ReferralStatus.APPROVED)

        # Call the admin action
        response = self.referral_admin.export_as_csv(request, queryset)

        # 1. Check response headers
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response['Content-Type'], 'text/csv')
        self.assertIn('attachment; filename=', response['Content-Disposition'])

        # 2. Check CSV content
        content = response.content.decode('utf-8')
        reader = csv.reader(content.splitlines())
        rows = list(reader)

        # Check header row
        self.assertEqual(rows[0], ['Affiliate Username', 'Affiliate Email', 'Order ID', 'Commission Amount', 'Status', 'Date'])

        # Check data row (we have one 'APPROVED' referral in setUp)
        self.assertEqual(len(rows), 2)
        approved_referral = self.approved_referral
        expected_row = [
            approved_referral.affiliate.username, approved_referral.affiliate.email,
            str(approved_referral.order.id), f"{approved_referral.commission_amount:.2f}",
            'Approved', approved_referral.created_at.strftime('%Y-%m-%d %H:%M:%S')
        ]
        self.assertEqual(rows[1], expected_row)


def jump(nums):
    jumps = 0
    l = 0
    r = 0

    while r < len(nums) - 1:
        farthest = 0
        for i in range(l, r + 1):
            farthest = max(farthest, i + nums[i])

        l = r + 1
        r = farthest
        jumps += 1

    return jumps

