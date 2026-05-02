"""E2E backend tests for Garment ERP - covers all 7 modules + auth + dashboard."""
import os, time, requests, pytest

BASE = os.environ.get("REACT_APP_BACKEND_URL", "https://po-master-sys.preview.emergentagent.com").rstrip("/")
TOKEN = os.environ.get("TEST_SESSION_TOKEN", "")

@pytest.fixture(scope="session")
def s():
    sess = requests.Session()
    sess.headers.update({"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"})
    return sess

# State to share across tests
state = {}

# ---------------- AUTH ----------------
def test_auth_me(s):
    r = s.get(f"{BASE}/api/auth/me")
    assert r.status_code == 200, r.text
    assert r.json().get("role") == "admin"

def test_auth_unauth():
    r = requests.get(f"{BASE}/api/auth/me")
    assert r.status_code == 401

# ---------------- MASTERS ----------------
def test_create_vendor(s):
    r = s.post(f"{BASE}/api/vendors", json={"name":"TEST_Vendor","phone":"1","rate":50})
    assert r.status_code == 200, r.text
    state["vendor_id"] = r.json()["id"]
    state["vendor_name"] = r.json()["name"]
    # GET verify
    items = s.get(f"{BASE}/api/vendors").json()
    assert any(v["id"] == state["vendor_id"] for v in items)

def test_create_customer(s):
    r = s.post(f"{BASE}/api/customers", json={"name":"TEST_Customer","gstin":"22AAA"})
    assert r.status_code == 200
    state["customer_id"] = r.json()["id"]
    state["customer_name"] = r.json()["name"]

def test_create_tailor(s):
    r = s.post(f"{BASE}/api/tailors", json={"name":"TEST_Tailor","rate":15})
    assert r.status_code == 200
    state["tailor_id"] = r.json()["id"]
    state["tailor_name"] = r.json()["name"]

def test_update_delete_vendor(s):
    r = s.post(f"{BASE}/api/vendors", json={"name":"TEST_V2"})
    vid = r.json()["id"]
    r = s.put(f"{BASE}/api/vendors/{vid}", json={"name":"TEST_V2_upd","rate":99})
    assert r.status_code == 200 and r.json()["name"] == "TEST_V2_upd"
    r = s.delete(f"{BASE}/api/vendors/{vid}")
    assert r.status_code == 200

# ---------------- PO ----------------
def test_create_po(s):
    suffix = str(int(time.time()))
    payload = {
        "po_number": f"PO-TEST-{suffix}",
        "customer_id": state["customer_id"], "customer_name": state["customer_name"],
        "color": f"Red-{suffix}", "design_code": f"D-{suffix}",
        "fabric_quality":"Cotton","fabric_rate":100.0,"fabric_meters":500.0,
        "embroidery_required": True,
        "image_dyeing":"data:image/png;base64,iVBORw0KGgo=",
    }
    r = s.post(f"{BASE}/api/pos", json=payload)
    assert r.status_code == 200, r.text
    j = r.json()
    state["po_id"] = j["id"]
    state["po_color"] = payload["color"]
    state["po_design"] = payload["design_code"]
    assert j["fabric_in_stock"] == 500.0
    # GET single
    g = s.get(f"{BASE}/api/pos/{state['po_id']}")
    assert g.status_code == 200 and g.json()["po_number"] == payload["po_number"]

def test_po_uniqueness(s):
    payload = {
        "po_number":"DUP","customer_id":"","customer_name":"x",
        "color": state["po_color"], "design_code": state["po_design"],
        "fabric_quality":"x","fabric_rate":1,"fabric_meters":1,
    }
    r = s.post(f"{BASE}/api/pos", json=payload)
    assert r.status_code == 400

# ---------------- JOBWORK ----------------
def test_jobwork_outward(s):
    r = s.post(f"{BASE}/api/jobwork/outward", json={
        "po_id": state["po_id"], "vendor_id": state["vendor_id"],
        "vendor_name": state["vendor_name"], "job_type":"Dyeing",
        "meters":100, "rate":20,
    })
    assert r.status_code == 200, r.text
    state["outward_id"] = r.json()["id"]
    po = s.get(f"{BASE}/api/pos/{state['po_id']}").json()
    assert po["fabric_in_stock"] == 400.0
    assert po["fabric_with_vendor"] == 100.0

def test_jobwork_inward_wastage_alert(s):
    r = s.post(f"{BASE}/api/jobwork/inward", json={
        "outward_id": state["outward_id"], "received_meters": 90,
    })
    assert r.status_code == 200
    j = r.json()
    assert j["wastage_alert"] is True
    assert j["wastage_pct"] == 10.0
    po = s.get(f"{BASE}/api/pos/{state['po_id']}").json()
    assert po["fabric_ready_to_cut"] == 90.0
    assert po["fabric_with_vendor"] == 0.0

# ---------------- CUTTING ----------------
def test_cutting(s):
    r = s.post(f"{BASE}/api/cutting", json={
        "po_id": state["po_id"], "meters_consumed": 50,
        "sizes":{"S":5,"M":10,"L":10,"XL":5}, "waste_meters":2,
    })
    assert r.status_code == 200, r.text
    state["cutting_id"] = r.json()["id"]
    po = s.get(f"{BASE}/api/pos/{state['po_id']}").json()
    assert po["fabric_ready_to_cut"] == 40.0
    assert po["pieces_with_embroidery"] == 30  # embroidery_required=True
    assert po["pieces_cut"]["M"] == 10

def test_cutting_insufficient(s):
    r = s.post(f"{BASE}/api/cutting", json={
        "po_id": state["po_id"], "meters_consumed": 9999,
        "sizes":{"S":1,"M":0,"L":0,"XL":0},
    })
    assert r.status_code == 400

# ---------------- EMBROIDERY ----------------
def test_embroidery_issue_receive(s):
    r = s.post(f"{BASE}/api/embroidery/issue", json={
        "po_id": state["po_id"], "cutting_id": state["cutting_id"],
        "vendor_id": state["vendor_id"], "vendor_name": state["vendor_name"],
        "sizes":{"S":5,"M":10,"L":10,"XL":5}, "rate":3,
    })
    assert r.status_code == 200
    state["emb_id"] = r.json()["id"]
    r = s.post(f"{BASE}/api/embroidery/receive", json={
        "emb_id": state["emb_id"], "ok_pieces": 28, "damaged_pieces": 2,
    })
    assert r.status_code == 200
    assert r.json()["status"] == "Completed"
    po = s.get(f"{BASE}/api/pos/{state['po_id']}").json()
    assert po["pieces_ready_for_stitching"] == 28
    assert po["pieces_with_embroidery"] == 2

# ---------------- STITCHING ----------------
def test_stitching_allot_receive(s):
    r = s.post(f"{BASE}/api/stitching/allot", json={
        "po_id": state["po_id"], "tailor_id": state["tailor_id"],
        "tailor_name": state["tailor_name"], "tailor_type":"in-house",
        "sizes":{"S":5,"M":10,"L":8,"XL":5}, "rate":15,
        "finishing_included": False,
    })
    assert r.status_code == 200, r.text
    state["stitching_id"] = r.json()["id"]
    r = s.post(f"{BASE}/api/stitching/receive", json={
        "stitching_id": state["stitching_id"], "stitched_ok": 28, "defects": 0,
    })
    assert r.status_code == 200
    po = s.get(f"{BASE}/api/pos/{state['po_id']}").json()
    assert po["pieces_stitched"] == 28
    assert po["pieces_ready_for_finishing"] == 28

# ---------------- FINISHING ----------------
def test_finishing_flow(s):
    items = s.get(f"{BASE}/api/finishing").json()
    fin = next((f for f in items if f["po_id"] == state["po_id"]), None)
    assert fin is not None
    state["finishing_id"] = fin["id"]
    # Try pack before tasks done
    r = s.post(f"{BASE}/api/finishing/{state['finishing_id']}/pack")
    assert r.status_code == 400
    for task in ["chain","button","collar","laces","press"]:
        r = s.post(f"{BASE}/api/finishing/task", json={
            "finishing_id": state["finishing_id"], "task": task, "done": True,
        })
        assert r.status_code == 200
    r = s.post(f"{BASE}/api/finishing/{state['finishing_id']}/pack")
    assert r.status_code == 200
    po = s.get(f"{BASE}/api/pos/{state['po_id']}").json()
    assert po["pieces_packed"] == 28

# ---------------- BILLING ----------------
def test_create_invoice_gst_and_pdf(s):
    r = s.post(f"{BASE}/api/invoices", json={
        "po_id": state["po_id"], "customer_id": state["customer_id"],
        "customer_name": state["customer_name"], "invoice_type":"GST",
        "items":[{"description":"Shirt","quantity":10,"rate":500}],
        "gst_pct": 5.0,
    })
    assert r.status_code == 200, r.text
    j = r.json()
    state["invoice_id"] = j["id"]
    assert j["subtotal"] == 5000.0
    assert j["gst_amount"] == 250.0
    assert j["total"] == 5250.0
    # PDF
    r = s.get(f"{BASE}/api/invoices/{state['invoice_id']}/pdf")
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("application/pdf")
    assert r.content[:4] == b"%PDF"

def test_create_invoice_non_gst(s):
    r = s.post(f"{BASE}/api/invoices", json={
        "po_id": state["po_id"], "customer_id": state["customer_id"],
        "customer_name": state["customer_name"], "invoice_type":"NON_GST",
        "items":[{"description":"X","quantity":1,"rate":100}],
    })
    assert r.status_code == 200
    assert r.json()["gst_amount"] == 0

# ---------------- LEDGERS ----------------
def test_vendor_ledger(s):
    r = s.get(f"{BASE}/api/ledgers/vendors")
    assert r.status_code == 200
    assert any(e["vendor_id"] == state["vendor_id"] for e in r.json())

def test_tailor_ledger(s):
    r = s.get(f"{BASE}/api/ledgers/tailors")
    assert r.status_code == 200
    assert any(e["tailor_id"] == state["tailor_id"] for e in r.json())

# ---------------- DASHBOARD ----------------
def test_dashboard(s):
    r = s.get(f"{BASE}/api/dashboard/stats")
    assert r.status_code == 200
    j = r.json()
    for k in ["active_pos","total_pos","fabric_in_stock_m","pieces_in_production",
              "wastage_alerts","pending_at_vendors","recent_pos"]:
        assert k in j

# ---------------- AUTH LOGOUT (last) ----------------
def test_auth_logout(s):
    r = s.post(f"{BASE}/api/auth/logout")
    assert r.status_code == 200
