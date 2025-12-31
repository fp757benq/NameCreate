import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sparkles, ArrowLeft, ShoppingBag } from 'lucide-react';

function Result() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const result = location.state?.result;
  const formData = location.state?.formData;

  if (!result) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6 text-center">
            <p className="text-gray-600 mb-4">沒有找到結果</p>
            <Button onClick={() => navigate('/')}>返回首頁</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { names, is_paid, message } = result;
  
  const handleBackToHome = () => {
    // 先保存到localStorage，再導航
    if (formData) {
      localStorage.setItem('lastFormData', JSON.stringify(formData));
    }
    navigate('/');
  };
  
  const handleGenerateMore = () => {
    // 先保存到localStorage，再導航
    if (formData) {
      localStorage.setItem('lastFormData', JSON.stringify(formData));
    }
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <button 
            onClick={handleBackToHome}
            className="flex items-center gap-2 text-purple-600 hover:text-purple-700 bg-transparent border-none cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>返回首頁</span>
          </button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12">
        <div className="max-w-3xl mx-auto space-y-6">
          {/* Title */}
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold flex items-center justify-center gap-2">
              <Sparkles className="h-8 w-8 text-purple-600" />
              您的起名結果
            </h1>
            {message && (
              <p className="text-gray-600">{message}</p>
            )}
          </div>

          {/* Names Display */}
          {names && names.length > 0 ? (
            <div className="grid gap-4" data-testid="names-result-list">
              {names.map((nameObj, index) => (
                <Card key={index} className="shadow-lg border-2 hover:border-purple-300 transition-colors" data-testid={`name-result-${index}`}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-2xl text-purple-600">
                        {nameObj.name}
                      </CardTitle>
                      {!is_paid && index < 2 && (
                        <Badge variant="secondary">免費</Badge>
                      )}
                      {is_paid && (
                        <Badge className="bg-purple-600">付費用戶</Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-base leading-relaxed whitespace-pre-wrap">
                      {nameObj.explanation}
                    </CardDescription>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="text-center py-12">
              <CardContent>
                <p className="text-gray-600">{message || '暫無結果'}</p>
              </CardContent>
            </Card>
          )}

          {/* Upgrade Prompt */}
          {!is_paid && names && names.length > 0 && (
            <Card className="bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0 shadow-xl">
              <CardContent className="pt-6">
                <div className="text-center space-y-4">
                  <ShoppingBag className="h-12 w-12 mx-auto" />
                  <h3 className="text-2xl font-bold">想要更多名字選擇？</h3>
                  <p className="text-white/90">
                    購買套餐後，每次可獲得10個精選名字及詳細解釋
                  </p>
                  <Button
                    size="lg"
                    variant="secondary"
                    onClick={() => navigate('/pricing')}
                    className="bg-white text-purple-600 hover:bg-gray-100"
                    data-testid="view-pricing-from-result"
                  >
                    查看套餐價格
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Actions */}
          <div className="flex gap-4 justify-center">
            <Button
              variant="outline"
              onClick={handleGenerateMore}
              data-testid="generate-more-names"
            >
              再次起名
            </Button>
            {user && (
              <Button
                variant="outline"
                onClick={() => navigate('/dashboard')}
                data-testid="view-history"
              >
                查看歷史記錄
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default Result;
