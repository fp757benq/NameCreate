import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, Calendar, User, LogOut } from 'lucide-react';
import axios from 'axios';
import { useToast } from '@/hooks/use-toast';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function Home() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  
  // 從localStorage或navigation state恢復數據
  const [surname, setSurname] = useState(() => {
    const saved = localStorage.getItem('lastFormData');
    if (saved) {
      const data = JSON.parse(saved);
      return data.surname || '';
    }
    return location.state?.formData?.surname || '';
  });
  
  const [gender, setGender] = useState(() => {
    const saved = localStorage.getItem('lastFormData');
    if (saved) {
      const data = JSON.parse(saved);
      return data.gender || 'male';
    }
    return location.state?.formData?.gender || 'male';
  });
  
  const [nameLength, setNameLength] = useState(() => {
    const saved = localStorage.getItem('lastFormData');
    if (saved) {
      const data = JSON.parse(saved);
      return data.nameLength || '2';
    }
    return location.state?.formData?.nameLength || '2';
  });
  
  const [birthday, setBirthday] = useState(() => {
    const saved = localStorage.getItem('lastFormData');
    if (saved) {
      const data = JSON.parse(saved);
      return data.birthday || '';
    }
    return location.state?.formData?.birthday || '';
  });
  
  const [birthTime, setBirthTime] = useState(() => {
    const saved = localStorage.getItem('lastFormData');
    if (saved) {
      const data = JSON.parse(saved);
      return data.birthTime || '12:00';
    }
    return location.state?.formData?.birthTime || '12:00';
  });
  
  const [calendarType, setCalendarType] = useState(() => {
    const saved = localStorage.getItem('lastFormData');
    if (saved) {
      const data = JSON.parse(saved);
      return data.calendarType || 'solar';
    }
    return location.state?.formData?.calendarType || 'solar';
  });
  
  const [nameType, setNameType] = useState(() => {
    const saved = localStorage.getItem('lastFormData');
    if (saved) {
      const data = JSON.parse(saved);
      return data.nameType || 'chinese';
    }
    return location.state?.formData?.nameType || 'chinese';
  });

  // 當組件掛載時，檢查並恢復localStorage數據
  useEffect(() => {
    const saved = localStorage.getItem('lastFormData');
    if (saved) {
      try {
        const data = JSON.parse(saved);
        console.log('恢復表單數據:', data);
        if (data.surname) setSurname(data.surname);
        if (data.gender) setGender(data.gender);
        if (data.nameLength) setNameLength(data.nameLength);
        if (data.birthday) setBirthday(data.birthday);
        if (data.birthTime) setBirthTime(data.birthTime);
        if (data.calendarType) setCalendarType(data.calendarType);
        if (data.nameType) setNameType(data.nameType);
      } catch (e) {
        console.error('解析localStorage數據失敗:', e);
      }
    }
  }, []);
  
  // 當nameType改變時，檢查姓氏格式並給予提示
  useEffect(() => {
    if (surname) {
      const englishRegex = /^[a-zA-Z\s]+$/;
      const chineseRegex = /[\u4e00-\u9fa5]/;
      
      if (nameType === 'english' && !englishRegex.test(surname)) {
        // 切換到英文名，但姓氏不是英文
        toast({
          title: '提示',
          description: '已切換到英文名，請輸入英文姓氏',
          variant: 'default'
        });
      } else if (nameType === 'chinese' && !chineseRegex.test(surname)) {
        // 切換到中文名，但姓氏不是中文
        toast({
          title: '提示',
          description: '已切換到中文名，請輸入中文姓氏',
          variant: 'default'
        });
      }
    }
  }, [nameType]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!surname) {
      toast({
        title: '錯誤',
        description: '請輸入姓氏',
        variant: 'destructive'
      });
      return;
    }
    
    // 驗證英文名時必須輸入英文姓氏
    if (nameType === 'english') {
      const englishRegex = /^[a-zA-Z\s]+$/;
      if (!englishRegex.test(surname)) {
        toast({
          title: '錯誤',
          description: '請填入英文姓氏',
          variant: 'destructive'
        });
        return;
      }
    }
    
    // 驗證中文名時必須輸入中文姓氏
    if (nameType === 'chinese') {
      const chineseRegex = /[\u4e00-\u9fa5]/;
      if (!chineseRegex.test(surname)) {
        toast({
          title: '錯誤',
          description: '請填入中文姓氏',
          variant: 'destructive'
        });
        return;
      }
    }
    
    if (!birthday) {
      toast({
        title: '錯誤',
        description: '請輸入生日',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    
    // 保存表單數據到localStorage
    const formData = {
      surname,
      gender,
      nameLength,
      birthday,
      birthTime,
      calendarType,
      nameType
    };
    localStorage.setItem('lastFormData', JSON.stringify(formData));
    
    try {
      const response = await axios.post(
        `${API}/names/generate`,
        {
          surname,
          gender,
          name_length: parseInt(nameLength),
          birthday,
          birth_time: birthTime,
          calendar_type: calendarType,
          name_type: nameType
        },
        { withCredentials: true }
      );
      
      navigate('/result', { state: { result: response.data, formData } });
    } catch (error) {
      const message = error.response?.data?.detail || '生成名字失敗，請重試';
      toast({
        title: '錯誤',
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
              八字起名大師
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
                  登入
                </Button>
                <Button
                  onClick={() => navigate('/register')}
                  data-testid="register-button"
                >
                  註冊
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
              根據八字五行
              <br />
              <span className="bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                智能起名
              </span>
            </h2>
            <p className="text-lg text-gray-600">
              結合傳統命理與AI技術，為您推薦最適合的中英文名字
            </p>
          </div>

          {/* Main Card */}
          <Card className="shadow-xl border-2" data-testid="name-generation-form">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-purple-600" />
                輸入基本資訊
              </CardTitle>
              <CardDescription>
                {user ? '已登入用戶可獲得更多名字推薦' : '免費體驗一次，登入後解鎖更多功能'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Surname */}
                <div className="space-y-2">
                  <Label htmlFor="surname">
                    姓氏 <span className="text-red-500">*</span>
                    {nameType === 'english' && (
                      <span className="text-sm text-gray-500 ml-2">（請填入英文姓氏）</span>
                    )}
                    {nameType === 'chinese' && (
                      <span className="text-sm text-gray-500 ml-2">（請填入中文姓氏）</span>
                    )}
                  </Label>
                  <Input
                    id="surname"
                    type="text"
                    placeholder={nameType === 'english' ? '例如：Smith, Johnson, Lee' : '例如：王、李、張'}
                    value={surname}
                    onChange={(e) => setSurname(e.target.value)}
                    maxLength={nameType === 'english' ? 20 : 2}
                    required
                    data-testid="surname-input"
                  />
                  <p className="text-xs text-gray-500">
                    {nameType === 'english' 
                      ? '💡 請輸入英文姓氏，AI將生成完整的英文名字' 
                      : '💡 請輸入中文姓氏，AI將生成完整的中文姓名'
                    }
                  </p>
                </div>

                {/* Gender */}
                <div className="space-y-2">
                  <Label>性別</Label>
                  <Select value={gender} onValueChange={setGender}>
                    <SelectTrigger data-testid="gender-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">男性</SelectItem>
                      <SelectItem value="female">女性</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Name Length - 只在中文名時顯示 */}
                {nameType === 'chinese' && (
                  <div className="space-y-2">
                    <Label>名字字數</Label>
                    <Select value={nameLength} onValueChange={setNameLength}>
                      <SelectTrigger data-testid="name-length-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="2">2個字（姓+1字名，例如：王明）</SelectItem>
                        <SelectItem value="3">3個字（姓+2字名，例如：王志明）</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-500">
                      💡 字數包含姓氏，名字部分會根據選擇自動調整
                    </p>
                  </div>
                )}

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
                  <Label htmlFor="birthTime">出生時間</Label>
                  <Input
                    id="birthTime"
                    type="time"
                    value={birthTime}
                    onChange={(e) => setBirthTime(e.target.value)}
                    data-testid="birth-time-input"
                  />
                  <p className="text-xs text-gray-500">
                    💡 準確的時辰對八字計算很重要。如不確定，可選擇中午12:00
                  </p>
                </div>

                {/* Calendar Type */}
                <div className="space-y-2">
                  <Label>曆法類型</Label>
                  <RadioGroup value={calendarType} onValueChange={setCalendarType}>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="solar" id="solar" data-testid="calendar-solar" />
                      <Label htmlFor="solar" className="font-normal cursor-pointer">
                        陽曆（公曆）
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="lunar" id="lunar" data-testid="calendar-lunar" />
                      <Label htmlFor="lunar" className="font-normal cursor-pointer">
                        農曆（陰曆）
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                {/* Name Type */}
                <div className="space-y-2">
                  <Label>名字類型</Label>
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
                      開始起名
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
                查看付費套餐，解鎖更多名字
              </Button>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t bg-white/80 backdrop-blur-sm py-6">
        <div className="container mx-auto px-4 text-center text-gray-600">
          <p>© 2025 八字起名大師 - 傳承中華文化，智能命理起名</p>
        </div>
      </footer>
    </div>
  );
}

export default Home;
