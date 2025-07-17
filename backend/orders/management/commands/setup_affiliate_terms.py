from django.core.management.base import BaseCommand
from django.utils import timezone
from orders.models import AffiliateTerms


class Command(BaseCommand):
    help = 'Set up initial affiliate terms and conditions'

    def handle(self, *args, **options):
        # Check if terms already exist
        if AffiliateTerms.objects.exists():
            self.stdout.write(
                self.style.WARNING('Affiliate terms already exist. Skipping setup.')
            )
            return

        # Create initial terms
        terms_content = """
<h2>Affiliate Program Terms and Conditions</h2>

<h3>1. PROGRAM OVERVIEW</h3>
<p>This Affiliate Program allows approved affiliates to earn commissions by referring customers to our e-commerce platform. By participating in this Program, you agree to be bound by these Terms and Conditions.</p>

<h3>2. ELIGIBILITY</h3>
<ul>
<li>You must be at least 18 years old</li>
<li>You must have a valid account on our platform</li>
<li>You must provide accurate and complete information</li>
<li>We reserve the right to approve or reject any application</li>
</ul>

<h3>3. COMMISSION STRUCTURE</h3>
<h4>Commission Rate</h4>
<ul>
<li><strong>Standard Commission</strong>: 10% of the order total (excluding shipping and taxes)</li>
<li><strong>Minimum Payout</strong>: $50.00 USD</li>
<li><strong>Commission Calculation</strong>: Based on the final order value after discounts</li>
</ul>

<h4>Commission Status</h4>
<ul>
<li><strong>PENDING</strong>: Order placed, commission calculated</li>
<li><strong>COMPLETED</strong>: Order delivered/paid, commission earned</li>
<li><strong>APPROVED</strong>: Admin approved for payout</li>
<li><strong>PAID</strong>: Commission paid to affiliate</li>
<li><strong>CANCELLED</strong>: Commission rejected or order cancelled</li>
</ul>

<h3>4. PAYOUT TERMS</h3>
<h4>Payment Methods</h4>
<ul>
<li>PayPal</li>
<li>Bank Transfer</li>
<li>Post Transfer</li>
<li>Wise</li>
<li>Other (as approved)</li>
</ul>

<h4>Payment Schedule</h4>
<ul>
<li>Payouts processed within 30 days of approval</li>
<li>Minimum payout threshold: $50.00 USD</li>
<li>Payment details must be verified before processing</li>
</ul>

<h3>5. AFFILIATE RESPONSIBILITIES</h3>
<h4>Marketing Guidelines</h4>
<ul>
<li>Use only approved marketing materials</li>
<li>No false or misleading claims</li>
<li>Comply with all applicable laws and regulations</li>
<li>No spam or unsolicited marketing</li>
</ul>

<h4>Link Usage</h4>
<ul>
<li>Use only provided affiliate links</li>
<li>No link manipulation or cloaking</li>
<li>Maintain link integrity and tracking</li>
</ul>

<h3>6. PROHIBITED ACTIVITIES</h3>
<h4>Strictly Forbidden</h4>
<ul>
<li>Creating fake accounts or orders</li>
<li>Self-referrals or family member referrals</li>
<li>Click fraud or artificial traffic</li>
<li>Spam or unsolicited marketing</li>
<li>Violation of platform terms of service</li>
</ul>

<h4>Consequences</h4>
<ul>
<li>Immediate account suspension</li>
<li>Forfeiture of all pending commissions</li>
<li>Legal action if necessary</li>
</ul>

<h3>7. TERMINATION</h3>
<h4>By Affiliate</h4>
<ul>
<li>30 days written notice required</li>
<li>Outstanding commissions paid within 60 days</li>
<li>Account deactivation after payout</li>
</ul>

<h4>By Platform</h4>
<ul>
<li>Immediate termination for violations</li>
<li>30 days notice for other reasons</li>
<li>Outstanding commissions paid within 60 days</li>
</ul>

<h3>8. INTELLECTUAL PROPERTY</h3>
<h4>License</h4>
<ul>
<li>Limited license to use marketing materials</li>
<li>No ownership transfer</li>
<li>License terminates with Program participation</li>
</ul>

<h4>Restrictions</h4>
<ul>
<li>No modification of materials without permission</li>
<li>No sublicensing to third parties</li>
<li>Respect all copyright and trademark rights</li>
</ul>

<h3>9. PRIVACY AND DATA</h3>
<h4>Data Collection</h4>
<ul>
<li>We collect data necessary for Program operation</li>
<li>Data used for commission calculation and communication</li>
<li>Data protected according to our Privacy Policy</li>
</ul>

<h4>Confidentiality</h4>
<ul>
<li>Keep Program information confidential</li>
<li>No sharing of commission rates or strategies</li>
<li>Protect customer data and privacy</li>
</ul>

<h3>10. DISCLAIMERS AND LIMITATIONS</h3>
<h4>No Guarantees</h4>
<ul>
<li>No guarantee of earnings</li>
<li>Commission rates subject to change</li>
<li>Program availability not guaranteed</li>
</ul>

<h4>Limitation of Liability</h4>
<ul>
<li>Maximum liability limited to commissions earned</li>
<li>No consequential or indirect damages</li>
<li>Platform not liable for affiliate actions</li>
</ul>

<h3>11. CHANGES TO TERMS</h3>
<h4>Notification</h4>
<ul>
<li>30 days notice for material changes</li>
<li>Continued participation constitutes acceptance</li>
<li>Right to terminate if changes unacceptable</li>
</ul>

<h4>Version Control</h4>
<ul>
<li>Terms versioned and dated</li>
<li>Previous versions archived</li>
<li>Acceptance of new versions required</li>
</ul>

<h3>12. GOVERNING LAW</h3>
<h4>Jurisdiction</h4>
<ul>
<li>Terms governed by applicable law</li>
<li>Disputes resolved in appropriate courts</li>
<li>International affiliates subject to local laws</li>
</ul>

<h3>13. CONTACT INFORMATION</h3>
<h4>Program Support</h4>
<ul>
<li>Email: affiliates@greenlands.com</li>
<li>Address: GreenLands E-commerce Platform</li>
</ul>

<h4>Dispute Resolution</h4>
<ul>
<li>Informal resolution preferred</li>
<li>Mediation for unresolved disputes</li>
<li>Legal action as last resort</li>
</ul>

<h3>14. ACKNOWLEDGMENT</h3>
<p>By accepting these terms, you acknowledge that:</p>
<ul>
<li>You have read and understood all terms</li>
<li>You agree to be bound by these terms</li>
<li>You have the authority to accept these terms</li>
<li>You will comply with all requirements</li>
</ul>

<hr>
<p><strong>Version</strong>: 1.0<br>
<strong>Effective Date</strong>: {}</p>
""".format(timezone.now().strftime('%Y-%m-%d'))

        terms = AffiliateTerms.objects.create(
            version='1.0',
            title='GreenLands Affiliate Program Terms and Conditions',
            content=terms_content,
            is_active=True,
            effective_date=timezone.now().date()
        )

        self.stdout.write(
            self.style.SUCCESS(
                f'Successfully created affiliate terms v{terms.version} - "{terms.title}"'
            )
        )
        self.stdout.write(
            self.style.SUCCESS(
                f'Terms are now active and effective from {terms.effective_date}'
            )
        ) 