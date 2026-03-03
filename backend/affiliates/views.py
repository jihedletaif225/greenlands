from rest_framework import status, generics, filters
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.decorators import api_view, permission_classes
from django.db.models import Sum, Q
from django.utils import timezone
from django.http import Http404
from django.core.paginator import Paginator, PageNotAnInteger, EmptyPage
from decimal import Decimal
import uuid
from datetime import timedelta

from .models import (
    AffiliateApplication,
    AffiliateReferral, AffiliatePayoutRequest, AffiliateTerms, 
    AffiliateTermsAcceptance, AffiliateFraudFlag, AffiliateFraudRule
)
from .serializers import (
    AffiliateApplicationSerializer,
    AffiliatePayoutRequestSerializer,
    AffiliatePayoutRequestListSerializer,
    AffiliateTermsSerializer,
    AffiliateTermsAcceptanceSerializer,
    AcceptTermsSerializer,
    AffiliateFraudFlagSerializer,
    AffiliateFraudRuleSerializer
)
from .services import FraudDetectionService
from users.models import User

class AffiliateApplicationView(APIView):
    """
    Handle affiliate application submission and status checking.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """Get current user's application status"""
        try:
            application = AffiliateApplication.objects.get(user=request.user)
            serializer = AffiliateApplicationSerializer(application)
            return Response(serializer.data)
        except AffiliateApplication.DoesNotExist:
            return Response({'status': 'NONE'})

    def post(self, request):
        """Submit new affiliate application"""
        # Check if user already has an application
        if AffiliateApplication.objects.filter(user=request.user).exists():
            return Response(
                {'error': 'You already have an affiliate application.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = AffiliateApplicationSerializer(
            data=request.data,
            context={'request': request}
        )
        
        if serializer.is_valid():
            serializer.save()
            return Response(
                {'message': 'Application submitted successfully!'},
                status=status.HTTP_201_CREATED
            )
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_affiliate_status(request):
    """
    Get user's affiliate status for navigation and redirects.
    """
    user = request.user
    
    # Check if user is already an affiliate
    if user.role == 'AFFILIATE':
        return Response({'status': 'APPROVED'})
    
    # Check if user has a pending application
    try:
        application = AffiliateApplication.objects.get(user=user)
        return Response({'status': application.status})
    except AffiliateApplication.DoesNotExist:
        return Response({'status': 'NONE'})


class AffiliatePayoutRequestView(APIView):
    """
    Handle affiliate payout requests.
    - GET: List user's payout requests
    - POST: Create a new payout request
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """List user's payout requests"""
        payout_requests = AffiliatePayoutRequest.objects.filter(affiliate=request.user).order_by('-created_at')
        serializer = AffiliatePayoutRequestListSerializer(payout_requests, many=True)
        return Response(serializer.data)

    def post(self, request):
        """Create a new payout request"""
        # Calculate available balance (sum of APPROVED referrals)
        available_balance = AffiliateReferral.objects.filter(
            affiliate=request.user,
            status=AffiliateReferral.ReferralStatus.APPROVED
        ).aggregate(total=Sum('commission_amount'))['total'] or Decimal('0.00')

        # Check if user has pending payout requests
        pending_requests = AffiliatePayoutRequest.objects.filter(
            affiliate=request.user,
            status__in=[AffiliatePayoutRequest.PayoutStatus.PENDING, AffiliatePayoutRequest.PayoutStatus.APPROVED]
        ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')

        # Available amount for new request
        available_for_request = available_balance - pending_requests

        if available_for_request < 50:
            return Response(
                {"detail": f"Insufficient balance. Available: ${available_for_request}, Minimum: $50"},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Use the available amount as the request amount (or let user specify)
        request_amount = min(available_for_request, Decimal(request.data.get('amount', available_for_request)))
        
        # Round to 2 decimal places to avoid precision issues
        request_amount = request_amount.quantize(Decimal('0.01'))

        if request_amount < 50:
            return Response(
                {"detail": "Minimum payout amount is $50"},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate payment details
        payment_method = request.data.get('payment_method')
        payment_details = request.data.get('payment_details')

        if not payment_method:
            return Response(
                {"detail": "Payment method is required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not payment_details:
            return Response(
                {"detail": "Payment details are required"},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer_data = {
            'amount': request_amount,
            'payment_method': payment_method,
            'payment_details': payment_details
        }
        
        serializer = AffiliatePayoutRequestSerializer(data=serializer_data, context={'request': request})
        
        if serializer.is_valid():
            payout_request = serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        else:
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class AffiliateBalanceView(APIView):
    """
    Get affiliate's commission balance breakdown.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        """Get user's commission balance and payout eligibility"""
        user = request.user
        
        # Calculate balances by status
        balances = AffiliateReferral.objects.filter(affiliate=user).aggregate(
            pending=Sum('commission_amount', filter=Q(status=AffiliateReferral.ReferralStatus.PENDING)),
            completed=Sum('commission_amount', filter=Q(status=AffiliateReferral.ReferralStatus.COMPLETED)),
            approved=Sum('commission_amount', filter=Q(status=AffiliateReferral.ReferralStatus.APPROVED)),
            paid=Sum('commission_amount', filter=Q(status=AffiliateReferral.ReferralStatus.PAID)),
            cancelled=Sum('commission_amount', filter=Q(status=AffiliateReferral.ReferralStatus.CANCELLED))
        )

        # Calculate pending payout requests
        pending_payouts = AffiliatePayoutRequest.objects.filter(
            affiliate=user,
            status__in=[AffiliatePayoutRequest.PayoutStatus.PENDING, AffiliatePayoutRequest.PayoutStatus.APPROVED]
        ).aggregate(total=Sum('amount'))['total'] or Decimal('0.00')

        # Available for new payout request
        approved_balance = balances['approved'] or Decimal('0.00')
        available_for_payout = approved_balance - pending_payouts
        
        return Response({
            'balances': {
                'pending': balances['pending'] or Decimal('0.00'),
                'completed': balances['completed'] or Decimal('0.00'),
                'approved': balances['approved'] or Decimal('0.00'),
                'paid': balances['paid'] or Decimal('0.00'),
                'cancelled': balances['cancelled'] or Decimal('0.00'),
            },
            'payout_info': {
                'available_for_payout': available_for_payout,
                'pending_payouts': pending_payouts,
                'can_request_payout': available_for_payout >= 50,
                'minimum_payout': 50
            }
        })


class AffiliateDashboardView(APIView):
    """
    Provide high-level affiliate statistics for the dashboard.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        # Only approved affiliates should see dashboard statistics
        if user.role != 'AFFILIATE':
            return Response(
                {'detail': 'Affiliate access required. Your application may still be under review.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        # All referrals for this affiliate
        referrals_qs = AffiliateReferral.objects.filter(
            affiliate=user
        ).select_related('order').order_by('-created_at')

        total_referrals = referrals_qs.count()

        aggregates = referrals_qs.aggregate(
            pending_commission=Sum(
                'commission_amount',
                filter=Q(status=AffiliateReferral.ReferralStatus.PENDING)
            ),
            approved_commission=Sum(
                'commission_amount',
                filter=Q(status=AffiliateReferral.ReferralStatus.APPROVED)
            ),
            paid_commission=Sum(
                'commission_amount',
                filter=Q(status=AffiliateReferral.ReferralStatus.PAID)
            ),
            total_sales_from_referrals=Sum('order__total_amount'),
        )

        # DRF will handle Decimal serialization; normalize None to 0.00 for a cleaner API
        pending_commission = aggregates['pending_commission'] or 0
        approved_commission = aggregates['approved_commission'] or 0
        paid_commission = aggregates['paid_commission'] or 0
        total_sales_from_referrals = aggregates['total_sales_from_referrals'] or 0

        # Recent referrals list (limited for dashboard)
        recent_referrals = []
        for referral in referrals_qs[:10]:
            recent_referrals.append(
                {
                    'id': referral.id,
                    'product_title': None,  # Frontend treats as optional
                    'referred_user_username': referral.referred_user.username
                    if referral.referred_user
                    else None,
                    'order_id': referral.order.id if referral.order else None,
                    'commission_amount': referral.commission_amount,
                    'status': referral.status,
                    'created_at': referral.created_at,
                }
            )

        data = {
            'affiliate_code': user.affiliate_code or '',
            'referral_link_base': '',  # Frontend can build full link if needed
            'total_referrals': total_referrals,
            'pending_commission': pending_commission,
            'approved_commission': approved_commission,
            'paid_commission': paid_commission,
            'referrals': recent_referrals,
            'total_sales_from_referrals': total_sales_from_referrals,
        }

        return Response(data)


class AffiliateReportsView(APIView):
    """
    Returns affiliate report rows and summary for the dashboard.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        if user.role != 'AFFILIATE':
            return Response(
                {'detail': 'Affiliate access required.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        range_key = request.query_params.get('range', '30d')
        now = timezone.now()

        if range_key == '7d':
            start_date = now - timedelta(days=7)
        elif range_key == '30d':
            start_date = now - timedelta(days=30)
        elif range_key == 'month':
            start_date = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        elif range_key == 'all':
            start_date = None
        else:
            start_date = now - timedelta(days=30)

        referrals_qs = AffiliateReferral.objects.filter(
            affiliate=user
        ).select_related('order').prefetch_related('order__items').order_by('-created_at')

        if start_date:
            referrals_qs = referrals_qs.filter(created_at__gte=start_date)

        ordered_items = referrals_qs.count()
        confirmed_items = referrals_qs.filter(
            status__in=[
                AffiliateReferral.ReferralStatus.COMPLETED,
                AffiliateReferral.ReferralStatus.APPROVED,
                AffiliateReferral.ReferralStatus.PAID,
            ]
        ).count()

        rows = []
        for referral in referrals_qs[:50]:
            order = referral.order
            order_total = order.total_amount if order else Decimal('0.00')
            commission_rate = Decimal('0.00')
            if order_total and order_total > 0:
                commission_rate = (referral.commission_amount / order_total).quantize(Decimal('0.0001'))

            product_title = None
            if order and hasattr(order, 'items'):
                first_item = order.items.first()
                if first_item:
                    product_title = first_item.product_title

            rows.append({
                'reference': f"REF-{referral.id}",
                'order_total': order_total,
                'commission_rate': commission_rate,
                'commission_amount': referral.commission_amount,
                'status': referral.status,
                'product_title': product_title or 'Order',
                'created_at': referral.created_at,
            })

        return Response({
            'summary': {
                'ordered_items': ordered_items,
                'confirmed_items': confirmed_items,
                'clicks': None,
                'conversion_rate': None,
            },
            'rows': rows,
        })


class AffiliateTermsView(APIView):
    """
    Get the current active affiliate terms and conditions.
    """
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        try:
            # Get the currently active terms
            terms = AffiliateTerms.objects.filter(is_active=True).first()
            if not terms:
                raise Http404("No active terms found.")
            
            serializer = AffiliateTermsSerializer(terms)
            return Response(serializer.data)
        except Exception as e:
            return Response(
                {'error': 'Failed to retrieve terms.'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class AcceptAffiliateTermsView(APIView):
    """
    Accept the current affiliate terms and conditions.
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        try:
            # Get the currently active terms
            terms = AffiliateTerms.objects.filter(is_active=True).first()
            if not terms:
                return Response(
                    {'error': 'No active terms found.'}, 
                    status=status.HTTP_404_NOT_FOUND
                )
            
            serializer = AcceptTermsSerializer(data=request.data)
            if not serializer.is_valid():
                return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
            # Check if user already accepted this version
            existing_acceptance = AffiliateTermsAcceptance.objects.filter(
                affiliate=request.user,
                terms_version=terms.version
            ).first()
            
            if existing_acceptance:
                return Response(
                    {'error': 'You have already accepted these terms.'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Create acceptance record
            acceptance = AffiliateTermsAcceptance.objects.create(
                affiliate=request.user,
                terms_version=terms.version,
                ip_address=self.get_client_ip(request),
                user_agent=request.META.get('HTTP_USER_AGENT', '')
            )
            
            acceptance_serializer = AffiliateTermsAcceptanceSerializer(acceptance)
            return Response(
                {
                    'message': 'Terms accepted successfully.',
                    'acceptance': acceptance_serializer.data
                },
                status=status.HTTP_201_CREATED
            )
            
        except Exception as e:
            return Response(
                {'error': 'Failed to accept terms.'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    def get_client_ip(self, request):
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip


class AffiliateTermsAcceptanceView(APIView):
    """
    Get the current user's terms acceptance status.
    """
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        try:
            # Get the currently active terms
            active_terms = AffiliateTerms.objects.filter(is_active=True).first()
            if not active_terms:
                return Response(
                    {'error': 'No active terms found.'}, 
                    status=status.HTTP_404_NOT_FOUND
                )
            
            # Check if user has accepted the current terms
            acceptance = AffiliateTermsAcceptance.objects.filter(
                affiliate=request.user,
                terms_version=active_terms.version
            ).first()
            
            response_data = {
                'current_terms': AffiliateTermsSerializer(active_terms).data,
                'has_accepted': acceptance is not None,
                'accepted_at': acceptance.accepted_at if acceptance else None,
                'needs_acceptance': acceptance is None
            }
            
            return Response(response_data)
            
        except Exception as e:
            return Response(
                {'error': 'Failed to check acceptance status.'}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsAdminUser])
def fraud_detection_summary(request):
    """
    Get fraud detection summary statistics for admin dashboard.
    """
    service = FraudDetectionService()
    summary = service.get_fraud_summary()
    
    return Response({
        'summary': summary,
        'recent_flags': AffiliateFraudFlag.objects.filter(
            created_at__gte=timezone.now() - timedelta(days=7)
        ).count(),
        'pending_investigation': AffiliateFraudFlag.objects.filter(
            status__in=[AffiliateFraudFlag.Status.PENDING, AffiliateFraudFlag.Status.INVESTIGATING]
        ).count(),
    })


@api_view(['POST'])
@permission_classes([IsAuthenticated, IsAdminUser])
def run_fraud_detection(request):
    """
    Manually trigger fraud detection for all affiliates or a specific affiliate.
    """
    affiliate_id = request.data.get('affiliate_id')
    
    service = FraudDetectionService()
    
    if affiliate_id:
        try:
            affiliate = User.objects.get(id=affiliate_id)
            flags_created = service.run_fraud_detection(affiliate)
            return Response({
                'message': f'Fraud detection completed for {affiliate.username}',
                'flags_created': len(flags_created),
                'affiliate': affiliate.username
            })
        except User.DoesNotExist:
            return Response(
                {'error': 'Affiliate not found'}, 
                status=status.HTTP_404_NOT_FOUND
            )
    else:
        flags_created = service.run_fraud_detection()
        return Response({
            'message': 'Fraud detection completed for all affiliates',
            'flags_created': len(flags_created)
        })


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsAdminUser])
def fraud_flags_list(request):
    """
    Get list of fraud flags with filtering and pagination.
    """
    flags = AffiliateFraudFlag.objects.select_related('affiliate', 'resolved_by')
    
    # Filtering
    status_filter = request.query_params.get('status')
    severity_filter = request.query_params.get('severity')
    flag_type_filter = request.query_params.get('flag_type')
    affiliate_filter = request.query_params.get('affiliate')
    
    if status_filter:
        flags = flags.filter(status=status_filter)
    if severity_filter:
        flags = flags.filter(severity=severity_filter)
    if flag_type_filter:
        flags = flags.filter(flag_type=flag_type_filter)
    if affiliate_filter:
        flags = flags.filter(affiliate__username__icontains=affiliate_filter)
    
    # Pagination
    paginator = Paginator(flags, 20)
    page_number = request.query_params.get('page', 1)
    
    try:
        page_obj = paginator.page(page_number)
    except (PageNotAnInteger, EmptyPage):
        page_obj = paginator.page(1)
    
    serializer = AffiliateFraudFlagSerializer(page_obj, many=True)
    
    return Response({
        'results': serializer.data,
        'count': paginator.count,
        'total_pages': paginator.num_pages,
        'current_page': page_obj.number,
        'has_next': page_obj.has_next(),
        'has_previous': page_obj.has_previous(),
    })


@api_view(['PATCH'])
@permission_classes([IsAuthenticated, IsAdminUser])
def update_fraud_flag(request, flag_id):
    """
    Update fraud flag status and add admin notes.
    """
    try:
        flag = AffiliateFraudFlag.objects.get(id=flag_id)
    except AffiliateFraudFlag.DoesNotExist:
        return Response(
            {'error': 'Fraud flag not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )
    
    # Update status
    new_status = request.data.get('status')
    if new_status and new_status in dict(AffiliateFraudFlag.Status.choices):
        flag.status = new_status
        if new_status in [AffiliateFraudFlag.Status.RESOLVED, AffiliateFraudFlag.Status.CONFIRMED, AffiliateFraudFlag.Status.FALSE_POSITIVE]:
            flag.resolved_by = request.user
            flag.resolved_at = timezone.now()
    
    # Update admin notes
    admin_notes = request.data.get('admin_notes')
    if admin_notes is not None:
        flag.admin_notes = admin_notes
    
    flag.save()
    
    serializer = AffiliateFraudFlagSerializer(flag)
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated, IsAdminUser])
def fraud_rules_list(request):
    """
    Get list of fraud detection rules.
    """
    rules = AffiliateFraudRule.objects.all()
    serializer = AffiliateFraudRuleSerializer(rules, many=True)
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([IsAuthenticated, IsAdminUser])
def create_fraud_rule(request):
    """
    Create a new fraud detection rule.
    """
    serializer = AffiliateFraudRuleSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['PATCH'])
@permission_classes([IsAuthenticated, IsAdminUser])
def update_fraud_rule(request, rule_id):
    """
    Update a fraud detection rule.
    """
    try:
        rule = AffiliateFraudRule.objects.get(id=rule_id)
    except AffiliateFraudRule.DoesNotExist:
        return Response(
            {'error': 'Fraud rule not found'}, 
            status=status.HTTP_404_NOT_FOUND
        )
    
    serializer = AffiliateFraudRuleSerializer(rule, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def payout_settings_methods(request):
    """Get user's payout methods"""
    try:
        # Use session storage for demo purposes
        # In production, this would use a database model
        user_methods = request.session.get(f'payout_methods_{request.user.id}', [])
        return Response(user_methods)
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_payout_method(request):
    """Add a new payout method"""
    try:
        # Validate required fields
        required_fields = ['type', 'display_name', 'account_details']
        for field in required_fields:
            if not request.data.get(field):
                return Response(
                    {'error': f'{field} is required'}, 
                    status=status.HTTP_400_BAD_REQUEST
                )
        
        # Create new method with UUID for guaranteed uniqueness
        new_method = {
            'id': str(uuid.uuid4()),
            'type': request.data['type'],
            'display_name': request.data['display_name'],
            'account_details': request.data['account_details'],
            'is_default': request.data.get('is_default', False),
            'status': 'active',
            'created_at': timezone.now().isoformat()
        }
        
        # Get existing methods or create empty list
        user_methods = request.session.get(f'payout_methods_{request.user.id}', [])
        
        # If this is the first method, make it default
        if not user_methods:
            new_method['is_default'] = True
        
        # If setting as default, unset others
        if new_method['is_default']:
            for method in user_methods:
                method['is_default'] = False
        
        # Add new method
        user_methods.append(new_method)
        request.session[f'payout_methods_{request.user.id}'] = user_methods
        
        return Response({
            'message': 'Payment method added successfully',
            'method': new_method
        }, status=status.HTTP_201_CREATED)
        
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def remove_payout_method(request, method_id):
    """Remove a payout method"""
    try:
        user_methods = request.session.get(f'payout_methods_{request.user.id}', [])
        
        # Find and remove the method
        method_to_remove = None
        for method in user_methods:
            if method['id'] == method_id:
                method_to_remove = method
                break
        
        if not method_to_remove:
            return Response(
                {'error': 'Payment method not found'}, 
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Allow removing the default method if it's the only one (for reset purposes)
        if method_to_remove['is_default'] and len(user_methods) == 1:
            # Clear all methods for this user
            request.session[f'payout_methods_{request.user.id}'] = []
            return Response({'message': 'All payment methods removed successfully'}, status=status.HTTP_200_OK)
        
        # Don't allow removing the default method if there are other methods
        if method_to_remove['is_default'] and len(user_methods) > 1:
            return Response(
                {'error': 'Cannot remove the default payment method. Set another method as default first.'}, 
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Remove the method
        user_methods.remove(method_to_remove)
        request.session[f'payout_methods_{request.user.id}'] = user_methods
        
        # If we removed the default method, make the first remaining method default
        if method_to_remove['is_default'] and user_methods:
            user_methods[0]['is_default'] = True
        
        return Response({'message': 'Payment method removed successfully'}, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def set_default_payout_method(request, method_id):
    """Set a payout method as default"""
    try:
        user_methods = request.session.get(f'payout_methods_{request.user.id}', [])
        
        # Find the method to set as default
        method_to_set = None
        for method in user_methods:
            if method['id'] == method_id:
                method_to_set = method
                break
        
        if not method_to_set:
            return Response(
                {'error': 'Payment method not found'}, 
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Set all methods as non-default first
        for method in user_methods:
            method['is_default'] = False
        
        # Set the selected method as default
        method_to_set['is_default'] = True
        
        # Save back to session
        request.session[f'payout_methods_{request.user.id}'] = user_methods
        
        return Response({'message': 'Default payment method updated successfully'}, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
