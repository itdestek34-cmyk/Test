"""Backend regression tests for Target Envanter Sistemi.

Covers: auth, companies, users, inventory, service, logs, dashboard, exports,
permission enforcement and per-company isolation.
"""
import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://target-inventory-2.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_USER = "admin"
ADMIN_PASS = "admin"


# ---------- Fixtures ----------
@pytest.fixture(scope="session")
def admin_token():
    r = requests.post(f"{API}/auth/login", json={"username": ADMIN_USER, "password": ADMIN_PASS}, timeout=15)
    assert r.status_code == 200, f"Admin login failed: {r.status_code} {r.text}"
    return r.json()["access_token"]


@pytest.fixture(scope="session")
def admin_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}"}


@pytest.fixture(scope="session")
def companies(admin_headers):
    r = requests.get(f"{API}/companies", headers=admin_headers, timeout=15)
    assert r.status_code == 200
    return r.json()


# ---------- Auth ----------
class TestAuth:
    def test_login_success_admin(self):
        r = requests.post(f"{API}/auth/login", json={"username": ADMIN_USER, "password": ADMIN_PASS}, timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert "access_token" in data and isinstance(data["access_token"], str) and len(data["access_token"]) > 20
        assert data["user"]["username"] == ADMIN_USER
        assert data["user"]["role"] == "admin"
        assert "inventory:view" in data["user"]["permissions"]

    def test_login_wrong_password(self):
        r = requests.post(f"{API}/auth/login", json={"username": ADMIN_USER, "password": "wrong"}, timeout=15)
        assert r.status_code == 401

    def test_login_wrong_username(self):
        r = requests.post(f"{API}/auth/login", json={"username": "noone_xx", "password": "x"}, timeout=15)
        assert r.status_code == 401

    def test_me_with_bearer(self, admin_headers):
        r = requests.get(f"{API}/auth/me", headers=admin_headers, timeout=15)
        assert r.status_code == 200
        assert r.json()["username"] == ADMIN_USER

    def test_me_without_token(self):
        r = requests.get(f"{API}/auth/me", timeout=15)
        assert r.status_code == 401


# ---------- Companies ----------
class TestCompanies:
    def test_default_companies_present(self, admin_headers):
        r = requests.get(f"{API}/companies", headers=admin_headers, timeout=15)
        assert r.status_code == 200
        names = {c["name"] for c in r.json()}
        for expected in [
            "Nexora Yatırım Holding A.Ş.", "Target Bilişim", "Hedef Grup",
            "Aktif Tüketim", "Yelken Ticaret", "Retail Log",
            "İdeal A.Ş.", "Değişim Grup", "Target Trade",
        ]:
            assert expected in names, f"Missing default company: {expected}"

    def test_create_update_delete_company(self, admin_headers):
        name = f"TEST_Co_{uuid.uuid4().hex[:6]}"
        r = requests.post(f"{API}/companies", json={"name": name}, headers=admin_headers, timeout=15)
        assert r.status_code == 200, r.text
        cid = r.json()["id"]

        # verify via GET
        r2 = requests.get(f"{API}/companies", headers=admin_headers, timeout=15)
        assert any(c["id"] == cid for c in r2.json())

        new_name = name + "_upd"
        r3 = requests.put(f"{API}/companies/{cid}", json={"name": new_name}, headers=admin_headers, timeout=15)
        assert r3.status_code == 200
        assert r3.json()["name"] == new_name

        r4 = requests.delete(f"{API}/companies/{cid}", headers=admin_headers, timeout=15)
        assert r4.status_code == 200


# ---------- Users ----------
class TestUsers:
    def test_list_users_admin(self, admin_headers):
        r = requests.get(f"{API}/users", headers=admin_headers, timeout=15)
        assert r.status_code == 200
        users = r.json()
        assert any(u["username"] == ADMIN_USER for u in users)

    def test_create_user_with_permissions(self, admin_headers, companies):
        target_co = next(c for c in companies if c["name"] == "Target Bilişim")
        username = f"TEST_user_{uuid.uuid4().hex[:6]}"
        payload = {
            "username": username,
            "full_name": "Test User",
            "email": "tu@example.com",
            "password": "secret123",
            "role": "user",
            "permissions": ["inventory:view"],
            "company_ids": [target_co["id"]],
            "is_active": True,
        }
        r = requests.post(f"{API}/users", json=payload, headers=admin_headers, timeout=15)
        assert r.status_code == 200, r.text
        u = r.json()
        assert u["username"] == username
        assert u["role"] == "user"
        assert u["permissions"] == ["inventory:view"]
        assert target_co["id"] in u["company_ids"]

        # password should be hashed - login should work
        lr = requests.post(f"{API}/auth/login", json={"username": username, "password": "secret123"}, timeout=15)
        assert lr.status_code == 200

        # cleanup
        requests.delete(f"{API}/users/{u['id']}", headers=admin_headers, timeout=15)

    def test_non_admin_cannot_list_users(self, admin_headers, companies):
        # create limited user
        username = f"TEST_lim_{uuid.uuid4().hex[:6]}"
        target_co = companies[0]
        rc = requests.post(f"{API}/users", json={
            "username": username, "password": "p1", "role": "user",
            "permissions": ["inventory:view"], "company_ids": [target_co["id"]],
        }, headers=admin_headers, timeout=15)
        assert rc.status_code == 200
        uid = rc.json()["id"]

        lr = requests.post(f"{API}/auth/login", json={"username": username, "password": "p1"}, timeout=15)
        token = lr.json()["access_token"]
        r = requests.get(f"{API}/users", headers={"Authorization": f"Bearer {token}"}, timeout=15)
        assert r.status_code == 403
        # cleanup
        requests.delete(f"{API}/users/{uid}", headers=admin_headers, timeout=15)

    def test_cannot_delete_self(self, admin_headers):
        me = requests.get(f"{API}/auth/me", headers=admin_headers, timeout=15).json()
        r = requests.delete(f"{API}/users/{me['id']}", headers=admin_headers, timeout=15)
        assert r.status_code == 400


# ---------- Inventory ----------
class TestInventory:
    def test_inventory_crud(self, admin_headers, companies):
        co = next(c for c in companies if c["name"] == "Target Bilişim")
        payload = {
            "kullanici": "TEST Kullanıcı",
            "donanim_id": "TEST-HW-001",
            "cihaz_cinsi": "Notebook",
            "company_id": co["id"],
            "marka_model": "Lenovo T14",
            "seri_numarasi": "SN-TEST-001",
        }
        r = requests.post(f"{API}/inventory", json=payload, headers=admin_headers, timeout=15)
        assert r.status_code == 200, r.text
        item = r.json()
        iid = item["id"]
        assert item["company_id"] == co["id"]
        assert item["company_name"] == co["name"]

        # GET with filter
        r2 = requests.get(f"{API}/inventory", params={"company_id": co["id"], "search": "TEST-HW"}, headers=admin_headers, timeout=15)
        assert r2.status_code == 200
        assert any(i["id"] == iid for i in r2.json())

        # filter by cihaz_cinsi
        r3 = requests.get(f"{API}/inventory", params={"cihaz_cinsi": "Notebook"}, headers=admin_headers, timeout=15)
        assert r3.status_code == 200
        assert any(i["id"] == iid for i in r3.json())

        # update
        r4 = requests.put(f"{API}/inventory/{iid}", json={"marka_model": "HP EliteBook"}, headers=admin_headers, timeout=15)
        assert r4.status_code == 200
        assert r4.json()["marka_model"] == "HP EliteBook"

        # delete
        r5 = requests.delete(f"{API}/inventory/{iid}", headers=admin_headers, timeout=15)
        assert r5.status_code == 200

        # verify gone
        r6 = requests.put(f"{API}/inventory/{iid}", json={}, headers=admin_headers, timeout=15)
        assert r6.status_code == 404

    def test_permission_isolation(self, admin_headers, companies):
        target = next(c for c in companies if c["name"] == "Target Bilişim")
        hedef = next(c for c in companies if c["name"] == "Hedef Grup")

        # Create inventory item in Hedef Grup as admin
        rh = requests.post(f"{API}/inventory", json={
            "donanim_id": "TEST-HEDEF-1", "cihaz_cinsi": "Notebook",
            "company_id": hedef["id"], "marka_model": "Dell XPS",
        }, headers=admin_headers, timeout=15)
        assert rh.status_code == 200
        hid = rh.json()["id"]

        # Create user assigned only to Target Bilişim with view-only
        username = f"TEST_iso_{uuid.uuid4().hex[:6]}"
        ru = requests.post(f"{API}/users", json={
            "username": username, "password": "pp1",
            "role": "user", "permissions": ["inventory:view"],
            "company_ids": [target["id"]],
        }, headers=admin_headers, timeout=15)
        assert ru.status_code == 200
        uid = ru.json()["id"]
        token = requests.post(f"{API}/auth/login", json={"username": username, "password": "pp1"}, timeout=15).json()["access_token"]
        uh = {"Authorization": f"Bearer {token}"}

        # User should NOT see hedef inventory
        rl = requests.get(f"{API}/inventory", headers=uh, timeout=15)
        assert rl.status_code == 200
        ids = [i["id"] for i in rl.json()]
        assert hid not in ids, "User saw inventory from non-assigned company - isolation broken!"

        # User without inventory:add should be 403 on POST
        ra = requests.post(f"{API}/inventory", json={"donanim_id": "x", "company_id": target["id"]}, headers=uh, timeout=15)
        assert ra.status_code == 403

        # Cleanup
        requests.delete(f"{API}/inventory/{hid}", headers=admin_headers, timeout=15)
        requests.delete(f"{API}/users/{uid}", headers=admin_headers, timeout=15)


# ---------- Service ----------
class TestService:
    def test_service_crud(self, admin_headers, companies):
        co = companies[0]
        r = requests.post(f"{API}/service", json={
            "donanim_id": "TEST-SVC-1", "company_id": co["id"],
            "servis": "TestServis", "durum": "Beklemede",
            "marka_model": "ModelX",
        }, headers=admin_headers, timeout=15)
        assert r.status_code == 200, r.text
        sid = r.json()["id"]
        assert r.json()["durum"] == "Beklemede"

        r2 = requests.get(f"{API}/service", params={"durum": "Beklemede"}, headers=admin_headers, timeout=15)
        assert r2.status_code == 200
        assert any(s["id"] == sid for s in r2.json())

        r3 = requests.put(f"{API}/service/{sid}", json={"durum": "Tamamlandı"}, headers=admin_headers, timeout=15)
        assert r3.status_code == 200
        assert r3.json()["durum"] == "Tamamlandı"

        r4 = requests.delete(f"{API}/service/{sid}", headers=admin_headers, timeout=15)
        assert r4.status_code == 200


# ---------- Logs ----------
class TestLogs:
    def test_logs_admin(self, admin_headers):
        r = requests.get(f"{API}/logs", headers=admin_headers, timeout=15)
        assert r.status_code == 200
        logs = r.json()
        assert isinstance(logs, list)
        assert any(l["action"] == "login" for l in logs)


# ---------- Dashboard ----------
class TestDashboard:
    def test_dashboard_stats(self, admin_headers):
        r = requests.get(f"{API}/dashboard/stats", headers=admin_headers, timeout=15)
        assert r.status_code == 200
        d = r.json()
        for k in ["total_inventory", "total_companies", "total_users", "total_service",
                  "inventory_by_company", "inventory_by_type", "recent_logs"]:
            assert k in d
        assert d["total_companies"] >= 9


# ---------- Export ----------
class TestExports:
    def test_export_inventory_excel(self, admin_headers):
        r = requests.get(f"{API}/export/inventory", params={"format": "excel"}, headers=admin_headers, timeout=30)
        assert r.status_code == 200
        assert "spreadsheetml" in r.headers.get("content-type", "")
        assert len(r.content) > 100

    def test_export_inventory_pdf(self, admin_headers):
        r = requests.get(f"{API}/export/inventory", params={"format": "pdf"}, headers=admin_headers, timeout=30)
        assert r.status_code == 200
        assert "pdf" in r.headers.get("content-type", "")
        assert r.content[:4] == b"%PDF"

    def test_export_service_excel(self, admin_headers):
        r = requests.get(f"{API}/export/service", params={"format": "excel"}, headers=admin_headers, timeout=30)
        assert r.status_code == 200

    def test_export_service_pdf(self, admin_headers):
        r = requests.get(f"{API}/export/service", params={"format": "pdf"}, headers=admin_headers, timeout=30)
        assert r.status_code == 200
        assert r.content[:4] == b"%PDF"
