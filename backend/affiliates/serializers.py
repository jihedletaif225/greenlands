from rest_framework import serializers
from .models import (
    AffiliateApplication,
    AffiliatePayoutRequest, AffiliateTerms, AffiliateTermsAcceptance, 
    AffiliateFraudFlag, AffiliateFraudRule
)
from django.utils import timezone

class AffiliateApplicationSerializer(serializers.ModelSerializer):
    class Meta:
        model = AffiliateApplication
        fields = [
            'id', 'user', 'website_urls', 'traffic_source', 'content_type',
            'phone_number', 'payee_name', 'status', 'applied_at', 'reviewed_at', 
            'reviewed_by', 'rejection_reason', 'notes'
        ]
        read_only_fields = [
            'id', 'user', 'status', 'applied_at', 'reviewed_at', 
            'reviewed_by', 'rejection_reason', 'notes'
        ]

    def validate_website_urls(self, value):
        if not value or len(value) == 0:
            raise serializers.ValidationError("At least one website URL is required.")
        
        # Validate each URL
        for url in value:
            if not url.strip():
                raise serializers.ValidationError("Empty URLs are not allowed.")
            if not (url.startswith('http://') or url.startswith('https://')):
                raise serializers.ValidationError(f"Invalid URL format: {url}")
        
        return value

    def create(self, validated_data):
        # Set the user from the request context
        validated_data['user'] = self.context['request'].user
        return super().create(validated_data)


class AffiliatePayoutRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = AffiliatePayoutRequest
        fields = ['id', 'affiliate', 'amount', 'payment_method', 'payment_details', 'status', 'notes', 'created_at', 'updated_at']
        read_only_fields = ['id', 'affiliate', 'status', 'created_at', 'updated_at']

    def validate_amount(self, value):
        if value < 50:
            raise serializers.ValidationError("Minimum payout amount is $50.")
        return value

    def validate_payment_details(self, value):
        if not value or value.strip() == '':
            raise serializers.ValidationError("Payment details are required.")
        return value

    def create(self, validated_data):
        # Set the affiliate to the current user
        validated_data['affiliate'] = self.context['request'].user
        return super().create(validated_data)


class AffiliatePayoutRequestListSerializer(serializers.ModelSerializer):
    affiliate_username = serializers.CharField(source='affiliate.username', read_only=True)
    payment_method_display = serializers.CharField(source='get_payment_method_display', read_only=True)
    
    class Meta:
        model = AffiliatePayoutRequest
        fields = ['id', 'affiliate_username', 'amount', 'payment_method', 'payment_method_display', 'payment_details', 'status', 'notes', 'created_at', 'updated_at']
        read_only_fields = ['id', 'affiliate_username', 'amount', 'payment_method', 'payment_method_display', 'payment_details', 'status', 'notes', 'created_at', 'updated_at']


class AffiliateTermsSerializer(serializers.ModelSerializer):
    class Meta:
        model = AffiliateTerms
        fields = ['id', 'version', 'title', 'content', 'is_active', 'effective_date', 'created_at']
        read_only_fields = ['created_at']


class AffiliateTermsAcceptanceSerializer(serializers.ModelSerializer):
    affiliate = serializers.ReadOnlyField(source='affiliate.username')
    terms_title = serializers.ReadOnlyField(source='terms_version')
    
    class Meta:
        model = AffiliateTermsAcceptance
        fields = ['id', 'affiliate', 'terms_version', 'terms_title', 'accepted_at', 'ip_address']
        read_only_fields = ['affiliate', 'accepted_at', 'ip_address']


class AcceptTermsSerializer(serializers.Serializer):
    terms_version = serializers.CharField(max_length=50)
    accepted = serializers.BooleanField()
    
    def validate_accepted(self, value):
        if not value:
            raise serializers.ValidationError("You must accept the terms to continue.")
        return value


class AffiliateFraudFlagSerializer(serializers.ModelSerializer):
    affiliate_username = serializers.CharField(source='affiliate.username', read_only=True)
    affiliate_email = serializers.CharField(source='affiliate.email', read_only=True)
    resolved_by_username = serializers.CharField(source='resolved_by.username', read_only=True)
    flag_type_display = serializers.CharField(source='get_flag_type_display', read_only=True)
    severity_display = serializers.CharField(source='get_severity_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    days_since_created = serializers.SerializerMethodField()
    
    class Meta:
        model = AffiliateFraudFlag
        fields = [
            'id', 'affiliate', 'affiliate_username', 'affiliate_email',
            'flag_type', 'flag_type_display', 'severity', 'severity_display',
            'status', 'status_display', 'description', 'evidence',
            'ip_address', 'user_agent', 'admin_notes', 'created_at',
            'updated_at', 'resolved_at', 'resolved_by', 'resolved_by_username',
            'days_since_created'
        ]
        read_only_fields = [
            'affiliate', 'flag_type', 'severity', 'description', 'evidence',
            'ip_address', 'user_agent', 'created_at', 'updated_at'
        ]
    
    def get_days_since_created(self, obj):
        if obj.created_at:
            return (timezone.now() - obj.created_at).days
        return None


class AffiliateFraudRuleSerializer(serializers.ModelSerializer):
    rule_type_display = serializers.CharField(source='get_rule_type_display', read_only=True)
    severity_display = serializers.CharField(source='get_severity_display', read_only=True)
    
    class Meta:
        model = AffiliateFraudRule
        fields = [
            'id', 'name', 'rule_type', 'rule_type_display', 'description',
            'is_active', 'parameters', 'severity', 'severity_display',
            'created_at', 'updated_at'
        ]