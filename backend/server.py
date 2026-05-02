"""
Garment Manufacturing ERP - FastAPI Backend
Modules: Auth (Emergent Google), PO Master, Vendors, Customers, Tailors,
Job Work (Dyeing/Printing), Cutting, Embroidery, Stitching, Finishing,
Billing (PDF GST/Non-GST), Ledgers, Dashboard.
"""
from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os, uuid, io, logging, requests
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib import colors
from reportlab.lib.units import mm

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="Garment ERP API")
api = APIRouter(prefix="/api")

logger = logging.getLogger("erp")
logging.basicConfig(level=logging.INFO)


# ============================================================
# UTIL
# ============================================================
def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:10]}"


def serialize(doc: dict) -> dict:
    """Strip _id and convert datetimes to iso strings recursively (shallow ok)."""
    if not doc:
        return doc
    doc.pop("_id", None)
    for k, v in list(doc.items()):
        if isinstance(v, datetime):
            doc[k] = v.isoformat()
    return doc


# ============================================================
# AUTH (Emergent Google OAuth)
# REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
# ============================================================
EMERGENT_AUTH_URL = "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data"


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("session_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    sess = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not sess:
        raise HTTPException(status_code=401, detail="Invalid session")

    expires_at = sess["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < now_utc():
        raise HTTPException(status_code=401, detail="Session expired")

    user = await db.users.find_one({"user_id": sess["user_id"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


class SessionRequest(BaseModel):
    session_id: str


@api.post("/auth/session")
async def auth_session(payload: SessionRequest, response: Response):
    """Exchange Emergent session_id for our session_token cookie."""
    r = requests.get(EMERGENT_AUTH_URL, headers={"X-Session-ID": payload.session_id}, timeout=15)
    if r.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid session_id")
    data = r.json()
    email = data["email"]

    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        user = {
            "user_id": user_id,
            "email": email,
            "name": data.get("name", email),
            "picture": data.get("picture", ""),
            "role": "admin",  # first users are admin; tweak as needed
            "created_at": now_utc().isoformat(),
        }
        await db.users.insert_one(dict(user))
    else:
        user_id = user["user_id"]

    session_token = data["session_token"]
    expires_at = now_utc() + timedelta(days=7)
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at.isoformat(),
        "created_at": now_utc().isoformat(),
    })
    response.set_cookie(
        key="session_token", value=session_token,
        httponly=True, secure=True, samesite="none",
        path="/", max_age=7 * 24 * 60 * 60,
    )
    return {"user": serialize(dict(user))}


@api.get("/auth/me")
async def auth_me(user=Depends(get_current_user)):
    return user


@api.post("/auth/logout")
async def auth_logout(request: Request, response: Response):
    token = request.cookies.get("session_token")
    if token:
        await db.user_sessions.delete_one({"session_token": token})
    response.delete_cookie("session_token", path="/")
    return {"ok": True}


# ============================================================
# MASTERS: Vendors / Customers / Tailors
# ============================================================
class PartyIn(BaseModel):
    name: str
    phone: Optional[str] = ""
    address: Optional[str] = ""
    gstin: Optional[str] = ""
    rate: Optional[float] = 0  # vendor rate / tailor rate


def make_party_endpoints(coll: str, prefix: str):
    @api.post(f"/{prefix}")
    async def create(p: PartyIn, _=Depends(get_current_user)):
        doc = p.model_dump()
        doc["id"] = new_id(prefix[:3])
        doc["created_at"] = now_utc().isoformat()
        await db[coll].insert_one(dict(doc))
        return serialize(doc)

    @api.get(f"/{prefix}")
    async def list_all(_=Depends(get_current_user)):
        items = await db[coll].find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
        return items

    @api.put(f"/{prefix}/{{item_id}}")
    async def update(item_id: str, p: PartyIn, _=Depends(get_current_user)):
        await db[coll].update_one({"id": item_id}, {"$set": p.model_dump()})
        item = await db[coll].find_one({"id": item_id}, {"_id": 0})
        if not item:
            raise HTTPException(404, "Not found")
        return item

    @api.delete(f"/{prefix}/{{item_id}}")
    async def delete(item_id: str, _=Depends(get_current_user)):
        await db[coll].delete_one({"id": item_id})
        return {"ok": True}


make_party_endpoints("vendors", "vendors")
make_party_endpoints("customers", "customers")
make_party_endpoints("tailors", "tailors")


# ============================================================
# PO MASTER & DESIGN MODULE
# ============================================================
class POIn(BaseModel):
    po_number: str
    customer_id: Optional[str] = ""
    customer_name: Optional[str] = ""
    color: str
    design_code: str
    fabric_quality: str
    fabric_rate: float
    fabric_meters: float  # raw fabric inward
    embroidery_required: bool = False
    image_dyeing: Optional[str] = ""    # base64 data URL
    image_printing: Optional[str] = ""
    image_embroidery: Optional[str] = ""
    notes: Optional[str] = ""


@api.post("/pos")
async def create_po(p: POIn, _=Depends(get_current_user)):
    # uniqueness check on color+design_code
    existing = await db.pos.find_one({"color": p.color, "design_code": p.design_code}, {"_id": 0})
    if existing:
        raise HTTPException(400, "PO with same color + design code already exists")
    doc = p.model_dump()
    doc.update({
        "id": new_id("po"),
        "status": "Active",  # Active, In-Progress, Completed
        "fabric_in_stock": p.fabric_meters,  # available fabric
        "fabric_with_vendor": 0.0,
        "fabric_ready_to_cut": 0.0,
        "pieces_cut": {"S": 0, "M": 0, "L": 0, "XL": 0},
        "pieces_with_embroidery": 0,
        "pieces_ready_for_stitching": 0,
        "pieces_stitched": 0,
        "pieces_ready_for_finishing": 0,
        "pieces_packed": 0,
        "pieces_sold": 0,
        "created_at": now_utc().isoformat(),
    })
    await db.pos.insert_one(dict(doc))
    return serialize(doc)


@api.get("/pos")
async def list_pos(_=Depends(get_current_user)):
    items = await db.pos.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return items


@api.get("/pos/{po_id}")
async def get_po(po_id: str, _=Depends(get_current_user)):
    p = await db.pos.find_one({"id": po_id}, {"_id": 0})
    if not p:
        raise HTTPException(404, "PO not found")
    return p


@api.put("/pos/{po_id}")
async def update_po(po_id: str, payload: Dict[str, Any], _=Depends(get_current_user)):
    payload.pop("id", None)
    await db.pos.update_one({"id": po_id}, {"$set": payload})
    return await db.pos.find_one({"id": po_id}, {"_id": 0})


@api.delete("/pos/{po_id}")
async def delete_po(po_id: str, _=Depends(get_current_user)):
    await db.pos.delete_one({"id": po_id})
    return {"ok": True}


# ============================================================
# JOB WORK (Dyeing / Printing): outward / inward challans
# ============================================================
class JobOutwardIn(BaseModel):
    po_id: str
    vendor_id: str
    vendor_name: str
    job_type: str  # "Dyeing" or "Printing"
    meters: float
    rate: float = 0  # manual rate per meter
    notes: Optional[str] = ""


@api.post("/jobwork/outward")
async def jobwork_outward(p: JobOutwardIn, _=Depends(get_current_user)):
    po = await db.pos.find_one({"id": p.po_id}, {"_id": 0})
    if not po:
        raise HTTPException(404, "PO not found")
    if po["fabric_in_stock"] < p.meters:
        raise HTTPException(400, f"Insufficient fabric stock. Available: {po['fabric_in_stock']} m")

    doc = p.model_dump()
    doc.update({
        "id": new_id("ow"),
        "challan_no": f"OUT-{datetime.now().strftime('%y%m%d')}-{uuid.uuid4().hex[:5].upper()}",
        "status": "Pending Receipt",
        "received_meters": 0,
        "wastage_meters": 0,
        "wastage_pct": 0,
        "created_at": now_utc().isoformat(),
    })
    await db.jobwork_outward.insert_one(dict(doc))
    await db.pos.update_one({"id": p.po_id}, {
        "$inc": {"fabric_in_stock": -p.meters, "fabric_with_vendor": p.meters}
    })
    return serialize(doc)


class JobInwardIn(BaseModel):
    outward_id: str
    received_meters: float
    notes: Optional[str] = ""


@api.post("/jobwork/inward")
async def jobwork_inward(p: JobInwardIn, _=Depends(get_current_user)):
    out = await db.jobwork_outward.find_one({"id": p.outward_id}, {"_id": 0})
    if not out:
        raise HTTPException(404, "Outward challan not found")
    sent = out["meters"]
    wastage = max(0.0, sent - p.received_meters)
    pct = (wastage / sent * 100) if sent > 0 else 0
    alert = pct > 5.0

    await db.jobwork_outward.update_one({"id": p.outward_id}, {"$set": {
        "status": "Received",
        "received_meters": p.received_meters,
        "wastage_meters": round(wastage, 2),
        "wastage_pct": round(pct, 2),
        "wastage_alert": alert,
        "received_at": now_utc().isoformat(),
        "inward_notes": p.notes,
    }})

    # update PO: subtract from with_vendor, add to ready_to_cut
    await db.pos.update_one({"id": out["po_id"]}, {
        "$inc": {"fabric_with_vendor": -sent, "fabric_ready_to_cut": p.received_meters}
    })

    # ledger entry
    amount = sent * (out.get("rate", 0) or 0)
    await db.vendor_ledger.insert_one({
        "id": new_id("lg"),
        "vendor_id": out["vendor_id"],
        "vendor_name": out["vendor_name"],
        "type": "DEBIT",
        "ref": out["challan_no"],
        "description": f"{out['job_type']} - {sent}m @ {out.get('rate',0)}",
        "amount": round(amount, 2),
        "created_at": now_utc().isoformat(),
    })
    return {"ok": True, "wastage_alert": alert, "wastage_pct": round(pct, 2)}


@api.get("/jobwork/outward")
async def list_outward(_=Depends(get_current_user)):
    items = await db.jobwork_outward.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return items


# ============================================================
# CUTTING MODULE
# ============================================================
class CuttingIn(BaseModel):
    po_id: str
    meters_consumed: float
    sizes: Dict[str, int]  # {"S":0,"M":0,"L":0,"XL":0}
    waste_meters: float = 0
    fabric_lot: Optional[str] = ""
    notes: Optional[str] = ""


@api.post("/cutting")
async def create_cutting(p: CuttingIn, _=Depends(get_current_user)):
    po = await db.pos.find_one({"id": p.po_id}, {"_id": 0})
    if not po:
        raise HTTPException(404, "PO not found")
    if po["fabric_ready_to_cut"] < p.meters_consumed:
        raise HTTPException(400, f"Insufficient ready-to-cut stock. Available: {po['fabric_ready_to_cut']} m")
    doc = p.model_dump()
    doc.update({
        "id": new_id("cut"),
        "cutting_id": f"CUT-{datetime.now().strftime('%y%m%d')}-{uuid.uuid4().hex[:5].upper()}",
        "color": po["color"],
        "design_code": po["design_code"],
        "total_pieces": sum(p.sizes.values()),
        "status": "Pending Next",  # Embroidery or Stitching
        "created_at": now_utc().isoformat(),
    })
    await db.cutting.insert_one(dict(doc))

    # update PO
    inc = {"fabric_ready_to_cut": -p.meters_consumed}
    for sz, n in p.sizes.items():
        inc[f"pieces_cut.{sz}"] = n
    if po.get("embroidery_required"):
        inc["pieces_with_embroidery"] = sum(p.sizes.values())
    else:
        inc["pieces_ready_for_stitching"] = sum(p.sizes.values())
    await db.pos.update_one({"id": p.po_id}, {"$inc": inc})
    return serialize(doc)


@api.get("/cutting")
async def list_cutting(_=Depends(get_current_user)):
    items = await db.cutting.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return items


# ============================================================
# EMBROIDERY MODULE
# ============================================================
class EmbroideryIssueIn(BaseModel):
    po_id: str
    cutting_id: str
    vendor_id: str
    vendor_name: str
    sizes: Dict[str, int]
    rate: float = 0  # per piece
    notes: Optional[str] = ""


@api.post("/embroidery/issue")
async def embroidery_issue(p: EmbroideryIssueIn, _=Depends(get_current_user)):
    doc = p.model_dump()
    total = sum(p.sizes.values())
    doc.update({
        "id": new_id("emb"),
        "challan_no": f"EMB-{datetime.now().strftime('%y%m%d')}-{uuid.uuid4().hex[:5].upper()}",
        "total_issued": total,
        "ok_pieces": 0,
        "damaged_pieces": 0,
        "received": 0,
        "status": "Issued",
        "created_at": now_utc().isoformat(),
    })
    await db.embroidery.insert_one(dict(doc))
    return serialize(doc)


class EmbroideryReceiveIn(BaseModel):
    emb_id: str
    ok_pieces: int
    damaged_pieces: int = 0


@api.post("/embroidery/receive")
async def embroidery_receive(p: EmbroideryReceiveIn, _=Depends(get_current_user)):
    emb = await db.embroidery.find_one({"id": p.emb_id}, {"_id": 0})
    if not emb:
        raise HTTPException(404, "Embroidery record not found")
    new_ok = emb["ok_pieces"] + p.ok_pieces
    new_dmg = emb["damaged_pieces"] + p.damaged_pieces
    new_recv = new_ok + new_dmg
    status = "Completed" if new_recv >= emb["total_issued"] else "Partial Received"
    await db.embroidery.update_one({"id": p.emb_id}, {"$set": {
        "ok_pieces": new_ok, "damaged_pieces": new_dmg,
        "received": new_recv, "status": status,
        "updated_at": now_utc().isoformat(),
    }})
    # move OK pieces to ready_for_stitching
    await db.pos.update_one({"id": emb["po_id"]}, {
        "$inc": {"pieces_with_embroidery": -p.ok_pieces, "pieces_ready_for_stitching": p.ok_pieces}
    })
    # ledger
    amt = p.ok_pieces * (emb.get("rate", 0) or 0)
    if amt > 0:
        await db.vendor_ledger.insert_one({
            "id": new_id("lg"), "vendor_id": emb["vendor_id"],
            "vendor_name": emb["vendor_name"],
            "type": "DEBIT", "ref": emb["challan_no"],
            "description": f"Embroidery {p.ok_pieces} pcs @ {emb.get('rate',0)}",
            "amount": round(amt, 2),
            "created_at": now_utc().isoformat(),
        })
    return {"ok": True, "status": status}


@api.get("/embroidery")
async def list_embroidery(_=Depends(get_current_user)):
    items = await db.embroidery.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return items


# ============================================================
# STITCHING & FINISHING ALLOTMENT
# ============================================================
class StitchingIn(BaseModel):
    po_id: str
    tailor_id: str
    tailor_name: str
    tailor_type: str  # "in-house" / "job-worker"
    sizes: Dict[str, int]
    rate: float = 0
    finishing_included: bool = False
    notes: Optional[str] = ""


@api.post("/stitching/allot")
async def stitching_allot(p: StitchingIn, _=Depends(get_current_user)):
    po = await db.pos.find_one({"id": p.po_id}, {"_id": 0})
    if not po:
        raise HTTPException(404, "PO not found")
    if p.po_id and po.get("embroidery_required") and po["pieces_with_embroidery"] > 0:
        # Lock check: don't allow if embroidery still pending receive
        pending = await db.embroidery.find({"po_id": p.po_id, "status": {"$ne": "Completed"}}, {"_id": 0}).to_list(50)
        if pending:
            raise HTTPException(400, "Embroidery not fully received - stitching locked")

    total = sum(p.sizes.values())
    doc = p.model_dump()
    doc.update({
        "id": new_id("st"),
        "challan_no": f"ST-{datetime.now().strftime('%y%m%d')}-{uuid.uuid4().hex[:5].upper()}",
        "total_pieces": total,
        "stitched_ok": 0,
        "defects": 0,
        "status": "Allotted",
        "created_at": now_utc().isoformat(),
    })
    await db.stitching.insert_one(dict(doc))
    return serialize(doc)


class StitchingReceiveIn(BaseModel):
    stitching_id: str
    stitched_ok: int
    defects: int = 0


@api.post("/stitching/receive")
async def stitching_receive(p: StitchingReceiveIn, _=Depends(get_current_user)):
    st = await db.stitching.find_one({"id": p.stitching_id}, {"_id": 0})
    if not st:
        raise HTTPException(404, "Stitching record not found")
    await db.stitching.update_one({"id": p.stitching_id}, {"$set": {
        "stitched_ok": st["stitched_ok"] + p.stitched_ok,
        "defects": st["defects"] + p.defects,
        "status": "Completed",
        "received_at": now_utc().isoformat(),
    }})
    # PO movement
    inc = {"pieces_ready_for_stitching": -p.stitched_ok, "pieces_stitched": p.stitched_ok}
    if st.get("finishing_included"):
        # Direct to packing (skip finishing)
        inc["pieces_packed"] = p.stitched_ok
    else:
        inc["pieces_ready_for_finishing"] = p.stitched_ok
        # create finishing record
        po = await db.pos.find_one({"id": st["po_id"]}, {"_id": 0})
        await db.finishing.insert_one({
            "id": new_id("fin"),
            "po_id": st["po_id"],
            "po_number": po["po_number"] if po else "",
            "stitching_id": p.stitching_id,
            "pieces": p.stitched_ok,
            "tasks": {"chain": False, "button": False, "collar": False, "laces": False, "press": False},
            "status": "Pending",
            "created_at": now_utc().isoformat(),
        })
    await db.pos.update_one({"id": st["po_id"]}, {"$inc": inc})

    # tailor ledger
    amt = p.stitched_ok * (st.get("rate", 0) or 0)
    if amt > 0:
        await db.tailor_ledger.insert_one({
            "id": new_id("lg"), "tailor_id": st["tailor_id"],
            "tailor_name": st["tailor_name"], "type": "DEBIT",
            "ref": st["challan_no"],
            "description": f"Stitching {p.stitched_ok} pcs @ {st.get('rate',0)}",
            "amount": round(amt, 2),
            "created_at": now_utc().isoformat(),
        })
    return {"ok": True}


@api.get("/stitching")
async def list_stitching(_=Depends(get_current_user)):
    items = await db.stitching.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return items


# ============================================================
# FINISHING MODULE
# ============================================================
@api.get("/finishing")
async def list_finishing(_=Depends(get_current_user)):
    items = await db.finishing.find({"status": {"$ne": "Packed"}}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return items


class FinishingTaskIn(BaseModel):
    finishing_id: str
    task: str  # chain/button/collar/laces/press
    done: bool


@api.post("/finishing/task")
async def update_finishing_task(p: FinishingTaskIn, _=Depends(get_current_user)):
    if p.task not in ["chain", "button", "collar", "laces", "press"]:
        raise HTTPException(400, "Invalid task")
    fin = await db.finishing.find_one({"id": p.finishing_id}, {"_id": 0})
    if not fin:
        raise HTTPException(404, "Finishing not found")
    fin["tasks"][p.task] = p.done
    all_done = all(fin["tasks"].values())
    new_status = "Ready to Pack" if all_done else "In Progress"
    await db.finishing.update_one({"id": p.finishing_id}, {"$set": {
        "tasks": fin["tasks"], "status": new_status,
    }})
    return {"ok": True, "status": new_status, "tasks": fin["tasks"]}


@api.post("/finishing/{finishing_id}/pack")
async def mark_packed(finishing_id: str, _=Depends(get_current_user)):
    fin = await db.finishing.find_one({"id": finishing_id}, {"_id": 0})
    if not fin:
        raise HTTPException(404, "Not found")
    if not all(fin["tasks"].values()):
        raise HTTPException(400, "All finishing tasks must be completed first")
    await db.finishing.update_one({"id": finishing_id}, {"$set": {"status": "Packed"}})
    await db.pos.update_one({"id": fin["po_id"]}, {
        "$inc": {"pieces_ready_for_finishing": -fin["pieces"], "pieces_packed": fin["pieces"]}
    })
    return {"ok": True}


# ============================================================
# BILLING / INVOICES
# ============================================================
class InvoiceItem(BaseModel):
    description: str
    quantity: int
    rate: float


class InvoiceIn(BaseModel):
    po_id: str
    customer_id: str
    customer_name: str
    invoice_type: str  # "GST" or "NON_GST"
    items: List[InvoiceItem]
    gst_pct: float = 5.0


@api.post("/invoices")
async def create_invoice(p: InvoiceIn, _=Depends(get_current_user)):
    subtotal = sum(it.quantity * it.rate for it in p.items)
    gst = (subtotal * p.gst_pct / 100) if p.invoice_type == "GST" else 0
    total = subtotal + gst
    doc = {
        "id": new_id("inv"),
        "invoice_no": f"INV-{datetime.now().strftime('%y%m%d')}-{uuid.uuid4().hex[:5].upper()}",
        "po_id": p.po_id,
        "customer_id": p.customer_id,
        "customer_name": p.customer_name,
        "invoice_type": p.invoice_type,
        "items": [it.model_dump() for it in p.items],
        "subtotal": round(subtotal, 2),
        "gst_pct": p.gst_pct if p.invoice_type == "GST" else 0,
        "gst_amount": round(gst, 2),
        "total": round(total, 2),
        "created_at": now_utc().isoformat(),
    }
    await db.invoices.insert_one(dict(doc))
    # Mark PO completed and move pieces to sold
    total_qty = sum(it.quantity for it in p.items)
    await db.pos.update_one({"id": p.po_id}, {
        "$set": {"status": "Completed"},
        "$inc": {"pieces_sold": total_qty, "pieces_packed": -total_qty},
    })
    return serialize(doc)


@api.get("/invoices")
async def list_invoices(_=Depends(get_current_user)):
    items = await db.invoices.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return items


@api.get("/invoices/{invoice_id}/pdf")
async def invoice_pdf(invoice_id: str, _=Depends(get_current_user)):
    inv = await db.invoices.find_one({"id": invoice_id}, {"_id": 0})
    if not inv:
        raise HTTPException(404, "Invoice not found")

    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=20*mm, rightMargin=20*mm, topMargin=20*mm)
    styles = getSampleStyleSheet()
    story = []
    title_style = ParagraphStyle("title", parent=styles["Title"], fontSize=20, textColor=colors.HexColor("#0F172A"))
    story.append(Paragraph(f"{'TAX INVOICE' if inv['invoice_type']=='GST' else 'INVOICE'}", title_style))
    story.append(Spacer(1, 8))
    story.append(Paragraph(f"<b>Invoice No:</b> {inv['invoice_no']}", styles["Normal"]))
    story.append(Paragraph(f"<b>Date:</b> {inv['created_at'][:10]}", styles["Normal"]))
    story.append(Paragraph(f"<b>Customer:</b> {inv['customer_name']}", styles["Normal"]))
    story.append(Paragraph(f"<b>PO ID:</b> {inv['po_id']}", styles["Normal"]))
    story.append(Spacer(1, 12))

    rows = [["#", "Description", "Qty", "Rate", "Amount"]]
    for i, it in enumerate(inv["items"], 1):
        rows.append([str(i), it["description"], str(it["quantity"]),
                     f"{it['rate']:.2f}", f"{it['quantity']*it['rate']:.2f}"])
    t = Table(rows, colWidths=[15*mm, 80*mm, 20*mm, 25*mm, 30*mm])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E3A8A")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
        ("ALIGN", (2, 1), (-1, -1), "RIGHT"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
    ]))
    story.append(t)
    story.append(Spacer(1, 12))
    story.append(Paragraph(f"<b>Subtotal:</b> ₹ {inv['subtotal']:.2f}", styles["Normal"]))
    if inv["invoice_type"] == "GST":
        story.append(Paragraph(f"<b>GST ({inv['gst_pct']}%):</b> ₹ {inv['gst_amount']:.2f}", styles["Normal"]))
    story.append(Paragraph(f"<b>Total:</b> ₹ {inv['total']:.2f}", styles["Heading3"]))
    story.append(Spacer(1, 24))
    story.append(Paragraph("Thank you for your business.", styles["Italic"]))

    doc.build(story)
    buf.seek(0)
    return StreamingResponse(buf, media_type="application/pdf",
                             headers={"Content-Disposition": f"attachment; filename={inv['invoice_no']}.pdf"})


# ============================================================
# LEDGERS
# ============================================================
@api.get("/ledgers/vendors")
async def vendor_ledger(_=Depends(get_current_user)):
    items = await db.vendor_ledger.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return items


@api.get("/ledgers/tailors")
async def tailor_ledger(_=Depends(get_current_user)):
    items = await db.tailor_ledger.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return items


# ============================================================
# DASHBOARD
# ============================================================
@api.get("/dashboard/stats")
async def dashboard_stats(_=Depends(get_current_user)):
    pos = await db.pos.find({}, {"_id": 0}).to_list(1000)
    active = [p for p in pos if p.get("status") != "Completed"]
    total_fabric_in_stock = sum((p.get("fabric_in_stock") or 0) + (p.get("fabric_ready_to_cut") or 0) for p in pos)
    pieces_in_production = sum(
        (p.get("pieces_with_embroidery", 0) + p.get("pieces_ready_for_stitching", 0) +
         p.get("pieces_ready_for_finishing", 0)) for p in pos
    )
    pieces_packed = sum(p.get("pieces_packed", 0) for p in pos)
    pieces_sold = sum(p.get("pieces_sold", 0) for p in pos)

    # alerts: high wastage outwards
    alerts = await db.jobwork_outward.find(
        {"wastage_alert": True}, {"_id": 0}
    ).sort("created_at", -1).to_list(20)

    # pending at vendors
    pending_vendor = await db.jobwork_outward.find(
        {"status": "Pending Receipt"}, {"_id": 0}
    ).to_list(100)

    return {
        "active_pos": len(active),
        "total_pos": len(pos),
        "fabric_in_stock_m": round(total_fabric_in_stock, 2),
        "pieces_in_production": pieces_in_production,
        "pieces_packed": pieces_packed,
        "pieces_sold": pieces_sold,
        "wastage_alerts": alerts,
        "pending_at_vendors": pending_vendor,
        "recent_pos": pos[:10],
    }


# ============================================================
# WIRE UP
# ============================================================
@api.get("/")
async def root():
    return {"service": "Garment ERP API", "status": "ok"}


app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
