from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone
from datetime import timedelta
from orders.services import FraudDetectionService
from orders.models import AffiliateFraudFlag, AffiliateFraudRule
from users.models import User


class Command(BaseCommand):
    help = 'Run fraud detection and manage fraud flags'

    def add_arguments(self, parser):
        parser.add_argument(
            '--affiliate',
            type=str,
            help='Run fraud detection for specific affiliate (username or email)'
        )
        parser.add_argument(
            '--all',
            action='store_true',
            help='Run fraud detection for all affiliates'
        )
        parser.add_argument(
            '--summary',
            action='store_true',
            help='Show fraud detection summary'
        )
        parser.add_argument(
            '--cleanup',
            action='store_true',
            help='Clean up old resolved fraud flags'
        )
        parser.add_argument(
            '--days',
            type=int,
            default=30,
            help='Number of days for cleanup (default: 30)'
        )
        parser.add_argument(
            '--create-rules',
            action='store_true',
            help='Create default fraud detection rules'
        )

    def handle(self, *args, **options):
        service = FraudDetectionService()

        if options['summary']:
            self.show_summary(service)
        elif options['cleanup']:
            self.cleanup_flags(options['days'])
        elif options['create_rules']:
            self.create_default_rules()
        elif options['affiliate']:
            self.run_for_affiliate(service, options['affiliate'])
        elif options['all']:
            self.run_for_all(service)
        else:
            self.stdout.write(
                self.style.WARNING('Please specify an action: --summary, --cleanup, --create-rules, --affiliate, or --all')
            )

    def show_summary(self, service):
        """Show fraud detection summary statistics."""
        summary = service.get_fraud_summary()
        
        self.stdout.write(self.style.SUCCESS('=== Fraud Detection Summary ==='))
        self.stdout.write(f"Total Flags: {summary['total_flags']}")
        self.stdout.write(f"Pending: {summary['pending_flags']}")
        self.stdout.write(f"Investigating: {summary['investigating_flags']}")
        self.stdout.write(f"Confirmed Fraud: {summary['confirmed_fraud']}")
        self.stdout.write(f"False Positives: {summary['false_positives']}")
        
        self.stdout.write('\n=== By Severity ===')
        for severity, count in summary['by_severity'].items():
            self.stdout.write(f"{severity.title()}: {count}")
        
        self.stdout.write('\n=== By Type ===')
        for flag_type, count in summary['by_type'].items():
            if count > 0:
                self.stdout.write(f"{flag_type}: {count}")

    def cleanup_flags(self, days):
        """Clean up old resolved fraud flags."""
        cutoff_date = timezone.now() - timedelta(days=days)
        old_flags = AffiliateFraudFlag.objects.filter(
            status__in=[AffiliateFraudFlag.Status.RESOLVED, AffiliateFraudFlag.Status.CONFIRMED, AffiliateFraudFlag.Status.FALSE_POSITIVE],
            resolved_at__lt=cutoff_date
        )
        
        count = old_flags.count()
        if count > 0:
            old_flags.delete()
            self.stdout.write(
                self.style.SUCCESS(f'Cleaned up {count} old fraud flags (older than {days} days)')
            )
        else:
            self.stdout.write(
                self.style.WARNING(f'No old fraud flags found (older than {days} days)')
            )

    def create_default_rules(self):
        """Create default fraud detection rules."""
        default_rules = [
            {
                'name': 'High Commission Threshold',
                'rule_type': AffiliateFraudRule.RuleType.COMMISSION_THRESHOLD,
                'description': 'Flag affiliates with unusually high commissions in short timeframes',
                'severity': AffiliateFraudFlag.Severity.HIGH,
                'parameters': {'threshold': 1000, 'timeframe_days': 30}
            },
            {
                'name': 'Rapid Order Pattern',
                'rule_type': AffiliateFraudRule.RuleType.ORDER_FREQUENCY,
                'description': 'Flag affiliates with rapid order patterns',
                'severity': AffiliateFraudFlag.Severity.MEDIUM,
                'parameters': {'max_orders_per_day': 5, 'timeframe_hours': 24}
            },
            {
                'name': 'Suspicious IP Activity',
                'rule_type': AffiliateFraudRule.RuleType.IP_SUSPICION,
                'description': 'Flag multiple orders from same IP address',
                'severity': AffiliateFraudFlag.Severity.MEDIUM,
                'parameters': {'max_orders_per_ip': 3, 'timeframe_days': 7}
            },
            {
                'name': 'Self-Referral Detection',
                'rule_type': AffiliateFraudRule.RuleType.PAYMENT_PATTERN,
                'description': 'Detect potential self-referrals and family member referrals',
                'severity': AffiliateFraudFlag.Severity.CRITICAL,
                'parameters': {'name_similarity_threshold': 0.7}
            },
            {
                'name': 'Unusual Activity Pattern',
                'rule_type': AffiliateFraudRule.RuleType.GEOGRAPHIC_SUSPICION,
                'description': 'Flag unusual activity patterns (night orders, etc.)',
                'severity': AffiliateFraudFlag.Severity.MEDIUM,
                'parameters': {'night_hours_start': 0, 'night_hours_end': 6, 'min_night_orders': 3}
            }
        ]

        created_count = 0
        for rule_data in default_rules:
            rule, created = AffiliateFraudRule.objects.get_or_create(
                name=rule_data['name'],
                defaults=rule_data
            )
            if created:
                created_count += 1
                self.stdout.write(f"Created rule: {rule.name}")

        self.stdout.write(
            self.style.SUCCESS(f'Created {created_count} default fraud detection rules')
        )

    def run_for_affiliate(self, service, affiliate_identifier):
        """Run fraud detection for a specific affiliate."""
        try:
            # Try to find affiliate by username or email
            if '@' in affiliate_identifier:
                affiliate = User.objects.get(email=affiliate_identifier)
            else:
                affiliate = User.objects.get(username=affiliate_identifier)
        except User.DoesNotExist:
            raise CommandError(f'Affiliate not found: {affiliate_identifier}')

        flags_created = service.run_fraud_detection(affiliate)
        
        self.stdout.write(
            self.style.SUCCESS(f'Fraud detection completed for {affiliate.username}')
        )
        self.stdout.write(f'Flags created: {len(flags_created)}')
        
        if flags_created:
            self.stdout.write('\nCreated flags:')
            for flag in flags_created:
                self.stdout.write(f"- {flag.flag_type}: {flag.description}")

    def run_for_all(self, service):
        """Run fraud detection for all affiliates."""
        self.stdout.write('Running fraud detection for all affiliates...')
        
        flags_created = service.run_fraud_detection()
        
        self.stdout.write(
            self.style.SUCCESS(f'Fraud detection completed')
        )
        self.stdout.write(f'Total flags created: {len(flags_created)}')
        
        if flags_created:
            # Group flags by affiliate
            flags_by_affiliate = {}
            for flag in flags_created:
                affiliate_name = flag.affiliate.username
                if affiliate_name not in flags_by_affiliate:
                    flags_by_affiliate[affiliate_name] = []
                flags_by_affiliate[affiliate_name].append(flag)
            
            self.stdout.write('\nFlags by affiliate:')
            for affiliate_name, flags in flags_by_affiliate.items():
                self.stdout.write(f"\n{affiliate_name}: {len(flags)} flags")
                for flag in flags:
                    self.stdout.write(f"  - {flag.flag_type}: {flag.description}") 