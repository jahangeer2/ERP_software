# Stitchwise ERP — Garment Manufacturing System

## Original Problem Statement
Senior full-stack architect & ERP system task: design and generate a complete Garment Manufacturing ERP system based on real-world workflow with 7 modules: PO Master, Fabric Job Work, Cutting, Embroidery, Stitching, Finishing, Billing.

## User Choices (gathered Feb 2026)
- Database: **MongoDB** (FastAPI + React + MongoDB)
- Auth: **Emergent Google OAuth**
- PDF: **Backend reportlab generation**
- Images: **Base64 in MongoDB** (cloud object storage deferred)
- Scope: **All 7 modules end-to-end**

## Architecture
- **Backend**: FastAPI single-file `server.py` (~800 lines) with `/api` router
- **Frontend**: React + Tailwind + Shadcn UI; pages under `src/pages/`, components under `src/components/`, auth in `src/context/AuthContext.jsx`
- **Auth**: Cookie-based session_token via Emergent OAuth + Bearer fallback
- **Design System**: Swiss/Industrial — Cabinet Grotesk + IBM Plex Sans/Mono, sharp corners, dense tables, status pipeline visualization

## Core Requirements (Static)
1. PO Master & Design — PO creation, 3 image uploads (Dyeing/Printing/Embroidery), unique color+design code, fabric tracking
2. Fabric Job Work — outward/inward challans, wastage % calc, alert >5%, vendor ledger
3. Cutting — meters→pieces (S/M/L/XL), unique Cutting ID, stock check
4. Embroidery — issue size-wise, OK/damaged receive, partial allowed, ledger
5. Stitching & Allotment — tailor assignment (in-house/job-worker), finishing toggle, defects, ledger
6. Finishing — 5-task checklist (Chain/Button/Collar/Laces/Press), pack only when all done
7. Billing — GST/Non-GST invoice + reportlab PDF download, mark PO completed

## Implemented (Feb 2026)
- ✅ All 7 modules end-to-end with CRUD + business logic
- ✅ Emergent Google OAuth (login, callback, /me, /logout)
- ✅ Vendor/Customer/Tailor master data CRUD
- ✅ Vendor + Tailor auto-ledgers from job work, embroidery, stitching
- ✅ Production pipeline tracking on PO (in_stock → with_vendor → ready_to_cut → cut → embroidery → ready_for_stitching → stitched → finishing → packed → sold)
- ✅ Wastage alert >5% with red highlighting
- ✅ Embroidery lock for stitching when not fully received
- ✅ Finishing checklist with pack gate
- ✅ GST/Non-GST PDF invoices via reportlab
- ✅ Dashboard with metrics, recent POs, alerts panel, production pipeline
- ✅ All 21 backend tests passing

## Test Identity
See `/app/memory/test_credentials.md` — Emergent OAuth, no passwords; admin role default.

## Backlog (P1 / P2)
- **P1**: Code review fixes — invoice qty validation vs pieces_packed, partial stitching receipts, async httpx for OAuth call, Pydantic update model for PO PUT
- **P1**: Split server.py into per-module files (auth/masters/po/jobwork/cutting/embroidery/stitching/finishing/billing/dashboard)
- **P2**: Cloud object storage for images (currently base64)
- **P2**: Role-based access control (Admin/Manager/Operator) — currently all auth users are admin
- **P2**: Roll-wise fabric tracking (mentioned as optional in spec)
- **P2**: PO progress bars in dashboard table
- **P2**: Email customers their invoice PDF directly
- **P2**: WhatsApp share for vendor challans

## Next Tasks
- Address P1 backlog items if issues surface during real usage
- Wire up Customer master to PO creation form (currently free text)
