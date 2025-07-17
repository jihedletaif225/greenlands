from django.core.management.base import BaseCommand, CommandError
from django.db.models import Sum, Count, Q
from django.utils import timezone
from datetime import timedelta
from orders.models import AffiliateReferral, AffiliatePayoutRequest
from decimal import Decimal


class Command(BaseCommand):
    help = 'Manage affiliate commissions and payouts'

    def add_arguments(self, parser):
        parser.add_argument(
            'action',
            choices=[
                'approve-completed',
                'approve-high-value',
                'reject-low-value',
                'process-payouts',
                'reject-old-pending',
                'generate-report',
                'cleanup'
            ],
            help='Action to perform'
        )
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Show what would be done without making changes'
        )
        parser.add_argument(
            '--min-amount',
            type=float,
            default=100.0,
            help='Minimum amount for high-value approvals (default: 100.0)'
        )
        parser.add_argument(
            '--max-amount',
            type=float,
            default=5.0,
            help='Maximum amount for low-value rejections (default: 5.0)'
        )
        parser.add_argument(
            '--days',
            type=int,
            default=30,
            help='Number of days for old pending rejections (default: 30)'
        )

    def handle(self, *args, **options):
        action = options['action']
        dry_run = options['dry_run']
        
        if action == 'approve-completed':
            self.approve_completed_commissions(dry_run)
        elif action == 'approve-high-value':
            self.approve_high_value_commissions(dry_run, options['min_amount'])
        elif action == 'reject-low-value':
            self.reject_low_value_commissions(dry_run, options['max_amount'])
        elif action == 'process-payouts':
            self.process_payouts(dry_run)
        elif action == 'reject-old-pending':
            self.reject_old_pending_requests(dry_run, options['days'])
        elif action == 'generate-report':
            self.generate_report()
        elif action == 'cleanup':
            self.cleanup_old_records(dry_run)

    def approve_completed_commissions(self, dry_run=False):
        """Approve all COMPLETED commissions that are ready for approval."""
        queryset = AffiliateReferral.objects.filter(
            status=AffiliateReferral.ReferralStatus.COMPLETED
        )
        
        count = queryset.count()
        total_amount = queryset.aggregate(total=Sum('commission_amount'))['total'] or 0
        
        if dry_run:
            self.stdout.write(
                self.style.WARNING(
                    f'DRY RUN: Would approve {count} completed commissions totaling ${total_amount:.2f}'
                )
            )
        else:
            updated = queryset.update(status=AffiliateReferral.ReferralStatus.APPROVED)
            self.stdout.write(
                self.style.SUCCESS(
                    f'Approved {updated} completed commissions totaling ${total_amount:.2f}'
                )
            )

    def approve_high_value_commissions(self, dry_run=False, min_amount=100.0):
        """Auto-approve high-value commissions."""
        queryset = AffiliateReferral.objects.filter(
            status=AffiliateReferral.ReferralStatus.COMPLETED,
            commission_amount__gte=Decimal(str(min_amount))
        )
        
        count = queryset.count()
        total_amount = queryset.aggregate(total=Sum('commission_amount'))['total'] or 0
        
        if dry_run:
            self.stdout.write(
                self.style.WARNING(
                    f'DRY RUN: Would approve {count} high-value commissions (≥${min_amount}) totaling ${total_amount:.2f}'
                )
            )
        else:
            updated = queryset.update(status=AffiliateReferral.ReferralStatus.APPROVED)
            self.stdout.write(
                self.style.SUCCESS(
                    f'Approved {updated} high-value commissions (≥${min_amount}) totaling ${total_amount:.2f}'
                )
            )

    def reject_low_value_commissions(self, dry_run=False, max_amount=5.0):
        """Reject very low-value commissions."""
        queryset = AffiliateReferral.objects.filter(
            status__in=[
                AffiliateReferral.ReferralStatus.COMPLETED,
                AffiliateReferral.ReferralStatus.PENDING
            ],
            commission_amount__lt=Decimal(str(max_amount))
        )
        
        count = queryset.count()
        total_amount = queryset.aggregate(total=Sum('commission_amount'))['total'] or 0
        
        if dry_run:
            self.stdout.write(
                self.style.WARNING(
                    f'DRY RUN: Would reject {count} low-value commissions (<${max_amount}) totaling ${total_amount:.2f}'
                )
            )
        else:
            updated = queryset.update(status=AffiliateReferral.ReferralStatus.CANCELLED)
            self.stdout.write(
                self.style.SUCCESS(
                    f'Rejected {updated} low-value commissions (<${max_amount}) totaling ${total_amount:.2f}'
                )
            )

    def process_payouts(self, dry_run=False):
        """Process approved payout requests."""
        queryset = AffiliatePayoutRequest.objects.filter(
            status=AffiliatePayoutRequest.PayoutStatus.APPROVED
        )
        
        count = queryset.count()
        total_amount = queryset.aggregate(total=Sum('amount'))['total'] or 0
        
        if dry_run:
            self.stdout.write(
                self.style.WARNING(
                    f'DRY RUN: Would process {count} approved payout requests totaling ${total_amount:.2f}'
                )
            )
        else:
            updated = queryset.update(status=AffiliatePayoutRequest.PayoutStatus.PAID)
            
            # Update commission status for paid payouts
            for payout_request in queryset.filter(status=AffiliatePayoutRequest.PayoutStatus.PAID):
                AffiliateReferral.objects.filter(
                    affiliate=payout_request.affiliate,
                    status=AffiliateReferral.ReferralStatus.APPROVED
                ).update(status=AffiliateReferral.ReferralStatus.PAID)
            
            self.stdout.write(
                self.style.SUCCESS(
                    f'Processed {updated} payout requests totaling ${total_amount:.2f}'
                )
            )

    def reject_old_pending_requests(self, dry_run=False, days=30):
        """Reject very old pending payout requests."""
        cutoff_date = timezone.now() - timedelta(days=days)
        queryset = AffiliatePayoutRequest.objects.filter(
            status=AffiliatePayoutRequest.PayoutStatus.PENDING,
            created_at__lt=cutoff_date
        )
        
        count = queryset.count()
        total_amount = queryset.aggregate(total=Sum('amount'))['total'] or 0
        
        if dry_run:
            self.stdout.write(
                self.style.WARNING(
                    f'DRY RUN: Would reject {count} old pending payout requests (>${days} days) totaling ${total_amount:.2f}'
                )
            )
        else:
            updated = queryset.update(status=AffiliatePayoutRequest.PayoutStatus.REJECTED)
            self.stdout.write(
                self.style.SUCCESS(
                    f'Rejected {updated} old pending payout requests (>${days} days) totaling ${total_amount:.2f}'
                )
            )

    def generate_report(self):
        """Generate a comprehensive affiliate report."""
        self.stdout.write(self.style.SUCCESS('=== AFFILIATE SYSTEM REPORT ==='))
        
        # Commission statistics
        commission_stats = AffiliateReferral.objects.aggregate(
            total_count=Count('id'),
            total_amount=Sum('commission_amount'),
            pending_count=Count('id', filter=Q(status=AffiliateReferral.ReferralStatus.COMPLETED)),
            pending_amount=Sum('commission_amount', filter=Q(status=AffiliateReferral.ReferralStatus.COMPLETED)),
            approved_count=Count('id', filter=Q(status=AffiliateReferral.ReferralStatus.APPROVED)),
            approved_amount=Sum('commission_amount', filter=Q(status=AffiliateReferral.ReferralStatus.APPROVED)),
            paid_count=Count('id', filter=Q(status=AffiliateReferral.ReferralStatus.PAID)),
            paid_amount=Sum('commission_amount', filter=Q(status=AffiliateReferral.ReferralStatus.PAID)),
        )
        
        # Handle None values from aggregates
        for key in commission_stats:
            if commission_stats[key] is None:
                commission_stats[key] = 0
        
        # Payout statistics
        payout_stats = AffiliatePayoutRequest.objects.aggregate(
            total_count=Count('id'),
            total_amount=Sum('amount'),
            pending_count=Count('id', filter=Q(status=AffiliatePayoutRequest.PayoutStatus.PENDING)),
            pending_amount=Sum('amount', filter=Q(status=AffiliatePayoutRequest.PayoutStatus.PENDING)),
            approved_count=Count('id', filter=Q(status=AffiliatePayoutRequest.PayoutStatus.APPROVED)),
            approved_amount=Sum('amount', filter=Q(status=AffiliatePayoutRequest.PayoutStatus.APPROVED)),
            paid_count=Count('id', filter=Q(status=AffiliatePayoutRequest.PayoutStatus.PAID)),
            paid_amount=Sum('amount', filter=Q(status=AffiliatePayoutRequest.PayoutStatus.PAID)),
        )
        
        # Handle None values from aggregates
        for key in payout_stats:
            if payout_stats[key] is None:
                payout_stats[key] = 0
        
        self.stdout.write('\n--- COMMISSION STATISTICS ---')
        self.stdout.write(f"Total Commissions: {commission_stats['total_count']} (${commission_stats['total_amount']:.2f})")
        self.stdout.write(f"Pending Approval: {commission_stats['pending_count']} (${commission_stats['pending_amount']:.2f})")
        self.stdout.write(f"Approved: {commission_stats['approved_count']} (${commission_stats['approved_amount']:.2f})")
        self.stdout.write(f"Paid Out: {commission_stats['paid_count']} (${commission_stats['paid_amount']:.2f})")
        
        self.stdout.write('\n--- PAYOUT STATISTICS ---')
        self.stdout.write(f"Total Requests: {payout_stats['total_count']} (${payout_stats['total_amount']:.2f})")
        self.stdout.write(f"Pending Approval: {payout_stats['pending_count']} (${payout_stats['pending_amount']:.2f})")
        self.stdout.write(f"Approved: {payout_stats['approved_count']} (${payout_stats['approved_amount']:.2f})")
        self.stdout.write(f"Paid Out: {payout_stats['paid_count']} (${payout_stats['paid_amount']:.2f})")
        
        # Top affiliates
        top_affiliates = AffiliateReferral.objects.values('affiliate__username').annotate(
            total_commissions=Sum('commission_amount'),
            commission_count=Count('id')
        ).order_by('-total_commissions')[:10]
        
        self.stdout.write('\n--- TOP 10 AFFILIATES ---')
        for i, affiliate in enumerate(top_affiliates, 1):
            self.stdout.write(
                f"{i}. {affiliate['affiliate__username']}: "
                f"${affiliate['total_commissions']:.2f} ({affiliate['commission_count']} commissions)"
            )

    def cleanup_old_records(self, dry_run=False):
        """Clean up very old records (optional maintenance)."""
        # This is a placeholder for future cleanup operations
        # For now, just show what could be cleaned up
        cutoff_date = timezone.now() - timedelta(days=365)  # 1 year
        
        old_commissions = AffiliateReferral.objects.filter(
            created_at__lt=cutoff_date,
            status__in=[
                AffiliateReferral.ReferralStatus.PAID,
                AffiliateReferral.ReferralStatus.CANCELLED
            ]
        ).count()
        
        old_payouts = AffiliatePayoutRequest.objects.filter(
            created_at__lt=cutoff_date,
            status__in=[
                AffiliatePayoutRequest.PayoutStatus.PAID,
                AffiliatePayoutRequest.PayoutStatus.REJECTED
            ]
        ).count()
        
        if dry_run:
            self.stdout.write(
                self.style.WARNING(
                    f'DRY RUN: Found {old_commissions} old commission records and {old_payouts} old payout records (>1 year)'
                )
            )
        else:
            self.stdout.write(
                self.style.SUCCESS(
                    f'Found {old_commissions} old commission records and {old_payouts} old payout records (>1 year)'
                )
            )
            self.stdout.write('Note: Cleanup functionality not implemented yet.') 