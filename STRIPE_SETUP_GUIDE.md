# Stripe 正式環境配置指南

## 📋 目錄
1. [註冊Stripe賬號](#註冊stripe賬號)
2. [完成賬戶驗證](#完成賬戶驗證)
3. [獲取API密鑰](#獲取api密鑰)
4. [配置應用](#配置應用)
5. [測試支付流程](#測試支付流程)
6. [常見問題](#常見問題)

---

## 1. 註冊Stripe賬號

### 步驟：

**1.1 訪問Stripe官網**
- 前往：https://stripe.com
- 點擊「Start now」或「Sign up」

**1.2 填寫註冊信息**
```
Email: 您的商業郵箱
Password: 設置安全密碼
Country: Australia（澳大利亞）
```

**1.3 驗證郵箱**
- 查收Stripe發送的驗證郵件
- 點擊鏈接完成驗證

---

## 2. 完成賬戶驗證

### 為什麼需要驗證？
Stripe要求商家完成KYC（Know Your Customer）驗證才能：
- 接收真實支付
- 提現到銀行賬戶
- 使用完整功能

### 需要準備的資料：

**個人/企業基本信息：**
- 法人姓名
- 出生日期
- 地址
- 電話號碼

**銀行信息：**
- 銀行賬號
- BSB號碼（澳洲銀行）
- 賬戶持有人姓名

**身份證明文件：**
- 護照 或
- 駕照 或
- 政府身份證

**企業文件（如果是公司）：**
- 公司註冊證明
- ABN（Australian Business Number）
- 公司章程

### 驗證步驟：

**2.1 登入Stripe Dashboard**
- https://dashboard.stripe.com

**2.2 完成賬戶設置**
- 點擊頂部提示「Complete your account setup」
- 按照指示填寫信息

**2.3 上傳身份證明**
- 拍照或掃描身份證件
- 上傳清晰的照片
- 等待審核（通常1-2個工作日）

**2.4 添加銀行賬戶**
- Settings → Business settings → Bank accounts
- 點擊「Add bank account」
- 填寫銀行信息

---

## 3. 獲取API密鑰

### 3.1 切換到Live模式

**重要：** 確保已完成賬戶驗證！

**步驟：**
1. 登入 Stripe Dashboard
2. 左側切換開關從「Test mode」切換到「Live mode」
3. 可能需要重新輸入密碼確認

### 3.2 獲取密鑰

**導航路徑：**
```
Developers → API keys
```

**您會看到兩種密鑰：**

**Publishable key（可發佈密鑰）：**
```
pk_live_xxxxxxxxxxxxxxxxxxxx
```
- ✅ 可以公開（用於前端）
- 用途：創建支付表單

**Secret key（秘密密鑰）：**
```
sk_live_xxxxxxxxxxxxxxxxxxxx
```
- ⚠️ 必須保密（僅用於後端）
- 用途：處理支付、創建訂單

### 3.3 復制密鑰

**重要安全提示：**
- ✅ Secret key只顯示一次，請立即保存
- ✅ 不要將Secret key提交到Git
- ✅ 不要在前端代碼中使用Secret key
- ✅ 定期輪換密鑰

---

## 4. 配置應用

### 4.1 配置後端

**編輯環境變量文件：**
```bash
# 在服務器上編輯
vim /app/backend/.env
```

**修改以下行：**
```bash
# 原來（測試密鑰）
STRIPE_API_KEY=sk_test_emergent

# 改為（正式密鑰）
STRIPE_API_KEY=sk_live_你的實際密鑰
```

**保存並退出：**
```bash
# vim編輯器：
# 按 Esc
# 輸入 :wq
# 按 Enter
```

### 4.2 重啟後端服務

```bash
# 重啟後端
sudo supervisorctl restart backend

# 檢查狀態
sudo supervisorctl status backend

# 查看日誌（確認啟動成功）
tail -f /var/log/supervisor/backend.err.log
```

### 4.3 前端配置（如需要）

**檢查前端是否使用Publishable key：**
```bash
# 查找前端代碼中的Stripe引用
grep -r "pk_test" /app/frontend/src/

# 如果有，需要替換為 pk_live_xxxxx
```

**目前您的應用：**
前端使用emergentintegrations庫，應該不需要手動配置Publishable key。
但建議檢查一下。

---

## 5. 測試支付流程

### 5.1 小額測試

**重要：** 使用真實信用卡測試！

**測試步驟：**
1. 訪問您的網站
2. 選擇最小的套餐（5澳幣）
3. 完成支付流程
4. 檢查：
   - ✅ Stripe Dashboard中看到交易
   - ✅ 用戶獲得相應權益
   - ✅ 數據庫記錄正確

### 5.2 檢查Webhook

**Webhook是什麼？**
當支付完成時，Stripe會通知您的服務器。

**檢查Webhook配置：**
```
Stripe Dashboard → Developers → Webhooks
```

**應該有一個Webhook端點：**
```
https://your-domain.com/api/payment/webhook/stripe
```

**監聽的事件：**
- `checkout.session.completed`
- `payment_intent.succeeded`

**如果沒有配置：**
1. 點擊「Add endpoint」
2. 輸入：`https://your-domain.com/api/payment/webhook/stripe`
3. 選擇事件：`checkout.session.completed`
4. 保存

### 5.3 驗證支付成功

**檢查項目：**
- [ ] Stripe Dashboard顯示交易
- [ ] 用戶收到確認郵件
- [ ] 用戶賬戶credits增加
- [ ] 可以使用付費功能
- [ ] 數據庫有支付記錄

---

## 6. 常見問題

### Q1: 賬戶驗證需要多久？
**答：** 通常1-2個工作日。如果超過3天，聯繫Stripe支持。

### Q2: 可以先用測試模式上線嗎？
**答：** ❌ 不可以！測試模式無法接收真實支付。
必須完成驗證並切換到Live模式。

### Q3: 如何查看交易記錄？
**答：** 
```
Stripe Dashboard → Payments
```
可以看到所有交易、退款、爭議等。

### Q4: 錢什麼時候到賬？
**答：** 
- 首次交易：7-14天
- 後續交易：通常2-7天
- 可在 Settings → Payouts 查看

### Q5: 如何處理退款？
**答：**
```
1. Stripe Dashboard → Payments
2. 找到要退款的交易
3. 點擊「Refund」
4. 輸入金額（全額或部分）
5. 確認退款
```
退款會在5-10個工作日到達客戶。

### Q6: Stripe收費多少？
**答：**
- 澳洲本地卡：1.75% + 0.30 AUD
- 國際卡：2.9% + 0.30 AUD
- 貨幣轉換：額外1%

詳情：https://stripe.com/au/pricing

### Q7: 支付失敗怎麼辦？
**答：**
常見原因：
- ❌ 卡餘額不足
- ❌ 卡被凍結
- ❌ 3D驗證失敗
- ❌ 風控攔截

建議用戶：
1. 確認卡有效且有餘額
2. 嘗試其他支付方式
3. 聯繫發卡銀行

---

## 7. 安全最佳實踐

### 保護API密鑰

**✅ 應該做：**
- 只在環境變量中存儲
- 定期輪換密鑰
- 使用不同密鑰用於開發/生產
- 限制API密鑰權限

**❌ 不要做：**
- 提交到Git
- 寫在代碼中
- 通過郵件發送
- 與他人分享

### 監控異常

**設置郵件提醒：**
```
Stripe Dashboard → Settings → Notifications
```

**建議啟用：**
- ✅ 成功支付
- ✅ 失敗支付
- ✅ 退款
- ✅ 爭議（Dispute）

---

## 8. 支持資源

### Stripe官方資源
- 📚 文檔：https://stripe.com/docs
- 💬 支持：https://support.stripe.com
- 📧 郵件：support@stripe.com

### 緊急聯繫
如果遇到支付問題：
1. 檢查Stripe Dashboard
2. 查看服務器日誌
3. 聯繫Stripe支持
4. 聯繫技術人員

---

## ✅ 配置檢查清單

上線前確認：
- [ ] Stripe賬戶已驗證
- [ ] 已切換到Live模式
- [ ] Secret key已配置到.env
- [ ] 後端服務已重啟
- [ ] Webhook已配置
- [ ] 完成小額測試
- [ ] 支付流程正常
- [ ] 退款功能測試

---

## 🎉 完成！

配置完成後，您的應用就可以接收真實支付了！

記住：
- 定期檢查Stripe Dashboard
- 及時處理客戶退款請求
- 關注異常交易提醒
- 保持API密鑰安全

祝生意興隆！💰
