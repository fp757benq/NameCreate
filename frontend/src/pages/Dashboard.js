import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, User, Calendar, CreditCard, Clock, Sparkles } from 'lucide-react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function Dashboard() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/login');
    } else if (user) {
      fetchHistory();
    }
  }, [user, loading, navigate]);

  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API}/names/history`, {
        withCredentials: true
      });
      setHistory(response.data);
    } catch (error) {
      console.error('Failed to fetch history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">加载中...</p>
        </div>
      </div>
    );
  }

  const getSubscriptionBadge = () => {
    if (user.subscription_type === 'monthly') {
      return <Badge className="bg-purple-600">月费会员</Badge>;
    }
    if (user.package_credits > 0) {
      return <Badge variant="secondary">剩余 {user.package_credits} 次</Badge>;
    }
    return <Badge variant="outline">免费用户</Badge>;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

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
        <div className="max-w-6xl mx-auto space-y-6">
          {/* User Info Card */}
          <Card className="shadow-xl" data-testid="user-dashboard">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {user.picture ? (
                    <img
                      src={user.picture}
                      alt={user.name}
                      className="h-16 w-16 rounded-full"
                    />
                  ) : (
                    <div className="h-16 w-16 rounded-full bg-purple-100 flex items-center justify-center">
                      <User className="h-8 w-8 text-purple-600" />
                    </div>
                  )}
                  <div>
                    <CardTitle className="text-2xl">{user.name}</CardTitle>
                    <CardDescription>{user.email}</CardDescription>
                  </div>
                </div>
                {getSubscriptionBadge()}
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="flex items-center gap-3 p-4 bg-purple-50 rounded-lg">
                  <CreditCard className="h-8 w-8 text-purple-600" />
                  <div>
                    <p className="text-sm text-gray-600">订阅类型</p>
                    <p className="font-semibold">
                      {user.subscription_type === 'monthly'
                        ? '月费会员'
                        : user.package_credits > 0
                        ? '套餐用户'
                        : '免费用户'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-4 bg-pink-50 rounded-lg">
                  <Sparkles className="h-8 w-8 text-pink-600" />
                  <div>
                    <p className="text-sm text-gray-600">剩余次数</p>
                    <p className="font-semibold">
                      {user.subscription_type === 'monthly'
                        ? '无限次'
                        : user.package_credits > 0
                        ? `${user.package_credits} 次`
                        : '0 次'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-lg">
                  <Clock className="h-8 w-8 text-blue-600" />
                  <div>
                    <p className="text-sm text-gray-600">有效期至</p>
                    <p className="font-semibold">
                      {user.subscription_expires
                        ? new Date(user.subscription_expires).toLocaleDateString('zh-CN')
                        : '无期限'}
                    </p>
                  </div>
                </div>
              </div>
              <div className="mt-4 flex gap-4">
                <Button onClick={() => navigate('/pricing')} data-testid="upgrade-subscription">
                  <CreditCard className="h-4 w-4 mr-2" />
                  升级套餐
                </Button>
                <Button variant="outline" onClick={() => navigate('/')} data-testid="generate-new-name">
                  <Sparkles className="h-4 w-4 mr-2" />
                  开始起名
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* History */}
          <Card className="shadow-xl">
            <CardHeader>
              <CardTitle>起名历史</CardTitle>
              <CardDescription>查看您过往的起名记录</CardDescription>
            </CardHeader>
            <CardContent>
              {loadingHistory ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
                </div>
              ) : history.length === 0 ? (
                <div className="text-center py-8 text-gray-600">
                  <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <p>还没有起名记录</p>
                  <Button className="mt-4" onClick={() => navigate('/')}>
                    立即开始
                  </Button>
                </div>
              ) : (
                <div className="space-y-4" data-testid="history-list">
                  {history.map((record, index) => (
                    <Card key={record.id || index} className="border">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">
                            {record.calendar_type === 'solar' ? '阳历' : '农历'}
                            {' '}{record.birthday}
                            {' - '}
                            {record.name_type === 'chinese' ? '中文名' : '英文名'}
                          </CardTitle>
                          <Badge variant={record.is_paid ? 'default' : 'secondary'}>
                            {record.is_paid ? '付费' : '免费'}
                          </Badge>
                        </div>
                        <CardDescription>
                          {formatDate(record.created_at)}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <p className="text-sm text-gray-600">
                            <strong>八字：</strong>{record.bazi}
                          </p>
                          <div className="border-t pt-2">
                            <p className="text-sm font-semibold mb-2">推荐名字：</p>
                            <div className="grid gap-2">
                              {record.names.map((name, idx) => (
                                <div key={idx} className="bg-gray-50 p-2 rounded">
                                  <p className="font-medium text-purple-600">{name.name}</p>
                                  <p className="text-xs text-gray-600 mt-1">{name.explanation}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

export default Dashboard;