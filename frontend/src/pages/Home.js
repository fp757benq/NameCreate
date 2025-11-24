import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Sparkles, Calendar, User, LogOut } from 'lucide-react';
import axios from 'axios';
import { useToast } from '@/hooks/use-toast';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function Home() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  
  const [birthday, setBirthday] = useState('');
  const [birthTime, setBirthTime] = useState('12:00'); // 默认中午12点
  const [calendarType, setCalendarType] = useState('solar');
  const [nameType, setNameType] = useState('chinese');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!birthday) {
      toast({
        title: '错误',
        description: '请输入生日',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(
        `${API}/names/generate`,
        {
          birthday,
          birth_time: birthTime,
          calendar_type: calendarType,
          name_type: nameType
        },
        { withCredentials: true }
      );
      
      // Navigate to result page with data
      navigate('/result', { state: { result: response.data } });
    } catch (error) {
      const message = error.response?.data?.detail || '生成名字失败，请重试';
      toast({
        title: '错误',
        description: message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-purple-600" />
            <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
              八字起名大师
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
            {user ? (
              <>
                <Button
                  variant="ghost"
                  onClick={() => navigate('/dashboard')}
                  data-testid="dashboard-button"
                >
                  <User className="h-4 w-4 mr-2" />
                  {user.name}
                </Button>
                <Button
                  variant="ghost"
                  onClick={logout}
                  data-testid="logout-button"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  登出
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  onClick={() => navigate('/login')}
                  data-testid="login-button"
                >
                  登录
                </Button>
                <Button
                  onClick={() => navigate('/register')}
                  data-testid="register-button"
                >
                  注册
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto space-y-8">
          {/* Hero Section */}
          <div className="text-center space-y-4">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900">
              根据八字五行
              <br />
              <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                智能起名
              </span>
            </h2>
            <p className="text-lg text-gray-600">
              结合传统命理与AI技术，为您推荐最适合的中英文名字
            </p>
          </div>

          {/* Main Card */}
          <Card className="shadow-xl border-2" data-testid="name-generation-form">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-purple-600" />
                输入生日信息
              </CardTitle>
              <CardDescription>
                {user ? '已登录用户可获得更多名字推荐' : '免费体验一次，登录后解锁更多功能'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Birthday Input */}
                <div className="space-y-2">
                  <Label htmlFor="birthday">生日日期</Label>
                  <Input
                    id="birthday"
                    type="date"
                    value={birthday}
                    onChange={(e) => setBirthday(e.target.value)}
                    max={new Date().toISOString().split('T')[0]}
                    min="1900-01-01"
                    data-testid="birthday-input"
                  />
                </div>

                {/* Birth Time Input */}
                <div className="space-y-2">
                  <Label htmlFor="birthTime">出生时间</Label>
                  <Input
                    id="birthTime"
                    type="time"
                    value={birthTime}
                    onChange={(e) => setBirthTime(e.target.value)}
                    data-testid="birth-time-input"
                  />
                  <p className="text-xs text-gray-500">
                    💡 准确的时辰对八字计算很重要。如不确定，可选择中午12:00
                  </p>
                </div>

                {/* Calendar Type */}
                <div className="space-y-2">
                  <Label>历法类型</Label>
                  <RadioGroup value={calendarType} onValueChange={setCalendarType}>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="solar" id="solar" data-testid="calendar-solar" />
                      <Label htmlFor="solar" className="font-normal cursor-pointer">
                        阳历（公历）
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="lunar" id="lunar" data-testid="calendar-lunar" />
                      <Label htmlFor="lunar" className="font-normal cursor-pointer">
                        农历（阴历）
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                {/* Name Type */}
                <div className="space-y-2">
                  <Label>名字类型</Label>
                  <Tabs value={nameType} onValueChange={setNameType} className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="chinese" data-testid="name-type-chinese">
                        中文名
                      </TabsTrigger>
                      <TabsTrigger value="english" data-testid="name-type-english">
                        英文名
                      </TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>

                {/* Submit Button */}
                <Button
                  type="submit"
                  className="w-full"
                  size="lg"
                  disabled={loading}
                  data-testid="generate-names-button"
                >
                  {loading ? (
                    <>
                      <span className="animate-spin mr-2">⏳</span>
                      正在生成...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 mr-2" />
                      开始起名
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Pricing Link */}
          {!user && (
            <div className="text-center">
              <Button
                variant="link"
                onClick={() => navigate('/pricing')}
                className="text-purple-600"
                data-testid="view-pricing-button"
              >
                查看付费套餐，解锁更多名字
              </Button>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t bg-white/80 backdrop-blur-sm py-6">
        <div className="container mx-auto px-4 text-center text-gray-600">
          <p>© 2025 八字起名大师 - 传承中华文化，智能命理起名</p>
        </div>
      </footer>
    </div>
  );
}

export default Home;