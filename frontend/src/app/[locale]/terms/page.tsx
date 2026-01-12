import { Metadata } from 'next';
import { Separator } from '@/components/ui/separator'

export const metadata: Metadata = {
  title: 'Terms and Conditions',
};

export const revalidate = 3600 // ISR: Cache for 1 hour

export default function TermsPage() {
  return (
    <div className="bg-background text-foreground min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto bg-card p-8 rounded-lg shadow-md border border-border">
          <h1 className="text-4xl font-bold mb-6 text-center">Terms of Use</h1>
          <div className="space-y-6 text-muted-foreground">
            <section>
              <h2 className="text-2xl font-semibold mb-3 text-foreground">1. Introduction</h2>
              <p>
                Welcome to our platform. By creating an account and using our services, you agree to be bound by these Terms of Use and our Privacy Policy. If you do not agree with any part of these terms, you must not use our services.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3 text-foreground">2. User Accounts</h2>
              <p>
                To access most features of the service, you must register for an account. When you register, you agree to provide accurate, current, and complete information. You are responsible for safeguarding your password and for all activities that occur under your account.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3 text-foreground">3. User Conduct</h2>
              <p>
                You agree not to use the service for any purpose that is illegal or prohibited by these terms. You are responsible for all of your activity in connection with the services and you shall abide by all applicable local, state, national, and international laws and regulations.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3 text-foreground">4. Termination</h2>
              <p>
                We may terminate or suspend your account immediately, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Terms. Upon termination, your right to use the service will immediately cease.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-3 text-foreground">5. Changes to Terms</h2>
              <p>
                We reserve the right, at our sole discretion, to modify or replace these Terms at any time. We will provide notice of any changes by posting the new Terms of Use on this page. Your continued use of the service after any such changes constitutes your acceptance of the new Terms.
              </p>
              <p className="mt-4 italic">
                This is a placeholder document. Please replace this with your official Terms of Use.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>

  );
}