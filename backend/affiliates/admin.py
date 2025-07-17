# # affiliates/admin.py
# from django.contrib import admin, messages
# from orders.models import AffiliateReferral
# import csv
# from django.http import HttpResponse

# @admin.register(AffiliateReferral)
# class AffiliateReferralAdmin(admin.ModelAdmin):
#     list_display = (
#         'id',
#         'affiliate',
#         'referred_user',
#         'order_link', # Use a custom method to link to the order
#         'status',
#         'commission_amount',
#         'created_at',
#     )
#     list_filter = ('status', 'created_at', 'affiliate')
#     search_fields = ('affiliate__username', 'referred_user__username', 'order__id')
#     readonly_fields = ('created_at', 'updated_at', 'commission_amount') # Commission might be editable via admin actions later
#     list_per_page = 25
#     actions = ['approve_referrals', 'mark_as_paid', 'export_as_csv']

#     def order_link(self, obj):
#         # Optional: Add a link to the related order in the admin if you have order admin setup
#         if obj.order:
#             from django.urls import NoReverseMatch, reverse
#             from django.utils.html import format_html
#             # Assumes your order admin change view is named 'admin:orders_order_change'
#             try:
#                 url = reverse('admin:orders_order_change', args=[obj.order.pk])
#                 return format_html('<a href="{}">Order #{}</a>', url, obj.order.pk)
#             except NoReverseMatch: # Handle cases where order admin might not be registered or URL name is different
#                  return f"Order #{obj.order.pk}"
#         return "N/A"
#     order_link.short_description = 'Order'

#     @admin.action(description='Approve selected referrals for payout')
#     def approve_referrals(self, request, queryset):
#         """
#         Admin action to move referrals from 'Completed' to 'Approved'.
#         This is the step before a payout is processed.
#         """
#         # We only want to approve referrals that are 'COMPLETED'
#         referrals_to_approve = queryset.filter(status=AffiliateReferral.ReferralStatus.COMPLETED)

#         updated_count = referrals_to_approve.update(status=AffiliateReferral.ReferralStatus.APPROVED)

#         if updated_count > 0:
#             self.message_user(
#                 request,
#                 f'{updated_count} referral(s) were successfully approved for payout.',
#                 messages.SUCCESS
#             )
#         else:
#             self.message_user(
#                 request,
#                 'No referrals were in the "Completed" state to be approved.',
#                 messages.WARNING
#             )

#     @admin.action(description='Mark selected referrals as Paid')
#     def mark_as_paid(self, request, queryset):
#         """
#         Admin action to move referrals from 'Approved' to 'Paid'.
#         This action would typically be performed after a payout has been sent.
#         """
#         referrals_to_pay = queryset.filter(status=AffiliateReferral.ReferralStatus.APPROVED)

#         updated_count = referrals_to_pay.update(status=AffiliateReferral.ReferralStatus.PAID)

#         if updated_count > 0:
#             self.message_user(
#                 request,
#                 f'{updated_count} referral(s) were successfully marked as Paid.',
#                 messages.SUCCESS
#             )
#         else:
#             self.message_user(
#                 request,
#                 'No referrals were in the "Approved" state to be marked as Paid.',
#                 messages.WARNING
#             )

#     @admin.action(description='Export selected referrals as CSV for payout')
#     def export_as_csv(self, request, queryset):
#         """
#         Admin action to export selected referrals to a CSV file.
#         """
#         if not queryset.exists():
#             self.message_user(
#                 request,
#                 "No referrals were selected for export.",
#                 messages.WARNING
#             )
#             return

#         meta = self.model._meta
#         # Define the CSV header row
#         field_names = ['Affiliate Username', 'Affiliate Email', 'Order ID', 'Commission Amount', 'Status', 'Date']

#         response = HttpResponse(content_type='text/csv')
#         response['Content-Disposition'] = f'attachment; filename={meta.verbose_name_plural}-payout.csv'
#         writer = csv.writer(response)

#         writer.writerow(field_names)
#         for obj in queryset.select_related('affiliate', 'order'):
#             writer.writerow([
#                 obj.affiliate.username,
#                 obj.affiliate.email,
#                 obj.order.id,
#                 obj.commission_amount,
#                 obj.get_status_display(),
#                 obj.created_at.strftime('%Y-%m-%d %H:%M:%S')
#             ])

#         return response