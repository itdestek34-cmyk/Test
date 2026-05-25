"""Target Envanter Sistemi - FastAPI main entry."""
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import logging
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import FastAPI, APIRouter, Depends, HTTPException, Request, Response, Query, UploadFile, File
from fastapi.responses import StreamingResponse, FileResponse
from starlette.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
import io
import shutil

from database import engine, get_db, SessionLocal
import models
from models import User, Company, Inventory, ServiceRecord, ActivityLog
import schemas
from schemas import (
    LoginRequest,
    TokenResponse,
    UserOut,
    UserCreate,
    UserUpdate,
    CompanyCreate,
    CompanyOut,
    InventoryCreate,
    InventoryUpdate,
    InventoryOut,
    ServiceCreate,
    ServiceUpdate,
    ServiceOut,
    LogOut,
    DashboardStats,
)
from auth import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
    require_admin,
    require_permission,
    user_company_ids,
    ALL_PERMISSIONS,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger("target-envanter")

# Create tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Target Envanter Sistemi")
api = APIRouter(prefix="/api")


DEFAULT_COMPANIES = [
    "Nexora Yatırım Holding A.Ş.",
    "Target Bilişim",
    "Hedef Grup",
    "Aktif Tüketim",
    "Yelken Ticaret",
    "Retail Log",
    "İdeal A.Ş.",
    "Değişim Grup",
    "Target Trade",
]


def serialize_user(u: User) -> dict:
    return {
        "id": u.id,
        "username": u.username,
        "full_name": u.full_name,
        "email": u.email,
        "role": u.role,
        "permissions": u.permissions or [],
        "is_active": u.is_active,
        "created_at": u.created_at,
        "company_ids": [c.id for c in u.companies],
    }


def serialize_inventory(i: Inventory) -> dict:
    return {
        "id": i.id,
        "kullanici": i.kullanici,
        "donanim_id": i.donanim_id,
        "kullanici_id": i.kullanici_id,
        "cihaz_cinsi": i.cihaz_cinsi,
        "company_id": i.company_id,
        "company_name": i.company.name if i.company else None,
        "bolge": i.bolge,
        "marka_model": i.marka_model,
        "seri_numarasi": i.seri_numarasi,
        "imei_1": i.imei_1,
        "imei_2": i.imei_2,
        "fatura_tarihi": i.fatura_tarihi,
        "tedarikci": i.tedarikci,
        "aciklama": i.aciklama,
        "windows_lisans": i.windows_lisans,
        "office_lisans": i.office_lisans,
        "created_at": i.created_at,
        "updated_at": i.updated_at,
    }


def serialize_service(s: ServiceRecord) -> dict:
    return {
        "id": s.id,
        "kullanici": s.kullanici,
        "donanim_id": s.donanim_id,
        "kullanici_id": s.kullanici_id,
        "cihaz_cinsi": s.cihaz_cinsi,
        "company_id": s.company_id,
        "company_name": s.company.name if s.company else None,
        "bolge": s.bolge,
        "marka_model": s.marka_model,
        "seri_numarasi": s.seri_numarasi,
        "imei_1": s.imei_1,
        "imei_2": s.imei_2,
        "sevk_tarihi": s.sevk_tarihi,
        "servis": s.servis,
        "durum": s.durum,
        "aciklama": s.aciklama,
        "created_at": s.created_at,
        "updated_at": s.updated_at,
    }


def log_action(
    db: Session,
    user: Optional[User],
    action: str,
    entity: str,
    entity_id: Optional[str] = None,
    details: Optional[str] = None,
    request: Optional[Request] = None,
):
    ip = None
    if request and request.client:
        ip = request.client.host
    entry = ActivityLog(
        user_id=user.id if user else None,
        username=user.username if user else None,
        action=action,
        entity=entity,
        entity_id=entity_id,
        details=details,
        ip_address=ip,
    )
    db.add(entry)
    db.commit()


def seed_initial_data():
    """Seed admin user and default companies."""
    db = SessionLocal()
    try:
        # Seed companies
        for name in DEFAULT_COMPANIES:
            exists = db.query(Company).filter(Company.name == name).first()
            if not exists:
                db.add(Company(name=name))
        db.commit()

        # Seed admin
        admin_username = os.environ.get("ADMIN_USERNAME", "envanter@target.local")
        admin_password = os.environ.get("ADMIN_PASSWORD", "admin")
        all_companies = db.query(Company).all()

        # Migrate legacy 'admin' username -> new email-based username
        legacy = db.query(User).filter(User.username == "admin").first()
        if legacy and admin_username != "admin":
            existing_new = db.query(User).filter(User.username == admin_username).first()
            if not existing_new:
                legacy.username = admin_username
                legacy.email = admin_username
                db.commit()

        admin = db.query(User).filter(User.username == admin_username).first()
        if not admin:
            admin = User(
                username=admin_username,
                full_name="Sistem Yöneticisi",
                email=admin_username,
                password_hash=hash_password(admin_password),
                role="admin",
                permissions=ALL_PERMISSIONS,
                is_active=True,
            )
            admin.companies = all_companies
            db.add(admin)
            db.commit()
            logger.info("Default admin user created: %s", admin_username)
        else:
            # ensure admin has all companies & permissions
            admin.companies = all_companies
            admin.permissions = ALL_PERMISSIONS
            admin.role = "admin"
            db.commit()
    finally:
        db.close()


@app.on_event("startup")
def on_startup():
    seed_initial_data()
    # write test credentials
    creds_path = Path("/app/memory/test_credentials.md")
    creds_path.parent.mkdir(parents=True, exist_ok=True)
    creds_path.write_text(
        "# Test Credentials - Target Envanter Sistemi\n\n"
        "## Admin\n"
        f"- Username: `{os.environ.get('ADMIN_USERNAME','admin')}`\n"
        f"- Password: `{os.environ.get('ADMIN_PASSWORD','admin')}`\n"
        "- Role: admin (all permissions, sees all 9 companies)\n\n"
        "## Auth endpoints\n"
        "- POST /api/auth/login (body: {username, password})\n"
        "- GET /api/auth/me (Authorization: Bearer <token>)\n"
        "- POST /api/auth/logout\n"
    )


# ======================== AUTH ========================
@api.post("/auth/login", response_model=TokenResponse)
def login(payload: LoginRequest, request: Request, response: Response, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == payload.username).first()
    if not user or not verify_password(payload.password, user.password_hash):
        log_action(db, user, "login_failed", "auth", details=payload.username, request=request)
        raise HTTPException(status_code=401, detail="Kullanıcı adı veya şifre hatalı")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Kullanıcı pasifleştirilmiş")
    token = create_access_token(user.id, user.username, user.role)
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=False,
        samesite="lax",
        max_age=12 * 3600,
        path="/",
    )
    log_action(db, user, "login", "auth", request=request)
    return TokenResponse(access_token=token, user=UserOut(**serialize_user(user)))


@api.post("/auth/logout")
def logout(response: Response, user: User = Depends(get_current_user)):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


@api.get("/auth/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return UserOut(**serialize_user(user))


@api.get("/auth/permissions")
def list_permissions(user: User = Depends(get_current_user)):
    return {"permissions": ALL_PERMISSIONS}


# ======================== COMPANIES ========================
@api.get("/companies", response_model=List[CompanyOut])
def list_companies(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if user.role == "admin":
        items = db.query(Company).order_by(Company.name).all()
    else:
        items = sorted(user.companies, key=lambda c: c.name)
    return [CompanyOut.model_validate(c) for c in items]


@api.post("/companies", response_model=CompanyOut)
def create_company(payload: CompanyCreate, request: Request, user: User = Depends(require_permission("companies:manage")), db: Session = Depends(get_db)):
    if db.query(Company).filter(Company.name == payload.name).first():
        raise HTTPException(status_code=400, detail="Bu isimde şirket zaten var")
    c = Company(name=payload.name.strip())
    db.add(c)
    db.commit()
    db.refresh(c)
    # add admin user companies
    for admin in db.query(User).filter(User.role == "admin").all():
        if c not in admin.companies:
            admin.companies.append(c)
    db.commit()
    log_action(db, user, "create", "company", c.id, f"Şirket oluşturuldu: {c.name}", request)
    return CompanyOut.model_validate(c)


@api.put("/companies/{company_id}", response_model=CompanyOut)
def update_company(company_id: str, payload: CompanyCreate, request: Request, user: User = Depends(require_permission("companies:manage")), db: Session = Depends(get_db)):
    c = db.query(Company).filter(Company.id == company_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Şirket bulunamadı")
    c.name = payload.name.strip()
    db.commit()
    log_action(db, user, "update", "company", c.id, f"Şirket güncellendi: {c.name}", request)
    return CompanyOut.model_validate(c)


@api.delete("/companies/{company_id}")
def delete_company(company_id: str, request: Request, user: User = Depends(require_permission("companies:manage")), db: Session = Depends(get_db)):
    c = db.query(Company).filter(Company.id == company_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Şirket bulunamadı")
    name = c.name
    db.delete(c)
    db.commit()
    log_action(db, user, "delete", "company", company_id, f"Şirket silindi: {name}", request)
    return {"ok": True}


# ======================== USERS ========================
@api.get("/users", response_model=List[UserOut])
def list_users(user: User = Depends(require_admin), db: Session = Depends(get_db)):
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [UserOut(**serialize_user(u)) for u in users]


@api.post("/users", response_model=UserOut)
def create_user(payload: UserCreate, request: Request, user: User = Depends(require_admin), db: Session = Depends(get_db)):
    if db.query(User).filter(User.username == payload.username).first():
        raise HTTPException(status_code=400, detail="Bu kullanıcı adı zaten kayıtlı")
    new_user = User(
        username=payload.username.strip(),
        full_name=payload.full_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role=payload.role if payload.role in ("admin", "user") else "user",
        permissions=payload.permissions or [],
        is_active=payload.is_active,
    )
    if payload.company_ids:
        cs = db.query(Company).filter(Company.id.in_(payload.company_ids)).all()
        new_user.companies = cs
    if new_user.role == "admin":
        new_user.permissions = ALL_PERMISSIONS
        new_user.companies = db.query(Company).all()
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    log_action(db, user, "create", "user", new_user.id, f"Kullanıcı oluşturuldu: {new_user.username}", request)
    return UserOut(**serialize_user(new_user))


@api.put("/users/{user_id}", response_model=UserOut)
def update_user(user_id: str, payload: UserUpdate, request: Request, user: User = Depends(require_admin), db: Session = Depends(get_db)):
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    if payload.full_name is not None:
        u.full_name = payload.full_name
    if payload.email is not None:
        u.email = payload.email
    if payload.role is not None and payload.role in ("admin", "user"):
        u.role = payload.role
    if payload.permissions is not None:
        u.permissions = payload.permissions
    if payload.is_active is not None:
        u.is_active = payload.is_active
    if payload.password:
        u.password_hash = hash_password(payload.password)
    if payload.company_ids is not None:
        cs = db.query(Company).filter(Company.id.in_(payload.company_ids)).all()
        u.companies = cs
    if u.role == "admin":
        u.permissions = ALL_PERMISSIONS
        u.companies = db.query(Company).all()
    db.commit()
    db.refresh(u)
    log_action(db, user, "update", "user", u.id, f"Kullanıcı güncellendi: {u.username}", request)
    return UserOut(**serialize_user(u))


@api.delete("/users/{user_id}")
def delete_user(user_id: str, request: Request, user: User = Depends(require_admin), db: Session = Depends(get_db)):
    if user_id == user.id:
        raise HTTPException(status_code=400, detail="Kendinizi silemezsiniz")
    u = db.query(User).filter(User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    username = u.username
    db.delete(u)
    db.commit()
    log_action(db, user, "delete", "user", user_id, f"Kullanıcı silindi: {username}", request)
    return {"ok": True}


# ======================== INVENTORY ========================
def filter_inventory_for_user(q, user: User):
    if user.role != "admin":
        ids = user_company_ids(user) or ["__none__"]
        q = q.filter(Inventory.company_id.in_(ids))
    return q


@api.get("/inventory", response_model=List[InventoryOut])
def list_inventory(
    user: User = Depends(require_permission("inventory:view")),
    db: Session = Depends(get_db),
    company_id: Optional[str] = None,
    cihaz_cinsi: Optional[str] = None,
    bolge: Optional[str] = None,
    search: Optional[str] = None,
):
    q = db.query(Inventory)
    q = filter_inventory_for_user(q, user)
    if company_id:
        q = q.filter(Inventory.company_id == company_id)
    if cihaz_cinsi:
        q = q.filter(Inventory.cihaz_cinsi == cihaz_cinsi)
    if bolge:
        q = q.filter(Inventory.bolge == bolge)
    if search:
        like = f"%{search}%"
        q = q.filter(
            (Inventory.kullanici.ilike(like))
            | (Inventory.donanim_id.ilike(like))
            | (Inventory.marka_model.ilike(like))
            | (Inventory.seri_numarasi.ilike(like))
            | (Inventory.imei_1.ilike(like))
        )
    items = q.order_by(Inventory.created_at.desc()).all()
    return [InventoryOut(**serialize_inventory(i)) for i in items]


@api.post("/inventory", response_model=InventoryOut)
def create_inventory(payload: InventoryCreate, request: Request, user: User = Depends(require_permission("inventory:add")), db: Session = Depends(get_db)):
    if user.role != "admin" and payload.company_id and payload.company_id not in user_company_ids(user):
        raise HTTPException(status_code=403, detail="Bu şirkete kayıt ekleyemezsiniz")
    item = Inventory(**payload.model_dump(), created_by=user.id)
    db.add(item)
    db.commit()
    db.refresh(item)
    log_action(db, user, "create", "inventory", item.id, f"Envanter eklendi: {item.marka_model or item.donanim_id}", request)
    return InventoryOut(**serialize_inventory(item))


@api.put("/inventory/{item_id}", response_model=InventoryOut)
def update_inventory(item_id: str, payload: InventoryUpdate, request: Request, user: User = Depends(require_permission("inventory:edit")), db: Session = Depends(get_db)):
    item = db.query(Inventory).filter(Inventory.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Kayıt bulunamadı")
    if user.role != "admin" and item.company_id not in user_company_ids(user):
        raise HTTPException(status_code=403, detail="Bu kayda erişiminiz yok")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(item, k, v)
    db.commit()
    db.refresh(item)
    log_action(db, user, "update", "inventory", item.id, f"Envanter güncellendi: {item.marka_model or item.donanim_id}", request)
    return InventoryOut(**serialize_inventory(item))


@api.delete("/inventory/{item_id}")
def delete_inventory(item_id: str, request: Request, user: User = Depends(require_permission("inventory:delete")), db: Session = Depends(get_db)):
    item = db.query(Inventory).filter(Inventory.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Kayıt bulunamadı")
    if user.role != "admin" and item.company_id not in user_company_ids(user):
        raise HTTPException(status_code=403, detail="Bu kayda erişiminiz yok")
    label = item.marka_model or item.donanim_id
    db.delete(item)
    db.commit()
    log_action(db, user, "delete", "inventory", item_id, f"Envanter silindi: {label}", request)
    return {"ok": True}


# ======================== SERVICE ========================
def filter_service_for_user(q, user: User):
    if user.role != "admin":
        ids = user_company_ids(user) or ["__none__"]
        q = q.filter(ServiceRecord.company_id.in_(ids))
    return q


@api.get("/service", response_model=List[ServiceOut])
def list_service(
    user: User = Depends(require_permission("service:view")),
    db: Session = Depends(get_db),
    company_id: Optional[str] = None,
    durum: Optional[str] = None,
    search: Optional[str] = None,
):
    q = db.query(ServiceRecord)
    q = filter_service_for_user(q, user)
    if company_id:
        q = q.filter(ServiceRecord.company_id == company_id)
    if durum:
        q = q.filter(ServiceRecord.durum == durum)
    if search:
        like = f"%{search}%"
        q = q.filter(
            (ServiceRecord.kullanici.ilike(like))
            | (ServiceRecord.donanim_id.ilike(like))
            | (ServiceRecord.marka_model.ilike(like))
            | (ServiceRecord.seri_numarasi.ilike(like))
            | (ServiceRecord.servis.ilike(like))
        )
    items = q.order_by(ServiceRecord.created_at.desc()).all()
    return [ServiceOut(**serialize_service(s)) for s in items]


@api.post("/service", response_model=ServiceOut)
def create_service(payload: ServiceCreate, request: Request, user: User = Depends(require_permission("service:add")), db: Session = Depends(get_db)):
    if user.role != "admin" and payload.company_id and payload.company_id not in user_company_ids(user):
        raise HTTPException(status_code=403, detail="Bu şirkete kayıt ekleyemezsiniz")
    s = ServiceRecord(**payload.model_dump(), created_by=user.id)
    db.add(s)
    db.commit()
    db.refresh(s)
    log_action(db, user, "create", "service", s.id, f"Servis kaydı eklendi: {s.marka_model or s.donanim_id}", request)
    return ServiceOut(**serialize_service(s))


@api.put("/service/{rec_id}", response_model=ServiceOut)
def update_service(rec_id: str, payload: ServiceUpdate, request: Request, user: User = Depends(require_permission("service:edit")), db: Session = Depends(get_db)):
    s = db.query(ServiceRecord).filter(ServiceRecord.id == rec_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Kayıt bulunamadı")
    if user.role != "admin" and s.company_id not in user_company_ids(user):
        raise HTTPException(status_code=403, detail="Bu kayda erişiminiz yok")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(s, k, v)
    db.commit()
    db.refresh(s)
    log_action(db, user, "update", "service", s.id, f"Servis güncellendi: {s.marka_model or s.donanim_id}", request)
    return ServiceOut(**serialize_service(s))


@api.delete("/service/{rec_id}")
def delete_service(rec_id: str, request: Request, user: User = Depends(require_permission("service:delete")), db: Session = Depends(get_db)):
    s = db.query(ServiceRecord).filter(ServiceRecord.id == rec_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Kayıt bulunamadı")
    if user.role != "admin" and s.company_id not in user_company_ids(user):
        raise HTTPException(status_code=403, detail="Bu kayda erişiminiz yok")
    label = s.marka_model or s.donanim_id
    db.delete(s)
    db.commit()
    log_action(db, user, "delete", "service", rec_id, f"Servis kaydı silindi: {label}", request)
    return {"ok": True}


# ======================== LOGS ========================
@api.get("/logs", response_model=List[LogOut])
def list_logs(
    user: User = Depends(require_permission("logs:view")),
    db: Session = Depends(get_db),
    limit: int = Query(default=200, le=1000),
    entity: Optional[str] = None,
    action: Optional[str] = None,
):
    q = db.query(ActivityLog)
    if entity:
        q = q.filter(ActivityLog.entity == entity)
    if action:
        q = q.filter(ActivityLog.action == action)
    items = q.order_by(desc(ActivityLog.created_at)).limit(limit).all()
    return [LogOut.model_validate(i) for i in items]


# ======================== DASHBOARD ========================
@api.get("/dashboard/stats", response_model=DashboardStats)
def dashboard_stats(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if user.role == "admin":
        inv_q = db.query(Inventory)
        svc_q = db.query(ServiceRecord)
    else:
        ids = user_company_ids(user) or ["__none__"]
        inv_q = db.query(Inventory).filter(Inventory.company_id.in_(ids))
        svc_q = db.query(ServiceRecord).filter(ServiceRecord.company_id.in_(ids))

    total_inventory = inv_q.count()
    total_service = svc_q.count()
    total_companies = db.query(Company).count() if user.role == "admin" else len(user.companies)
    total_users = db.query(User).count() if user.role == "admin" else 0

    # by company
    inv_by_company_rows = (
        inv_q.join(Company, Company.id == Inventory.company_id, isouter=True)
        .with_entities(Company.name, func.count(Inventory.id))
        .group_by(Company.name)
        .all()
    )
    inventory_by_company = [{"name": n or "(Atanmamış)", "count": c} for n, c in inv_by_company_rows]

    inv_by_type_rows = (
        inv_q.with_entities(Inventory.cihaz_cinsi, func.count(Inventory.id))
        .group_by(Inventory.cihaz_cinsi)
        .all()
    )
    inventory_by_type = [{"name": t or "(Belirsiz)", "count": c} for t, c in inv_by_type_rows]

    recent = db.query(ActivityLog).order_by(desc(ActivityLog.created_at)).limit(10).all() if user.role == "admin" else []
    recent_logs = [LogOut.model_validate(r) for r in recent]

    return DashboardStats(
        total_inventory=total_inventory,
        total_companies=total_companies,
        total_users=total_users,
        total_service=total_service,
        inventory_by_company=inventory_by_company,
        inventory_by_type=inventory_by_type,
        recent_logs=recent_logs,
    )


# ======================== EXPORT ========================
from exports import to_excel, to_pdf, INVENTORY_HEADERS, SERVICE_HEADERS  # noqa: E402


@api.get("/export/inventory")
def export_inventory(
    format: str = Query(..., regex="^(excel|pdf)$"),
    user: User = Depends(require_permission("export:use")),
    db: Session = Depends(get_db),
    company_id: Optional[str] = None,
):
    q = db.query(Inventory)
    q = filter_inventory_for_user(q, user)
    if company_id:
        q = q.filter(Inventory.company_id == company_id)
    items = q.order_by(Inventory.created_at.desc()).all()
    rows = [serialize_inventory(i) for i in items]
    if format == "excel":
        data = to_excel(rows, INVENTORY_HEADERS, "Envanter")
        return StreamingResponse(
            io.BytesIO(data),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": 'attachment; filename="envanter.xlsx"'},
        )
    data = to_pdf(rows, INVENTORY_HEADERS, "Target Envanter Raporu")
    return StreamingResponse(
        io.BytesIO(data),
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="envanter.pdf"'},
    )


@api.get("/export/service")
def export_service(
    format: str = Query(..., regex="^(excel|pdf)$"),
    user: User = Depends(require_permission("export:use")),
    db: Session = Depends(get_db),
):
    q = db.query(ServiceRecord)
    q = filter_service_for_user(q, user)
    items = q.order_by(ServiceRecord.created_at.desc()).all()
    rows = [serialize_service(s) for s in items]
    if format == "excel":
        data = to_excel(rows, SERVICE_HEADERS, "Servis")
        return StreamingResponse(
            io.BytesIO(data),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": 'attachment; filename="servis.xlsx"'},
        )
    data = to_pdf(rows, SERVICE_HEADERS, "Target Servis Raporu")
    return StreamingResponse(
        io.BytesIO(data),
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="servis.pdf"'},
    )


@api.get("/")
def root():
    return {"name": "Target Envanter Sistemi", "ok": True}


# ======================== BACKUP / RESTORE ========================
@api.get("/backup/download")
def download_backup(request: Request, user: User = Depends(require_admin), db: Session = Depends(get_db)):
    """Download a snapshot of the SQLite database (admin only)."""
    sqlite_path = os.environ["SQLITE_PATH"]
    if not os.path.exists(sqlite_path):
        raise HTTPException(status_code=404, detail="Veritabanı dosyası bulunamadı")
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    filename = f"target_envanter_backup_{timestamp}.db"
    # Make a temp copy so we don't stream a file mid-write
    tmp_path = f"/tmp/{filename}"
    shutil.copy(sqlite_path, tmp_path)
    log_action(db, user, "create", "backup", details=f"Yedek indirildi: {filename}", request=request)
    return FileResponse(
        tmp_path,
        media_type="application/octet-stream",
        filename=filename,
    )


@api.post("/backup/restore")
async def restore_backup(
    request: Request,
    file: UploadFile = File(...),
    user: User = Depends(require_admin),
):
    """Restore the SQLite database from an uploaded .db file (admin only)."""
    if not file.filename.endswith(".db"):
        raise HTTPException(status_code=400, detail="Sadece .db uzantılı dosyalar kabul edilir")

    content = await file.read()
    if not content.startswith(b"SQLite format 3"):
        raise HTTPException(status_code=400, detail="Geçersiz SQLite dosyası (header eşleşmiyor)")

    sqlite_path = os.environ["SQLITE_PATH"]

    # Close all DB connections in the pool
    engine.dispose()

    # Take a safety copy of the current db before overwrite
    if os.path.exists(sqlite_path):
        ts = datetime.now().strftime("%Y%m%d_%H%M%S")
        shutil.copy(sqlite_path, f"{sqlite_path}.before_restore_{ts}")

    # Write the new database file atomically
    tmp_path = f"{sqlite_path}.new"
    with open(tmp_path, "wb") as f:
        f.write(content)
    os.replace(tmp_path, sqlite_path)

    # Re-ensure schema (in case restored DB is from older version)
    try:
        models.Base.metadata.create_all(bind=engine)
        # Re-seed admin if missing so user can still log in
        seed_initial_data()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Veritabanı yüklendi fakat şema doğrulanamadı: {e}")

    return {"ok": True, "message": "Veritabanı başarıyla geri yüklendi. Yeniden giriş yapmanız gerekebilir."}


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)
