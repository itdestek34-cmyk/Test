"""Pydantic schemas for API I/O."""
from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field, ConfigDict


# ---------- Auth ----------
class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: "UserOut"


# ---------- Companies ----------
class CompanyCreate(BaseModel):
    name: str


class CompanyOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    created_at: datetime


# ---------- Users ----------
class UserBase(BaseModel):
    username: str
    full_name: Optional[str] = None
    email: Optional[str] = None
    role: str = "user"
    permissions: List[str] = Field(default_factory=list)
    company_ids: List[str] = Field(default_factory=list)
    is_active: bool = True


class UserCreate(UserBase):
    password: str


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    permissions: Optional[List[str]] = None
    company_ids: Optional[List[str]] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    username: str
    full_name: Optional[str] = None
    email: Optional[str] = None
    role: str
    permissions: List[str]
    is_active: bool
    created_at: datetime
    company_ids: List[str] = Field(default_factory=list)


# ---------- Inventory ----------
class InventoryBase(BaseModel):
    kullanici: Optional[str] = None
    donanim_id: Optional[str] = None
    kullanici_id: Optional[str] = None
    cihaz_cinsi: Optional[str] = None
    company_id: Optional[str] = None
    bolge: Optional[str] = None
    marka_model: Optional[str] = None
    seri_numarasi: Optional[str] = None
    imei_1: Optional[str] = None
    imei_2: Optional[str] = None
    fatura_tarihi: Optional[str] = None
    tedarikci: Optional[str] = None
    aciklama: Optional[str] = None
    windows_lisans: Optional[str] = None
    office_lisans: Optional[str] = None


class InventoryCreate(InventoryBase):
    pass


class InventoryUpdate(InventoryBase):
    pass


class InventoryOut(InventoryBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime
    company_name: Optional[str] = None


# ---------- Service ----------
class ServiceBase(BaseModel):
    kullanici: Optional[str] = None
    donanim_id: Optional[str] = None
    kullanici_id: Optional[str] = None
    cihaz_cinsi: Optional[str] = None
    company_id: Optional[str] = None
    bolge: Optional[str] = None
    marka_model: Optional[str] = None
    seri_numarasi: Optional[str] = None
    imei_1: Optional[str] = None
    imei_2: Optional[str] = None
    sevk_tarihi: Optional[str] = None
    servis: Optional[str] = None
    durum: Optional[str] = "Beklemede"
    aciklama: Optional[str] = None


class ServiceCreate(ServiceBase):
    pass


class ServiceUpdate(ServiceBase):
    pass


class ServiceOut(ServiceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime
    company_name: Optional[str] = None


# ---------- Logs ----------
class LogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: Optional[str] = None
    username: Optional[str] = None
    action: str
    entity: str
    entity_id: Optional[str] = None
    details: Optional[str] = None
    ip_address: Optional[str] = None
    created_at: datetime


# ---------- Dashboard ----------
class DashboardStats(BaseModel):
    total_inventory: int
    total_companies: int
    total_users: int
    total_service: int
    inventory_by_company: List[dict]
    inventory_by_type: List[dict]
    recent_logs: List[LogOut]


TokenResponse.model_rebuild()
