import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

export default function Embroidery() {
  const [pos, setPos] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [cuts, setCuts] = useState([]);
  const [list, setList] = useState([]);
  const [issueOpen, setIssueOpen] = useState(false);
  const [recvOpen, setRecvOpen] = useState(null);
  const [form, setForm] = useState({ po_id: "", cutting_id: "", vendor_id: "", sizes: { S: 0, M: 0, L: 0, XL: 0 }, rate: 0, notes: "" });
  const [recv, setRecv] = useState({ ok_pieces: 0, damaged_pieces: 0 });

  const load = async () => {
    const [a, b, c, d] = await Promise.all([api.get("/pos"), api.get("/vendors"), api.get("/cutting"), api.get("/embroidery")]);
    setPos(a.data.filter(p => p.embroidery_required)); setVendors(b.data); setCuts(c.data); setList(d.data);
  };
  useEffect(() => { load(); }, []);

  const submit = async () => {
    const v = vendors.find(x => x.id === form.vendor_id);
    if (!form.po_id || !v) { toast.error("Select PO and vendor"); return; }
    try {
      await api.post("/embroidery/issue", {
        ...form, vendor_name: v.name,
        rate: parseFloat(form.rate),
        sizes: Object.fromEntries(Object.entries(form.sizes).map(([k, val]) => [k, parseInt(val) || 0])),
      });
      toast.success("Issued to vendor");
      setIssueOpen(false);
      setForm({ po_id: "", cutting_id: "", vendor_id: "", sizes: { S: 0, M: 0, L: 0, XL: 0 }, rate: 0, notes: "" });
      load();
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };

  const submitRecv = async () => {
    try {
      await api.post("/embroidery/receive", { emb_id: recvOpen.id, ok_pieces: parseInt(recv.ok_pieces) || 0, damaged_pieces: parseInt(recv.damaged_pieces) || 0 });
      toast.success("Received");
      setRecvOpen(null); setRecv({ ok_pieces: 0, damaged_pieces: 0 }); load();
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };

  return (
    <>
      <PageHeader
        kicker="Module 04"
        title="Embroidery"
        subtitle="Issue cut pieces to embroidery vendors size-wise. Stitching locks until full receipt."
        actions={<Button onClick={() => setIssueOpen(true)} className="bg-slate-900 hover:bg-slate-800 crisp" data-testid="emb-issue-btn">Issue to Vendor</Button>}
      />
      <div className="p-8">
        <div className="bg-white border border-slate-200 crisp">
          <table className="w-full tbl-dense">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-4">Challan</th>
                <th className="text-left px-4">Vendor</th>
                <th className="text-right px-4">Issued</th>
                <th className="text-right px-4">OK</th>
                <th className="text-right px-4">Dmg</th>
                <th className="text-left px-4">Status</th>
                <th className="text-left px-4">Action</th>
              </tr>
            </thead>
            <tbody>
              {list.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-500 text-sm">No embroidery records yet.</td></tr>}
              {list.map(e => (
                <tr key={e.id} className="even:bg-slate-50/60 border-t border-slate-100">
                  <td className="px-4 font-mono text-xs">{e.challan_no}</td>
                  <td className="px-4 text-sm">{e.vendor_name}</td>
                  <td className="px-4 text-right font-mono text-sm">{e.total_issued}</td>
                  <td className="px-4 text-right font-mono text-sm text-emerald-700">{e.ok_pieces}</td>
                  <td className="px-4 text-right font-mono text-sm text-red-700">{e.damaged_pieces}</td>
                  <td className="px-4"><StatusBadge status={e.status} /></td>
                  <td className="px-4">
                    {e.status !== "Completed" && <Button size="sm" variant="outline" className="crisp h-7 text-xs" onClick={() => setRecvOpen(e)}>Receive</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={issueOpen} onOpenChange={setIssueOpen}>
        <DialogContent className="crisp">
          <DialogHeader><DialogTitle className="font-display">Issue to Embroidery Vendor</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>PO (embroidery required)</Label>
              <Select value={form.po_id} onValueChange={v => setForm({ ...form, po_id: v })}>
                <SelectTrigger className="crisp"><SelectValue placeholder="Select PO" /></SelectTrigger>
                <SelectContent>{pos.map(p => <SelectItem key={p.id} value={p.id}>{p.po_number} · {p.color}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Cutting Lot</Label>
              <Select value={form.cutting_id} onValueChange={v => setForm({ ...form, cutting_id: v })}>
                <SelectTrigger className="crisp"><SelectValue placeholder="Select cutting lot" /></SelectTrigger>
                <SelectContent>{cuts.filter(c => c.po_id === form.po_id).map(c => <SelectItem key={c.id} value={c.cutting_id}>{c.cutting_id} · {c.total_pieces} pcs</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Vendor</Label>
              <Select value={form.vendor_id} onValueChange={v => setForm({ ...form, vendor_id: v })}>
                <SelectTrigger className="crisp"><SelectValue placeholder="Select vendor" /></SelectTrigger>
                <SelectContent>{vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Sizes</Label>
              <div className="grid grid-cols-4 gap-2">
                {["S", "M", "L", "XL"].map(s => (
                  <div key={s}><Label className="text-xs">{s}</Label><Input type="number" value={form.sizes[s]} onChange={e => setForm({ ...form, sizes: { ...form.sizes, [s]: e.target.value } })} className="crisp" /></div>
                ))}
              </div>
            </div>
            <div><Label>Rate per piece (₹)</Label><Input type="number" value={form.rate} onChange={e => setForm({ ...form, rate: e.target.value })} className="crisp" /></div>
            <Button onClick={submit} className="w-full bg-blue-700 hover:bg-blue-800 crisp" data-testid="emb-submit">Issue</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!recvOpen} onOpenChange={() => setRecvOpen(null)}>
        <DialogContent className="crisp">
          <DialogHeader><DialogTitle className="font-display">Receive Embroidery</DialogTitle></DialogHeader>
          {recvOpen && (
            <div className="space-y-3">
              <div className="text-xs bg-slate-50 p-3 crisp font-mono">{recvOpen.challan_no} · Issued {recvOpen.total_issued} · Already received {recvOpen.received}</div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>OK Pieces</Label><Input type="number" value={recv.ok_pieces} onChange={e => setRecv({ ...recv, ok_pieces: e.target.value })} className="crisp" /></div>
                <div><Label>Damaged</Label><Input type="number" value={recv.damaged_pieces} onChange={e => setRecv({ ...recv, damaged_pieces: e.target.value })} className="crisp" /></div>
              </div>
              <Button onClick={submitRecv} className="w-full bg-blue-700 hover:bg-blue-800 crisp">Confirm</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
