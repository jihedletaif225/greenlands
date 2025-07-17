# Affiliate System Admin Guide

## Overview

The affiliate system provides comprehensive tools for managing affiliate commissions and payouts through the Django admin interface. This guide covers all the features available to administrators.

## Accessing Affiliate Management

1. **Login to Django Admin**: Navigate to `/admin/` and login with admin credentials
2. **Affiliate Referrals**: Go to "Orders" → "Affiliate Referrals"
3. **Payout Requests**: Go to "Orders" → "Affiliate Payout Requests"
4. **Affiliate Terms**: Go to "Orders" → "Affiliate Terms"
5. **Terms Acceptances**: Go to "Orders" → "Affiliate Terms Acceptances"

## Commission Management

### Commission Status Flow

1. **PENDING**: Order placed, commission calculated but not yet earned
2. **COMPLETED**: Order delivered/paid, commission earned (ready for approval)
3. **APPROVED**: Admin approved commission for payout
4. **PAID**: Commission paid out to affiliate
5. **CANCELLED**: Commission rejected or order cancelled

### Bulk Actions for Commissions

#### Approve Completed Commissions
- **Action**: "Approve selected COMPLETED referrals"
- **What it does**: Changes status from COMPLETED to APPROVED
- **When to use**: After reviewing completed orders

#### Mark as Paid
- **Action**: "Mark selected APPROVED referrals as PAID"
- **What it does**: Changes status from APPROVED to PAID
- **When to use**: After processing payout to affiliate

#### Cancel Referrals
- **Action**: "Cancel selected referrals"
- **What it does**: Changes status to CANCELLED (except PAID)
- **When to use**: For fraudulent or invalid referrals

#### Auto-approve High-Value Commissions
- **Action**: "Auto-approve high-value referrals (≥$100)"
- **What it does**: Automatically approves commissions ≥$100
- **When to use**: For trusted affiliates with high-value orders

#### Reject Low-Value Commissions
- **Action**: "Reject low-value referrals (<$5)"
- **What it does**: Rejects commissions <$5
- **When to use**: To reduce administrative overhead

### Commission Statistics Dashboard

The admin interface shows real-time statistics:
- **Total Commissions**: All commissions in the system
- **Pending Approval**: COMPLETED commissions awaiting approval
- **Approved**: Commissions approved for payout
- **Paid Out**: Commissions already paid

## Payout Management

### Payout Status Flow

1. **PENDING**: Affiliate requested payout, awaiting admin review
2. **APPROVED**: Admin approved payout request
3. **PAID**: Payout completed
4. **REJECTED**: Payout request rejected

### Bulk Actions for Payouts

#### Approve Payout Requests
- **Action**: "Approve selected PENDING payout requests"
- **What it does**: Changes status from PENDING to APPROVED
- **When to use**: After verifying payment details

#### Mark as Paid
- **Action**: "Mark selected APPROVED payouts as paid"
- **What it does**: Changes status to PAID and updates commission status
- **When to use**: After sending payment to affiliate

#### Reject Payout Requests
- **Action**: "Reject selected payout requests"
- **What it does**: Changes status to REJECTED
- **When to use**: For invalid or suspicious requests

#### Auto-approve High-Value Payouts
- **Action**: "Auto-approve high-value payouts (≥$200)"
- **What it does**: Automatically approves payouts ≥$200
- **When to use**: For trusted affiliates with large payouts

#### Reject Old Pending Requests
- **Action**: "Reject old pending payouts (>30 days)"
- **What it does**: Rejects requests older than 30 days
- **When to use**: To clean up stale requests

### Payout Statistics Dashboard

Shows real-time payout statistics:
- **Total Requested**: All payout requests
- **Pending Approval**: PENDING requests awaiting review
- **Approved**: Approved requests ready for payment
- **Paid Out**: Completed payouts

## Terms & Conditions Management

### Managing Affiliate Terms

The affiliate system includes a comprehensive terms and conditions management system:

#### Creating New Terms
1. **Navigate to**: "Orders" → "Affiliate Terms"
2. **Click**: "Add Affiliate Terms"
3. **Fill in**:
   - **Version**: e.g., "1.0", "2.1" (unique identifier)
   - **Title**: Descriptive title for the terms
   - **Content**: Full terms and conditions (HTML supported)
   - **Effective Date**: When these terms become active
   - **Is Active**: Check to make this the current active version

#### Terms Version Control
- **Only one version can be active at a time**
- **When you activate a new version, all others are automatically deactivated**
- **Previous versions remain in the database for reference**

#### Bulk Actions for Terms
- **Activate Version**: Makes selected terms the active version
- **Deactivate Version**: Removes active status from selected terms

### Tracking Terms Acceptance

#### Viewing Acceptance Records
1. **Navigate to**: "Orders" → "Affiliate Terms Acceptances"
2. **View**:
   - Which affiliates have accepted terms
   - Which version they accepted
   - When they accepted (timestamp)
   - IP address and user agent for audit trail

#### Acceptance Requirements
- **New affiliates must accept current terms before earning commissions**
- **When terms are updated, affiliates must accept the new version**
- **Acceptance is tracked with IP address and user agent for security**

### Terms Management Best Practices

#### Regular Updates
- **Review terms quarterly** for legal compliance
- **Update terms when commission rates change**
- **Notify affiliates 30 days before major changes**

#### Version Control
- **Use semantic versioning** (1.0, 1.1, 2.0)
- **Keep previous versions** for legal reference
- **Document changes** in terms content

#### Legal Compliance
- **Have terms reviewed by legal counsel**
- **Ensure compliance with local affiliate laws**
- **Include required disclaimers and limitations**

## Management Commands

### Available Commands

Run these commands from the backend directory:

```bash
# Approve all completed commissions
python manage.py manage_affiliates approve-completed

# Auto-approve high-value commissions (≥$100)
python manage.py manage_affiliates approve-high-value --min-amount 100

# Reject low-value commissions (<$5)
python manage.py manage_affiliates reject-low-value --max-amount 5

# Process all approved payouts
python manage.py manage_affiliates process-payouts

# Reject old pending requests (>30 days)
python manage.py manage_affiliates reject-old-pending --days 30

# Generate comprehensive report
python manage.py manage_affiliates generate-report

# Cleanup old records (placeholder)
python manage.py manage_affiliates cleanup

# Setup initial affiliate terms
python manage.py setup_affiliate_terms
```

### Using Dry Run

Add `--dry-run` to any command to see what would happen without making changes:

```bash
python manage.py manage_affiliates approve-completed --dry-run
```

## Best Practices

### Daily Tasks
1. **Review new commissions**: Check COMPLETED commissions for approval
2. **Process payouts**: Review and approve payout requests
3. **Monitor statistics**: Use the dashboard to track trends
4. **Check terms compliance**: Ensure affiliates have accepted current terms

### Weekly Tasks
1. **Generate reports**: Run the report command for insights
2. **Review high-value items**: Manually review large commissions/payouts
3. **Clean up**: Reject old pending requests
4. **Terms review**: Check for affiliates needing to accept updated terms

### Monthly Tasks
1. **Analyze performance**: Review affiliate performance metrics
2. **Update thresholds**: Adjust auto-approval amounts if needed
3. **Fraud review**: Check for suspicious patterns
4. **Terms updates**: Review and update terms if necessary

## Security Considerations

### Fraud Prevention
- **Review large commissions**: Manually verify high-value commissions
- **Check payment details**: Verify payout information before approval
- **Monitor patterns**: Look for unusual activity patterns
- **Use dry runs**: Test commands before applying changes
- **Track terms acceptance**: Monitor for compliance issues

### Data Integrity
- **Backup before bulk actions**: Always backup before large operations
- **Verify status changes**: Double-check status updates
- **Document decisions**: Use admin notes for important decisions
- **Audit trail**: Terms acceptance provides legal audit trail

## Troubleshooting

### Common Issues

1. **Commissions not showing as COMPLETED**
   - Check if the order status is DELIVERED or PAID
   - Verify the affiliate referral was created correctly

2. **Payout requests not appearing**
   - Check if affiliate has sufficient approved balance
   - Verify minimum payout threshold ($50)

3. **Bulk actions not working**
   - Ensure items are in the correct status
   - Check admin permissions

4. **Terms acceptance issues**
   - Verify terms are active in admin
   - Check API endpoints are working
   - Ensure affiliate has proper permissions

5. **Affiliates can't access dashboard**
   - Check if they've accepted current terms
   - Verify their role is set to AFFILIATE
   - Ensure they have proper authentication

### Getting Help

- **Check logs**: Review Django logs for errors
- **Use dry runs**: Test commands before applying
- **Review documentation**: Check this guide for procedures
- **Contact support**: For technical issues

## Advanced Features

### Custom Filters
- **Status filters**: Filter by commission/payout status
- **Date filters**: Filter by creation date
- **Amount filters**: Filter by commission/payout amount
- **Affiliate filters**: Filter by specific affiliates
- **Terms filters**: Filter by terms version and acceptance status

### Search Functionality
- **Commission search**: Search by affiliate, referred user, or order ID
- **Payout search**: Search by affiliate or payment details
- **Terms search**: Search by terms version or affiliate

### Export Options
- **CSV export**: Export data for external analysis
- **Report generation**: Generate comprehensive reports
- **Terms tracking**: Export acceptance records for legal compliance

## Future Enhancements

Planned features for future releases:
- **Email notifications**: Automatic emails for status changes and terms updates
- **Advanced fraud detection**: Automated suspicious activity detection
- **Commission tiers**: Different rates based on performance
- **Analytics dashboard**: Advanced reporting and analytics
- **API integration**: External system integrations
- **Terms automation**: Automatic terms updates and notifications 