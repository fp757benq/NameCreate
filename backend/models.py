from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import Optional, List
from datetime import datetime, timezone
import uuid

# User Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: Optional[EmailStr] = None
    name: Optional[str] = None
    picture: Optional[str] = None
    password_hash: Optional[str] = None  # For email/password auth
    google_id: Optional[str] = None  # For Google OAuth
    subscription_type: str = "free"  # free, package_10, package_20, monthly
    subscription_expires: Optional[datetime] = None
    package_credits: int = 0  # Remaining credits for package users
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# IP Usage Models
class IPUsage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    ip_address: str
    used_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Name Request Models
class NameRequest(BaseModel):
    birthday: str  # YYYY-MM-DD format
    birth_time: str = "12:00"  # HH:MM format, default to noon
    calendar_type: str  # "solar" or "lunar"
    name_type: str  # "chinese" or "english"
    surname: str = ""  # 姓氏
    gender: str = "male"  # "male" or "female"
    name_length: int = 2  # 名字字數：2或3個字（僅中文名適用）

class NameResult(BaseModel):
    name: str
    explanation: str

class NameResponse(BaseModel):
    names: List[NameResult]
    is_paid: bool
    message: Optional[str] = None

class NameHistory(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: Optional[str] = None
    ip_address: Optional[str] = None
    birthday: str
    calendar_type: str
    name_type: str
    surname: str = ""
    gender: str = "male"
    name_length: int = 2
    bazi: str  # 八字信息
    wuxing: str  # 五行分析
    names: List[NameResult]
    is_paid: bool
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Payment Models
class PaymentPackage(BaseModel):
    id: str
    name: str
    price: float
    currency: str
    credits: int  # -1 for unlimited
    duration_days: Optional[int] = None  # For subscription

class PaymentTransaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    session_id: str
    package_id: str
    amount: float
    currency: str
    payment_status: str  # "pending", "completed", "failed", "expired"
    stripe_status: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    completed_at: Optional[datetime] = None