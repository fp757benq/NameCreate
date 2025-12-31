from fastapi import APIRouter, HTTPException, Depends, Request
from datetime import datetime, timezone
from typing import Optional
import os
import cnlunar
from emergentintegrations.llm.chat import LlmChat, UserMessage
from models import NameRequest, NameResponse, NameResult, NameHistory, IPUsage, User
from auth import get_current_user
from database import get_db
import json

bazi_router = APIRouter()

# 天干地支五行对应表
TIANGAN_WUXING = {
    '甲': '木', '乙': '木',
    '丙': '火', '丁': '火',
    '戊': '土', '己': '土',
    '庚': '金', '辛': '金',
    '壬': '水', '癸': '水'
}

DIZHI_WUXING = {
    '子': '水', '丑': '土', '寅': '木', '卯': '木',
    '辰': '土', '巳': '火', '午': '火', '未': '土',
    '申': '金', '酉': '金', '戌': '土', '亥': '水'
}

def solar_to_bazi(year: int, month: int, day: int, hour: int = 12) -> dict:
    """阳历转八字"""
    try:
        lunar = cnlunar.Lunar(datetime(year, month, day, hour), godType='8char')
        
        # 获取八字
        year_gan = lunar.year8Char[0]
        year_zhi = lunar.year8Char[1]
        month_gan = lunar.month8Char[0]
        month_zhi = lunar.month8Char[1]
        day_gan = lunar.day8Char[0]
        day_zhi = lunar.day8Char[1]
        hour_gan = lunar.twohour8Char[0]
        hour_zhi = lunar.twohour8Char[1]
        
        # 计算五行
        wuxing_count = {'金': 0, '木': 0, '水': 0, '火': 0, '土': 0}
        
        for gan in [year_gan, month_gan, day_gan, hour_gan]:
            wuxing_count[TIANGAN_WUXING.get(gan, '土')] += 1
        
        for zhi in [year_zhi, month_zhi, day_zhi, hour_zhi]:
            wuxing_count[DIZHI_WUXING.get(zhi, '土')] += 1
        
        # 找出缺少和过多的五行
        lacking = [w for w, c in wuxing_count.items() if c == 0]
        strong = [w for w, c in wuxing_count.items() if c >= 3]
        
        bazi_str = f"{year_gan}{year_zhi} {month_gan}{month_zhi} {day_gan}{day_zhi} {hour_gan}{hour_zhi}"
        
        return {
            "bazi": bazi_str,
            "year_pillar": f"{year_gan}{year_zhi}",
            "month_pillar": f"{month_gan}{month_zhi}",
            "day_pillar": f"{day_gan}{day_zhi}",
            "hour_pillar": f"{hour_gan}{hour_zhi}",
            "wuxing_count": wuxing_count,
            "lacking": lacking,
            "strong": strong,
            "day_master": day_gan
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"日期转换失败: {str(e)}")

def lunar_to_bazi(year: int, month: int, day: int, hour: int = 12, is_leap: bool = False) -> dict:
    """农历转八字"""
    try:
        # 农历转阳历
        lunar = cnlunar.Lunar(datetime(year, 1, 1), godType='8char')
        solar_date = cnlunar.lunarToSolar(year, month, day, is_leap)
        
        return solar_to_bazi(solar_date.year, solar_date.month, solar_date.day, hour)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"农历转换失败: {str(e)}")

async def generate_names_with_ai(bazi_info: dict, name_type: str, surname: str, gender: str, name_length: int, count: int = 2) -> list:
    """使用Claude AI生成符合八字的名字"""
    api_key = os.getenv("EMERGENT_LLM_KEY")
    
    gender_text = "男性" if gender == "male" else "女性"
    
    # 构建提示词
    if name_type == "chinese":
        # 修正字數邏輯：
        # name_length=2 表示姓+1字名（例如：王明）
        # name_length=3 表示姓+2字名（例如：王志明）
        actual_name_chars = name_length - 1  # 實際名字字數
        length_text = f"{actual_name_chars}個字"
        
        system_message = f"""你是一位專業的八字命理起名大師。你的任務是根據八字五行來推薦合適的中文名字。

起名原則：
1. 如果五行缺少某個元素，應在名字中補足
2. 如果某個五行過強，應選擇能夠洩或克的元素
3. 名字應該含義美好、易讀易記
4. 漢字的五行屬性需要符合命理需求
5. 考慮性別特徵，男性名字應陽剛，女性名字應柔美
6. 名字要與姓氏搭配和諧
7. **名字部分必須為{length_text}（不包括姓氏）**
8. **請返回完整的姓名（姓+名），例如：王明、李志明**

請以JSON格式回覆，格式為：
[
  {{"name": "完整姓名1（含姓氏）", "explanation": "詳細解釋為什麼這個名字適合這個八字"}},
  {{"name": "完整姓名2（含姓氏）", "explanation": "詳細解釋..."}}
]"""
        
        user_prompt = f"""請根據以下八字信息推薦{count}個合適的中文名字：

姓氏：{surname}
性別：{gender_text}
名字字數要求：{length_text}（不包括姓氏）

**重要：請返回完整的姓名（{surname}+{length_text}），總共{name_length}個字**
**例如：如果是1個字的名，返回{surname}明；如果是2個字的名，返回{surname}志明**

完整八字：{bazi_info['bazi']}
年柱：{bazi_info['year_pillar']}
月柱：{bazi_info['month_pillar']}
日柱：{bazi_info['day_pillar']}
時柱：{bazi_info['hour_pillar']}

日主：{bazi_info['day_master']}
五行統計：{json.dumps(bazi_info['wuxing_count'], ensure_ascii=False)}
缺少的五行：{', '.join(bazi_info['lacking']) if bazi_info['lacking'] else '無'}
過強的五行：{', '.join(bazi_info['strong']) if bazi_info['strong'] else '無'}

請直接返回JSON數組，不要其他文字。名字必須包含姓氏{surname}，且名字部分為{length_text}。"""
    else:  # English names
        system_message = """你是一位專業的八字命理起名大師，擅長根據中國五行理論來推薦英文名字。

起名原則：
1. 英文名字的筆劃數應符合五行數理（包含姓氏和名字的總筆劃）
2. 名字的含義應與需要補足的五行相關（例如：缺水選擇與海洋、流動相關的名字）
3. 名字應該好聽、易記、常用
4. 筆劃數符合命理吉數
5. 考慮性別特徵，男性名字應陽剛，女性名字應柔美
6. **姓氏筆劃也要計入五行數理計算**
7. **請返回完整的英文姓名，格式為：First Name + Last Name（名在前，姓在後）**
8. **例如：Michael Smith, Emma Johnson（而非 Smith Michael）**

五行與筆劃數的關係：
- 木：3, 8, 13, 18, 23筆
- 火：2, 7, 12, 17, 22筆
- 土：5, 10, 15, 20, 25筆
- 金：4, 9, 14, 19, 24筆
- 水：1, 6, 11, 16, 21筆

請以JSON格式回覆，格式為：
[
  {"name": "FirstName LastName（名+姓）", "explanation": "詳細解釋為什麼這個名字適合這個八字，包括名字和姓氏的總筆劃數、五行分析"},
  {"name": "FirstName LastName（名+姓）", "explanation": "詳細解釋..."}
]"""
        
        user_prompt = f"""請根據以下八字信息推薦{count}個合適的英文名字：

英文姓氏（Last Name）：{surname}
性別：{gender_text}

**重要提示：**
1. 請返回格式為 "FirstName {surname}"（名在前，姓在後）
2. 例如：Michael {surname}, Emma {surname}
3. 請計算姓氏"{surname}"的筆劃數，並與名字的筆劃數合併，使總筆劃數符合需要補足的五行

完整八字：{bazi_info['bazi']}
年柱：{bazi_info['year_pillar']}
月柱：{bazi_info['month_pillar']}
日柱：{bazi_info['day_pillar']}
時柱：{bazi_info['hour_pillar']}

日主：{bazi_info['day_master']}
五行統計：{json.dumps(bazi_info['wuxing_count'], ensure_ascii=False)}
缺少的五行：{', '.join(bazi_info['lacking']) if bazi_info['lacking'] else '無'}
過強的五行：{', '.join(bazi_info['strong']) if bazi_info['strong'] else '無'}

請直接返回JSON數組，不要其他文字。名字格式必須是：FirstName {surname}（名+姓）。"""
    
    # 创建Claude聊天实例
    chat = LlmChat(
        api_key=api_key,
        session_id=f"naming_{datetime.now().timestamp()}",
        system_message=system_message
    ).with_model("anthropic", "claude-3-7-sonnet-20250219")
    
    # 发送请求
    user_message = UserMessage(text=user_prompt)
    response = await chat.send_message(user_message)
    
    # 解析响应
    try:
        # 尝试直接解析JSON
        names_data = json.loads(response)
    except:
        # 如果失败，尝试提取JSON部分
        import re
        json_match = re.search(r'\[.*\]', response, re.DOTALL)
        if json_match:
            names_data = json.loads(json_match.group())
        else:
            raise HTTPException(status_code=500, detail="AI生成名字失败")
    
    return [NameResult(**item) for item in names_data[:count]]

def get_client_ip(request: Request) -> str:
    """获取客户端IP"""
    # Try to get real IP from headers first (for proxy/load balancer)
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0].strip()
    
    real_ip = request.headers.get("X-Real-IP")
    if real_ip:
        return real_ip
    
    # Fallback to direct client
    return request.client.host if request.client else "unknown"

@bazi_router.post("/generate", response_model=NameResponse)
async def generate_names(name_request: NameRequest, request: Request, user: Optional[User] = Depends(get_current_user)):
    """生成名字（免费或付费）"""
    db = await get_db()
    
    # 驗證姓氏
    if not name_request.surname or len(name_request.surname.strip()) == 0:
        raise HTTPException(status_code=400, detail="請輸入姓氏")
    
    # 驗證英文名必須使用英文姓氏
    if name_request.name_type == "english":
        import re
        if not re.match(r'^[a-zA-Z\s]+$', name_request.surname):
            raise HTTPException(status_code=400, detail="請填入英文姓氏")
    
    # 驗證中文名必須使用中文姓氏
    if name_request.name_type == "chinese":
        import re
        if not re.search(r'[\u4e00-\u9fa5]', name_request.surname):
            raise HTTPException(status_code=400, detail="請填入中文姓氏")
    
    # 解析生日
    try:
        birth_date = datetime.strptime(name_request.birthday, "%Y-%m-%d")
    except:
        raise HTTPException(status_code=400, detail="日期格式错误，请使用YYYY-MM-DD格式")
    
    # 解析时间
    try:
        time_parts = name_request.birth_time.split(":")
        birth_hour = int(time_parts[0])
        birth_minute = int(time_parts[1]) if len(time_parts) > 1 else 0
    except:
        birth_hour = 12
        birth_minute = 0
    
    # 计算八字
    if name_request.calendar_type == "solar":
        bazi_info = solar_to_bazi(birth_date.year, birth_date.month, birth_date.day, birth_hour)
    else:
        bazi_info = lunar_to_bazi(birth_date.year, birth_date.month, birth_date.day, birth_hour)
    
    # 检查用户是否有权限
    is_paid = False
    name_count = 2  # 免费默认2个
    
    if user:
        # 已登录用户
        if user.subscription_type == "monthly":
            # 月费用户
            if user.subscription_expires and user.subscription_expires > datetime.now(timezone.utc):
                is_paid = True
                name_count = 10  # 月费用户每次给10个
        elif user.package_credits > 0:
            # 有剩余次数
            is_paid = True
            name_count = 10 if user.package_credits >= 10 else user.package_credits
            # 扣除次数
            await db.users.update_one(
                {"id": user.id},
                {"$inc": {"package_credits": -1}}
            )
    else:
        # 未登入用戶 - 測試模式：暫時移除IP限制
        client_ip = get_client_ip(request)
        
        # 註釋掉IP限制檢查，方便測試
        # existing_usage = await db.ip_usage.find_one({"ip_address": client_ip})
        # if existing_usage:
        #     return NameResponse(
        #         names=[],
        #         is_paid=False,
        #         message="免费次数已用完，请登录或购买套餐后继续使用"
        #     )
        
        # 暫時不記錄IP使用
        # ip_usage = IPUsage(ip_address=client_ip)
        # ip_dict = ip_usage.model_dump()
        # ip_dict['used_at'] = ip_dict['used_at'].isoformat()
        # await db.ip_usage.insert_one(ip_dict)
    
    # 生成名字
    names = await generate_names_with_ai(bazi_info, name_request.name_type, name_request.surname, name_request.gender, name_request.name_length, name_count)
    
    # 保存历史记录
    history = NameHistory(
        user_id=user.id if user else None,
        ip_address=get_client_ip(request) if not user else None,
        birthday=f"{name_request.birthday} {name_request.birth_time}",
        calendar_type=name_request.calendar_type,
        name_type=name_request.name_type,
        surname=name_request.surname,
        gender=name_request.gender,
        name_length=name_request.name_length,
        bazi=bazi_info['bazi'],
        wuxing=json.dumps(bazi_info['wuxing_count'], ensure_ascii=False),
        names=names,
        is_paid=is_paid
    )
    
    history_dict = history.model_dump()
    history_dict['created_at'] = history_dict['created_at'].isoformat()
    history_dict['names'] = [n.model_dump() for n in names]
    
    await db.name_history.insert_one(history_dict)
    
    message = None
    if not is_paid:
        message = "这是您的免费体验机会，购买套餐后可获得更多名字选择"
    
    return NameResponse(names=names, is_paid=is_paid, message=message)

@bazi_router.get("/history")
async def get_history(user: User = Depends(get_current_user)):
    """获取用户起名历史"""
    db = await get_db()
    
    history_docs = await db.name_history.find(
        {"user_id": user.id},
        {"_id": 0}
    ).sort("created_at", -1).limit(20).to_list(20)
    
    # Convert datetime strings back to datetime objects
    for doc in history_docs:
        if isinstance(doc.get('created_at'), str):
            doc['created_at'] = datetime.fromisoformat(doc['created_at'])
    
    return history_docs