'use client';

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, DollarSign, Users, BarChart2, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function AffiliateJoinPage() {
    return (
        <div className="container mx-auto px-4 py-12 max-w-4xl">
            <div className="text-center space-y-8">
                <div className="space-y-4">
                    <h1 className="text-4xl font-bold text-gray-800">Join Our Affiliate Program</h1>
                    <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                        Start earning commissions by promoting our products. Join thousands of successful affiliates!
                    </p>
                </div>

                {/* Benefits Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
                    <Card className="text-center p-6">
                        <div className="text-3xl mb-4">💰</div>
                        <h3 className="text-lg font-semibold mb-2">Earn Up to 15%</h3>
                        <p className="text-gray-600">Commission on every sale you refer</p>
                    </Card>
                    <Card className="text-center p-6">
                        <div className="text-3xl mb-4">🚀</div>
                        <h3 className="text-lg font-semibold mb-2">Easy to Start</h3>
                        <p className="text-gray-600">Get your unique referral link instantly</p>
                    </Card>
                    <Card className="text-center p-6">
                        <div className="text-3xl mb-4">📊</div>
                        <h3 className="text-lg font-semibold mb-2">Track Performance</h3>
                        <p className="text-gray-600">Real-time analytics and reporting</p>
                    </Card>
                </div>

                {/* How It Works */}
                <Card className="max-w-4xl mx-auto">
                    <CardHeader>
                        <CardTitle className="text-center">How It Works</CardTitle>
                        <CardDescription className="text-center">
                            Get started in just 3 simple steps
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="text-center space-y-3">
                                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                                    <span className="text-blue-600 font-bold">1</span>
                                </div>
                                <h3 className="font-semibold">Sign Up</h3>
                                <p className="text-sm text-gray-600">Create your affiliate account</p>
                            </div>
                            <div className="text-center space-y-3">
                                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                                    <span className="text-brand-primary font-bold">2</span>
                                </div>
                                <h3 className="font-semibold">Get Your Link</h3>
                                <p className="text-sm text-gray-600">Receive your unique referral link</p>
                            </div>
                            <div className="text-center space-y-3">
                                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto">
                                    <span className="text-purple-600 font-bold">3</span>
                                </div>
                                <h3 className="font-semibold">Start Earning</h3>
                                <p className="text-sm text-gray-600">Share your link and earn commissions</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Features */}
                <Card className="max-w-4xl mx-auto">
                    <CardHeader>
                        <CardTitle className="text-center">Program Features</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-4">
                                <div className="flex items-center gap-3">
                                    <CheckCircle className="h-5 w-5 text-brand-primary" />
                                    <span>Instant approval process</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <CheckCircle className="h-5 w-5 text-brand-primary" />
                                    <span>Real-time commission tracking</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <CheckCircle className="h-5 w-5 text-brand-primary" />
                                    <span>Multiple payment methods</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <CheckCircle className="h-5 w-5 text-brand-primary" />
                                    <span>Marketing materials provided</span>
                                </div>
                            </div>
                            <div className="space-y-4">
                                <div className="flex items-center gap-3">
                                    <CheckCircle className="h-5 w-5 text-brand-primary" />
                                    <span>Detailed analytics dashboard</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <CheckCircle className="h-5 w-5 text-brand-primary" />
                                    <span>24/7 support available</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <CheckCircle className="h-5 w-5 text-brand-primary" />
                                    <span>No monthly fees</span>
                                </div>
                                <div className="flex items-center gap-3">
                                    <CheckCircle className="h-5 w-5 text-brand-primary" />
                                    <span>Competitive commission rates</span>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* CTA Section */}
                <div className="space-y-4">
                    <Alert className="max-w-2xl mx-auto">
                        <DollarSign className="h-4 w-4" />
                        <AlertDescription>
                            <strong>Special Offer:</strong> New affiliates get a 20% bonus on their first month's earnings!
                        </AlertDescription>
                    </Alert>
                    
                    <div className="space-y-4">
                        <Button size="lg" asChild>
                            <Link href="/sign-up?next=/account/affiliate">
                                Join Affiliate Program
                                <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                        </Button>
                        <p className="text-sm text-gray-500">
                            Already have an account?{' '}
                            <Link href="/sign-in?next=/account/affiliate" className="text-blue-600 hover:underline">
                                Sign in to your affiliate dashboard
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
} 
