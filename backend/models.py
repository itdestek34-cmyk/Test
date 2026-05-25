"""SQLAlchemy ORM models for Target Envanter Sistemi."""
from datetime import datetime, timezone
import uuid
from sqlalchemy import (
    Column,
    String,
    Integer,
    DateTime,
    ForeignKey,
    Text,
    Boolean,
    JSON,
    Table,
)
from sqlalchemy.orm import relationship
from database import Base


def _uuid() -> str:
    return str(uuid.uuid4())


def _utcnow():
    return datetime.now(timezone.utc)


# Many-to-many user <-> company
user_company = Table(
    "user_company",
    Base.metadata,
    Column("user_id", String, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
    Column("company_id", String, ForeignKey("companies.id", ondelete="CASCADE"), primary_key=True),
)


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=_uuid)
    username = Column(String, unique=True, nullable=False, index=True)
    full_name = Column(String, nullable=True)
    email = Column(String, nullable=True)
    password_hash = Column(String, nullable=False)
    role = Column(String, nullable=False, default="user")  # 'admin' | 'user'
    permissions = Column(JSON, nullable=False, default=list)  # list[str]
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, nullable=False, default=_utcnow)

    companies = relationship("Company", secondary=user_company, back_populates="users")


class Company(Base):
    __tablename__ = "companies"

    id = Column(String, primary_key=True, default=_uuid)
    name = Column(String, unique=True, nullable=False, index=True)
    created_at = Column(DateTime, nullable=False, default=_utcnow)

    users = relationship("User", secondary=user_company, back_populates="companies")
    inventory_items = relationship("Inventory", back_populates="company")
    service_records = relationship("ServiceRecord", back_populates="company")


class Inventory(Base):
    __tablename__ = "inventory"

    id = Column(String, primary_key=True, default=_uuid)
    kullanici = Column(String, nullable=True)            # Kullanıcı (atanan)
    donanim_id = Column(String, nullable=True, index=True)
    kullanici_id = Column(String, nullable=True)
    cihaz_cinsi = Column(String, nullable=True, index=True)  # Notebook, Telefon vb.
    company_id = Column(String, ForeignKey("companies.id", ondelete="SET NULL"), nullable=True, index=True)
    bolge = Column(String, nullable=True)
    marka_model = Column(String, nullable=True)
    seri_numarasi = Column(String, nullable=True)
    imei_1 = Column(String, nullable=True)
    imei_2 = Column(String, nullable=True)
    fatura_tarihi = Column(String, nullable=True)  # ISO date string
    tedarikci = Column(String, nullable=True)
    aciklama = Column(Text, nullable=True)
    windows_lisans = Column(String, nullable=True)
    office_lisans = Column(String, nullable=True)
    created_at = Column(DateTime, nullable=False, default=_utcnow)
    updated_at = Column(DateTime, nullable=False, default=_utcnow, onupdate=_utcnow)
    created_by = Column(String, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    company = relationship("Company", back_populates="inventory_items")


class ServiceRecord(Base):
    __tablename__ = "service_records"

    id = Column(String, primary_key=True, default=_uuid)
    kullanici = Column(String, nullable=True)
    donanim_id = Column(String, nullable=True)
    kullanici_id = Column(String, nullable=True)
    cihaz_cinsi = Column(String, nullable=True)
    company_id = Column(String, ForeignKey("companies.id", ondelete="SET NULL"), nullable=True, index=True)
    bolge = Column(String, nullable=True)
    marka_model = Column(String, nullable=True)
    seri_numarasi = Column(String, nullable=True)
    imei_1 = Column(String, nullable=True)
    imei_2 = Column(String, nullable=True)
    sevk_tarihi = Column(String, nullable=True)
    servis = Column(String, nullable=True)        # servis firması / durum
    durum = Column(String, nullable=True, default="Beklemede")  # Beklemede / Serviste / Tamamlandı
    aciklama = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=_utcnow)
    updated_at = Column(DateTime, nullable=False, default=_utcnow, onupdate=_utcnow)
    created_by = Column(String, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    company = relationship("Company", back_populates="service_records")


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(String, primary_key=True, default=_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    username = Column(String, nullable=True)
    action = Column(String, nullable=False)        # 'create', 'update', 'delete', 'login', 'login_failed', 'access_denied'
    entity = Column(String, nullable=False)        # 'inventory', 'service', 'user', 'company', 'auth'
    entity_id = Column(String, nullable=True)
    details = Column(Text, nullable=True)
    ip_address = Column(String, nullable=True)
    created_at = Column(DateTime, nullable=False, default=_utcnow, index=True)
