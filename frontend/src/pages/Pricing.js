import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Check, ArrowLeft, Sparkles } from 'lucide-react';
import axios from 'axios';
import { useToast } from '@/hooks/use-toast';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function Pricing() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState({});

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    try {
      const response = await axios.get(`${API}/payment/packages`);
      setPackages(response.data);
    } catch (error) {
      console.error('Failed to fetch packages:', error);
    }
  };

  const handlePurchase = async (packageId) => {
    if (!user) {
      toast({
        title: '请先登录',
        description: '购买套餐需要登录账户',
        variant: 'destructive'
      });
      navigate('/login');
      return;
    }

    setLoading({ ...loading, [packageId]: true });

    try {
      const response = await axios.post(
        `${API}/payment/create-checkout?package_id=${packageId}`,
        {},
        { withCredentials: true }
      );

      // Redirect to Stripe checkout
      window.location.href = response.data.url;
    } catch (error) {
      toast({
        title: '创建支付失败',
        description: error.response?.data?.detail || '请稍后重试',
        variant: 'destructive'
      });
      setLoading({ ...loading, [packageId]: false });
    }
  };

  const getPackageFeatures = (pkg) => {
    if (pkg.id === 'monthly') {
      return [
        '无限次起名',
        '每次获得10个精选名字',
        '详细的八字五行分析',
        '支持中英文起名',
        '30天有效期',
        '优先客服支持'
      ];
    }
    return [
      `${pkg.credits}次起名机会`,
      '每次获得10个精选名字',
      '详细的八字五行分析',
      '支持中英文起名',
      '永久有效',
      '专业命理解释'
    ];
  };

  const isPopular = (pkg) => pkg.id === 'package_20';

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <Link to="/" className="flex items-center gap-2 text-purple-600 hover:text-purple-700">
            <ArrowLeft className="h-5 w-5" />
            <span>返回首页</span>
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Title */}
          <div className="text-center space-y-4">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900">
              选择适合您的
              <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                {' '}付费套餐
              </span>
            </h1>
            <p className="text-lg text-gray-600">
              解锁更多精选名字，获得专业的八字分析
            </p>
          </div>

          {/* Pricing Cards */}
          <div className="grid md:grid-cols-3 gap-6" data-testid="pricing-packages">
            {packages.map((pkg) => (
              <Card
                key={pkg.id}
                className={`relative shadow-xl ${
                  isPopular(pkg)
                    ? 'border-2 border-purple-500 shadow-purple-200'
                    : 'border-2'
                }`}
                data-testid={`package-${pkg.id}`}
              >
                {isPopular(pkg) && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <Badge className="bg-purple-600 text-white px-4 py-1">
                      最受欢迎
                    </Badge>
                  </div>
                )}
                <CardHeader className="text-center pb-8 pt-8">
                  <CardTitle className="text-2xl mb-2">{pkg.name}</CardTitle>
                  <div className="mt-4">
                    <span className="text-4xl font-bold">
                      ${pkg.price.toFixed(2)}
                    </span>
                    <span className="text-gray-600 ml-2">{pkg.currency.toUpperCase()}</span>
                  </div>
                  <CardDescription className="mt-2">
                    {pkg.duration_days
                      ? `${pkg.duration_days}天有效`
                      : '一次性购买'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    {getPackageFeatures(pkg).map((feature, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <Check className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                        <span className="text-sm text-gray-700">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter>
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={() => handlePurchase(pkg.id)}
                    disabled={loading[pkg.id]}
                    variant={isPopular(pkg) ? 'default' : 'outline'}
                    data-testid={`purchase-${pkg.id}-button`}
                  >
                    {loading[pkg.id] ? (
                      '处理中...'
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 mr-2" />
                        立即购买
                      </>
                    )}
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>

          {/* Features */}
          <div className="mt-12 text-center space-y-4">
            <h2 className="text-2xl font-bold text-gray-900">为什么选择我们？</h2>
            <div className="grid md:grid-cols-3 gap-6 mt-6">
              <Card>
                <CardContent className="pt-6 text-center">
                  <div className="text-4xl mb-2">🎯</div>
                  <h3 className="font-semibold mb-2">专业精准</h3>
                  <p className="text-sm text-gray-600">
                    结合传统八字命理与AI技术，提供精准的起名建议
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6 text-center">
                  <div className="text-4xl mb-2">⚡</div>
                  <h3 className="font-semibold mb-2">快速便捷</h3>
                  <p className="text-sm text-gray-600">
                    几秒钟即可生成多个精选名字，节省大量时间
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6 text-center">
                  <div className="text-4xl mb-2">🔒</div>
                  <h3 className="font-semibold mb-2">安全可靠</h3>
                  <p className="text-sm text-gray-600">
                    数据加密存储，保护您的隐私信息
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* CTA */}
          {!user && (
            <div className="text-center mt-8">
              <p className="text-gray-600 mb-4">
                还没有账户？注册后即可购买
              </p>
              <Button onClick={() => navigate('/register')} size="lg">
                立即注册
              </Button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default Pricing;