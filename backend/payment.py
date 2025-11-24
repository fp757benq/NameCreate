from fastapi import APIRouter, HTTPException, Depends, Request
from fastapi.responses import JSONResponse
from datetime import datetime, timezone, timedelta
from typing import Optional
import os
from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionRequest, CheckoutSessionResponse
from models import PaymentPackage, PaymentTransaction, User
from auth import require_user
from database import get_db

payment_router = APIRouter()

# 定义付费套餐
PACKAGES = {
    "package_10": PaymentPackage(
        id="package_10",
        name="10组名字套餐",
        price=5.00,
        currency="aud",
        credits=10,
        duration_days=None
    ),
    "package_20": PaymentPackage(
        id="package_20",
        name="20组名字套餐",
        price=9.00,
        currency="aud",
        credits=20,
        duration_days=None
    ),
    "monthly": PaymentPackage(
        id="monthly",
        name="月费无限制",
        price=8.00,
        currency="aud",
        credits=-1,  # Unlimited
        duration_days=30
    )
}

@payment_router.get("/packages")
async def get_packages():
    """获取所有付费套餐"""
    return list(PACKAGES.values())

@payment_router.post("/create-checkout")
async def create_checkout(
    package_id: str,
    request: Request,
    user: User = Depends(require_user)
):
    """创建Stripe支付会话"""
    db = await get_db()
    
    # 验证套餐ID
    if package_id not in PACKAGES:
        raise HTTPException(status_code=400, detail="无效的套餐ID")
    
    package = PACKAGES[package_id]
    
    # 获取前端URL
    origin = request.headers.get("origin") or str(request.base_url).rstrip("/")
    
    # 构建回调URL
    success_url = f"{origin}/#/payment-success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{origin}/#/payment-cancel"
    
    # 初始化Stripe
    api_key = os.getenv("STRIPE_API_KEY")
    webhook_url = f"{str(request.base_url).rstrip('/')}/api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=api_key, webhook_url=webhook_url)
    
    # 创建支付会话
    checkout_request = CheckoutSessionRequest(
        amount=package.price,
        currency=package.currency,
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "user_id": user.id,
            "package_id": package_id,
            "email": user.email or ""
        }
    )
    
    try:
        session: CheckoutSessionResponse = await stripe_checkout.create_checkout_session(checkout_request)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"创建支付会话失败: {str(e)}")
    
    # 保存交易记录
    transaction = PaymentTransaction(
        user_id=user.id,
        session_id=session.session_id,
        package_id=package_id,
        amount=package.price,
        currency=package.currency,
        payment_status="pending"
    )
    
    trans_dict = transaction.model_dump()
    trans_dict['created_at'] = trans_dict['created_at'].isoformat()
    
    await db.payment_transactions.insert_one(trans_dict)
    
    return {
        "url": session.url,
        "session_id": session.session_id
    }

@payment_router.get("/status/{session_id}")
async def get_payment_status(session_id: str, user: User = Depends(require_user)):
    """获取支付状态"""
    db = await get_db()
    
    # 查询交易记录
    transaction = await db.payment_transactions.find_one(
        {"session_id": session_id, "user_id": user.id},
        {"_id": 0}
    )
    
    if not transaction:
        raise HTTPException(status_code=404, detail="交易记录不存在")
    
    # 如果已经完成，直接返回
    if transaction["payment_status"] == "completed":
        return transaction
    
    # 查询Stripe状态
    api_key = os.getenv("STRIPE_API_KEY")
    webhook_url = ""
    stripe_checkout = StripeCheckout(api_key=api_key, webhook_url=webhook_url)
    
    try:
        checkout_status = await stripe_checkout.get_checkout_status(session_id)
        
        # 更新交易状态
        new_status = "pending"
        if checkout_status.payment_status == "paid":
            new_status = "completed"
            
            # 更新用户订阅状态（仅在第一次成功时）
            if transaction["payment_status"] != "completed":
                package = PACKAGES[transaction["package_id"]]
                
                if package.id == "monthly":
                    # 月费订阅
                    await db.users.update_one(
                        {"id": user.id},
                        {
                            "$set": {
                                "subscription_type": "monthly",
                                "subscription_expires": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
                            }
                        }
                    )
                else:
                    # 套餐充值
                    await db.users.update_one(
                        {"id": user.id},
                        {
                            "$inc": {"package_credits": package.credits}
                        }
                    )
        elif checkout_status.status == "expired":
            new_status = "expired"
        
        # 更新交易记录
        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {
                "$set": {
                    "payment_status": new_status,
                    "stripe_status": checkout_status.status,
                    "completed_at": datetime.now(timezone.utc).isoformat() if new_status == "completed" else None
                }
            }
        )
        
        transaction["payment_status"] = new_status
        
    except Exception as e:
        print(f"查询支付状态失败: {str(e)}")
    
    return transaction

@payment_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    """处理Stripe Webhook"""
    db = await get_db()
    
    try:
        body = await request.body()
        signature = request.headers.get("Stripe-Signature")
        
        api_key = os.getenv("STRIPE_API_KEY")
        webhook_url = ""
        stripe_checkout = StripeCheckout(api_key=api_key, webhook_url=webhook_url)
        
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        
        # 处理支付成功事件
        if webhook_response.event_type == "checkout.session.completed" and webhook_response.payment_status == "paid":
            session_id = webhook_response.session_id
            metadata = webhook_response.metadata
            
            # 查找交易记录
            transaction = await db.payment_transactions.find_one({"session_id": session_id})
            
            if transaction and transaction["payment_status"] != "completed":
                # 更新交易状态
                await db.payment_transactions.update_one(
                    {"session_id": session_id},
                    {
                        "$set": {
                            "payment_status": "completed",
                            "completed_at": datetime.now(timezone.utc).isoformat()
                        }
                    }
                )
                
                # 更新用户订阅
                user_id = metadata.get("user_id")
                package_id = metadata.get("package_id")
                
                if user_id and package_id and package_id in PACKAGES:
                    package = PACKAGES[package_id]
                    
                    if package.id == "monthly":
                        await db.users.update_one(
                            {"id": user_id},
                            {
                                "$set": {
                                    "subscription_type": "monthly",
                                    "subscription_expires": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
                                }
                            }
                        )
                    else:
                        await db.users.update_one(
                            {"id": user_id},
                            {
                                "$inc": {"package_credits": package.credits}
                            }
                        )
        
        return {"status": "success"}
    
    except Exception as e:
        print(f"Webhook处理失败: {str(e)}")
        return JSONResponse(status_code=400, content={"error": str(e)})
