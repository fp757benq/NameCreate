import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, Loader2, Sparkles, Home } from 'lucide-react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function PaymentSuccess() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, checkAuth } = useAuth();
  const [status, setStatus] = useState('checking'); // checking, success, failed
  const [attempts, setAttempts] = useState(0);
  const sessionId = searchParams.get('session_id');

  useEffect(() => {
    if (sessionId && user) {
      checkPaymentStatus();
    } else if (!user) {
      navigate('/login');
    } else if (!sessionId) {
      navigate('/');
    }
  }, [sessionId, user]);

  const checkPaymentStatus = async () => {
    if (attempts >= 5) {
      setStatus('failed');
      return;
    }

    try {
      const response = await axios.get(`${API}/payment/status/${sessionId}`, {
        withCredentials: true
      });

      if (response.data.payment_status === 'completed') {
        setStatus('success');
        // Refresh user data
        await checkAuth();
      } else if (response.data.payment_status === 'expired' || response.data.payment_status === 'failed') {
        setStatus('failed');
      } else {
        // Still pending, try again after 2 seconds
        setTimeout(() => {
          setAttempts(attempts + 1);
          checkPaymentStatus();
        }, 2000);
      }
    } catch (error) {
      console.error('Failed to check payment status:', error);
      setTimeout(() => {
        setAttempts(attempts + 1);
        checkPaymentStatus();
      }, 2000);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-xl" data-testid="payment-success-page">
        <CardHeader className="text-center">
          {status === 'checking' && (
            <>
              <div className="flex justify-center mb-4">
                <Loader2 className="h-16 w-16 text-purple-600 animate-spin" />
              </div>
              <CardTitle className="text-2xl">正在确认支付...</CardTitle>
              <CardDescription>请稍候，正在处理您的订单</CardDescription>
            </>
          )}
          {status === 'success' && (
            <>
              <div className="flex justify-center mb-4">
                <CheckCircle2 className="h-16 w-16 text-green-600" />
              </div>
              <CardTitle className="text-2xl text-green-600">支付成功！</CardTitle>
              <CardDescription>您的套餐已激活，现在可以开始使用了</CardDescription>
            </>
          )}
          {status === 'failed' && (
            <>
              <div className="flex justify-center mb-4">
                <div className="h-16 w-16 rounded-full bg-red-100 flex items-center justify-center">
                  <span className="text-4xl">❌</span>
                </div>
              </div>
              <CardTitle className="text-2xl text-red-600">支付失败</CardTitle>
              <CardDescription>支付验证失败，请联系客服或重试</CardDescription>
            </>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {status === 'success' && (
            <>
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                <p className="text-sm text-green-800">
                  🎉 感谢您的支持！现在您可以享受全方位的起名服务
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Button
                  onClick={() => navigate('/')}
                  className="w-full"
                  data-testid="start-naming-button"
                >
                  <Sparkles className="h-4 w-4 mr-2" />
                  开始起名
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate('/dashboard')}
                  className="w-full"
                  data-testid="view-dashboard-button"
                >
                  <Home className="h-4 w-4 mr-2" />
                  查看个人中心
                </Button>
              </div>
            </>
          )}
          {status === 'failed' && (
            <div className="space-y-4">
              <Button
                onClick={() => navigate('/pricing')}
                className="w-full"
                data-testid="retry-payment-button"
              >
                重试支付
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('/')}
                className="w-full"
              >
                返回首页
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default PaymentSuccess;