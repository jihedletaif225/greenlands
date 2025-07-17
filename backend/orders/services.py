# orders/services.py

from django.db.models import Count, Sum, Q
from django.utils import timezone
from datetime import timedelta
from decimal import Decimal
from .models import AffiliateReferral, AffiliateFraudFlag, AffiliateFraudRule, Order
from users.models import User


class FraudDetectionService:
    """
    Service for detecting and flagging suspicious affiliate activities.
    """
    
    def __init__(self):
        self.rules = self._load_active_rules()
    
    def _load_active_rules(self):
        """Load all active fraud detection rules."""
        return AffiliateFraudRule.objects.filter(is_active=True)
    
    def run_fraud_detection(self, affiliate=None):
        """
        Run all fraud detection checks.
        If affiliate is specified, only check that affiliate.
        """
        if affiliate:
            affiliates = [affiliate]
        else:
            # Get all affiliates with recent activity
            affiliates = User.objects.filter(
                referrals_made__created_at__gte=timezone.now() - timedelta(days=30)
            ).distinct()
        
        flags_created = []
        for affiliate in affiliates:
            flags = self._check_affiliate(affiliate)
            flags_created.extend(flags)
        
        return flags_created
    
    def _check_affiliate(self, affiliate):
        """Run all fraud checks for a specific affiliate."""
        flags = []
        
        # Check for suspicious IP activity
        ip_flags = self._check_suspicious_ip(affiliate)
        flags.extend(ip_flags)
        
        # Check for multiple accounts
        account_flags = self._check_multiple_accounts(affiliate)
        flags.extend(account_flags)
        
        # Check for self-referrals
        self_referral_flags = self._check_self_referrals(affiliate)
        flags.extend(self_referral_flags)
        
        # Check for rapid order patterns
        rapid_order_flags = self._check_rapid_orders(affiliate)
        flags.extend(rapid_order_flags)
        
        # Check for high-value suspicions
        high_value_flags = self._check_high_value_suspicions(affiliate)
        flags.extend(high_value_flags)
        
        # Check for unusual patterns
        pattern_flags = self._check_unusual_patterns(affiliate)
        flags.extend(pattern_flags)
        
        return flags
    
    def _check_suspicious_ip(self, affiliate):
        """Check for suspicious IP activity patterns."""
        flags = []
        
        # Get recent referrals with IP data
        recent_referrals = AffiliateReferral.objects.filter(
            affiliate=affiliate,
            created_at__gte=timezone.now() - timedelta(days=7)
        ).select_related('order')
        
        # Check for multiple orders from same IP
        ip_counts = {}
        for referral in recent_referrals:
            if hasattr(referral.order, 'ip_address') and referral.order.ip_address:
                ip = referral.order.ip_address
                ip_counts[ip] = ip_counts.get(ip, 0) + 1
        
        # Flag if more than 3 orders from same IP in 7 days
        for ip, count in ip_counts.items():
            if count > 3:
                flag = AffiliateFraudFlag.objects.create(
                    affiliate=affiliate,
                    flag_type=AffiliateFraudFlag.FlagType.SUSPICIOUS_IP,
                    severity=AffiliateFraudFlag.Severity.MEDIUM,
                    description=f"Multiple orders ({count}) from same IP address ({ip}) in 7 days",
                    evidence={
                        'ip_address': ip,
                        'order_count': count,
                        'timeframe_days': 7
                    },
                    ip_address=ip
                )
                flags.append(flag)
        
        return flags
    
    def _check_multiple_accounts(self, affiliate):
        """Check for potential multiple account usage."""
        flags = []
        
        # Check for similar email patterns
        similar_emails = User.objects.filter(
            email__icontains=affiliate.email.split('@')[0][:5]
        ).exclude(id=affiliate.id)
        
        if similar_emails.exists():
            flag = AffiliateFraudFlag.objects.create(
                affiliate=affiliate,
                flag_type=AffiliateFraudFlag.FlagType.MULTIPLE_ACCOUNTS,
                severity=AffiliateFraudFlag.Severity.HIGH,
                description=f"Potential multiple accounts with similar email patterns",
                evidence={
                    'similar_accounts': list(similar_emails.values('id', 'email', 'username')),
                    'affiliate_email': affiliate.email
                }
            )
            flags.append(flag)
        
        return flags
    
    def _check_self_referrals(self, affiliate):
        """Check for self-referrals or family member referrals."""
        flags = []
        
        # Check if affiliate is referring themselves
        self_referrals = AffiliateReferral.objects.filter(
            affiliate=affiliate,
            referred_user=affiliate
        )
        
        if self_referrals.exists():
            flag = AffiliateFraudFlag.objects.create(
                affiliate=affiliate,
                flag_type=AffiliateFraudFlag.FlagType.SELF_REFERRAL,
                severity=AffiliateFraudFlag.Severity.CRITICAL,
                description="Affiliate referring themselves",
                evidence={
                    'self_referral_count': self_referrals.count(),
                    'self_referral_ids': list(self_referrals.values_list('id', flat=True))
                }
            )
            flags.append(flag)
        
        # Check for family member referrals (same IP, similar names)
        family_referrals = AffiliateReferral.objects.filter(
            affiliate=affiliate,
            created_at__gte=timezone.now() - timedelta(days=30)
        ).select_related('referred_user', 'order')
        
        for referral in family_referrals:
            if referral.referred_user and referral.order:
                # Check for similar names
                affiliate_name = affiliate.get_full_name() or affiliate.username
                referred_name = referral.referred_user.get_full_name() or referral.referred_user.username
                
                if self._names_similar(affiliate_name, referred_name):
                    flag = AffiliateFraudFlag.objects.create(
                        affiliate=affiliate,
                        flag_type=AffiliateFraudFlag.FlagType.SELF_REFERRAL,
                        severity=AffiliateFraudFlag.Severity.HIGH,
                        description=f"Potential family member referral: {referred_name}",
                        evidence={
                            'referred_user': referred_name,
                            'affiliate_name': affiliate_name,
                            'similarity_score': self._calculate_name_similarity(affiliate_name, referred_name)
                        }
                    )
                    flags.append(flag)
        
        return flags
    
    def _check_rapid_orders(self, affiliate):
        """Check for rapid order patterns that might indicate fraud."""
        flags = []
        
        # Check for orders within very short timeframes
        recent_referrals = AffiliateReferral.objects.filter(
            affiliate=affiliate,
            created_at__gte=timezone.now() - timedelta(hours=24)
        ).order_by('created_at')
        
        if recent_referrals.count() > 5:
            flag = AffiliateFraudFlag.objects.create(
                affiliate=affiliate,
                flag_type=AffiliateFraudFlag.FlagType.RAPID_ORDERS,
                severity=AffiliateFraudFlag.Severity.MEDIUM,
                description=f"Rapid order pattern: {recent_referrals.count()} orders in 24 hours",
                evidence={
                    'order_count_24h': recent_referrals.count(),
                    'orders': list(recent_referrals.values('id', 'created_at', 'commission_amount'))
                }
            )
            flags.append(flag)
        
        return flags
    
    def _check_high_value_suspicions(self, affiliate):
        """Check for suspicious high-value commissions."""
        flags = []
        
        # Check for unusually high commissions
        recent_commissions = AffiliateReferral.objects.filter(
            affiliate=affiliate,
            created_at__gte=timezone.now() - timedelta(days=30)
        )
        
        total_commission = recent_commissions.aggregate(
            total=Sum('commission_amount')
        )['total'] or 0
        
        # Flag if total commission > $1000 in 30 days (adjust threshold as needed)
        if total_commission > 1000:
            flag = AffiliateFraudFlag.objects.create(
                affiliate=affiliate,
                flag_type=AffiliateFraudFlag.FlagType.HIGH_VALUE_SUSPICION,
                severity=AffiliateFraudFlag.Severity.HIGH,
                description=f"Unusually high commissions: ${total_commission} in 30 days",
                evidence={
                    'total_commission_30d': float(total_commission),
                    'commission_count': recent_commissions.count(),
                    'average_commission': float(total_commission / recent_commissions.count()) if recent_commissions.count() > 0 else 0
                }
            )
            flags.append(flag)
        
        return flags
    
    def _check_unusual_patterns(self, affiliate):
        """Check for other unusual activity patterns."""
        flags = []
        
        # Check for orders at unusual times (e.g., all orders at 2 AM)
        night_orders = AffiliateReferral.objects.filter(
            affiliate=affiliate,
            created_at__gte=timezone.now() - timedelta(days=7)
        ).extra(
            where=["EXTRACT(hour FROM created_at) BETWEEN 0 AND 6"]
        )
        
        if night_orders.count() > 3:
            flag = AffiliateFraudFlag.objects.create(
                affiliate=affiliate,
                flag_type=AffiliateFraudFlag.FlagType.UNUSUAL_PATTERN,
                severity=AffiliateFraudFlag.Severity.MEDIUM,
                description=f"Unusual activity pattern: {night_orders.count()} orders during night hours",
                evidence={
                    'night_order_count': night_orders.count(),
                    'time_range': '00:00-06:00',
                    'orders': list(night_orders.values('id', 'created_at'))
                }
            )
            flags.append(flag)
        
        return flags
    
    def _names_similar(self, name1, name2):
        """Check if two names are similar (potential family members)."""
        if not name1 or not name2:
            return False
        
        # Simple similarity check - can be enhanced with more sophisticated algorithms
        name1_words = set(name1.lower().split())
        name2_words = set(name2.lower().split())
        
        # Check for common words (excluding common names like "john", "mary")
        common_words = name1_words.intersection(name2_words)
        common_words = {w for w in common_words if len(w) > 2}  # Filter out short words
        
        return len(common_words) > 0
    
    def _calculate_name_similarity(self, name1, name2):
        """Calculate similarity score between two names."""
        if not name1 or not name2:
            return 0
        
        # Simple Levenshtein-like similarity
        # This is a basic implementation - could be enhanced with proper algorithms
        name1_lower = name1.lower()
        name2_lower = name2.lower()
        
        if name1_lower == name2_lower:
            return 1.0
        
        # Simple character-based similarity
        common_chars = set(name1_lower) & set(name2_lower)
        total_chars = set(name1_lower) | set(name2_lower)
        
        return len(common_chars) / len(total_chars) if total_chars else 0
    
    def get_fraud_summary(self, affiliate=None):
        """Get a summary of fraud flags for an affiliate or all affiliates."""
        if affiliate:
            flags = AffiliateFraudFlag.objects.filter(affiliate=affiliate)
        else:
            flags = AffiliateFraudFlag.objects.all()
        
        summary = {
            'total_flags': flags.count(),
            'pending_flags': flags.filter(status=AffiliateFraudFlag.Status.PENDING).count(),
            'investigating_flags': flags.filter(status=AffiliateFraudFlag.Status.INVESTIGATING).count(),
            'confirmed_fraud': flags.filter(status=AffiliateFraudFlag.Status.CONFIRMED).count(),
            'false_positives': flags.filter(status=AffiliateFraudFlag.Status.FALSE_POSITIVE).count(),
            'by_severity': {
                'critical': flags.filter(severity=AffiliateFraudFlag.Severity.CRITICAL).count(),
                'high': flags.filter(severity=AffiliateFraudFlag.Severity.HIGH).count(),
                'medium': flags.filter(severity=AffiliateFraudFlag.Severity.MEDIUM).count(),
                'low': flags.filter(severity=AffiliateFraudFlag.Severity.LOW).count(),
            },
            'by_type': {}
        }
        
        # Count by flag type
        for flag_type, _ in AffiliateFraudFlag.FlagType.choices:
            summary['by_type'][flag_type] = flags.filter(flag_type=flag_type).count()
        
        return summary 