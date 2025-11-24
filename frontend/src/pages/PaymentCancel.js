import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { XCircle, ArrowLeft, CreditCard } from 'lucide-react';

function PaymentCancel() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-xl" data-testid="payment-cancel-page">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <XCircle className="h-16 w-16 text-orange-500" />
          </div>
          <CardTitle className="text-2xl">支付已取消</CardTitle>
          <CardDescription>
            您已取消了这次支付，没有从您的账户中扣费
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 text-center">
            <p className="text-sm text-orange-800">
              如果您在支付过程中遇到问题，请随时联系我们的客服团队
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Button
              onClick={() => navigate('/pricing')}
              className="w-full"
              data-testid="return-to-pricing-button"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              重新选择
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate('/')}
              className="w-full"
              data-testid="return-home-button"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              返回首页
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default PaymentCancel;