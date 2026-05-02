import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

export default function Stitching() {
  const [pos, setPos] = useState([]);
  const [tailors, setTailors] = useState([]);
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [recvOpen, setRecvOpen] = useState(null);
  const [form, setForm] = useState({ po_id: "", tailor_id: "", tailor_type: "in-house", sizes: { S: 0, M: 0, L: 0, XL: 0 }, rate: 0, finishing_included: false, notes: "" });
  const [recv, setRecv] = useState({ stitched_ok: 0, defects: 0 });

  const load = async () => {
    const [a, b, c] = await Promise.all([api.get("/pos"), api.get("/tailors"), api.get("/stitching")]);
    setPos(a.data); setTailors(b.data); setList(c.data);
  };
  useEffect(() => { load(); }, []);

  const submit = async () => {
    const t = tailors.find(x => x.id === form.tailor_id);
    if (!form.po_id || !t) { toast.error("Select PO & tailor"); return; }
    try {
      await api.post("/stitching/allot", {
        ...form, tailor_name: t.name,
        rate: parseFloat(form.rate),
        sizes: Object.fromEntries(Object.entries(form.sizes).map(([k, v]) => [k, parseInt(v) || 0])),
      });
      toast.success("Allotted");
      setOpen(false);
      setForm({ po_id: "", tailor_id: "", tailor_type: "in-house", sizes: { S: 0, M: 0, L: 0, XL: 0 }, rate: 0, finishing_included: false, notes: "" });
      load();
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };

  const submitRecv = async () => {
    try {
      await api.post("/stitching/receive", { stitching_id: recvOpen.id, stitched_ok: parseInt(recv.stitched_ok) || 0, defects: parseInt(recv.defects) || 0 });
      toast.success("Received");
      setRecvOpen(null); setRecv({ stitched_ok: 0, defects: 0 }); load();
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };

  return (
    <>
      <PageHeader
        kicker="Module 05"
        title="Stitching & Allotment"
        subtitle="Assign stitching to tailors. Toggle finishing inclusion for direct packing."
        actions={<Button onClick={() => setOpen(true)} className="bg-slate-900 hover:bg-slate-800 crisp" data-testid="st-allot-btn">Allot to Tailor</Button>}
      />
      <div className="p-8">
        <div className="bg-white border border-slate-200 crisp">
          <table className="w-full tbl-dense">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-4">Challan</th>
                <th className="text-left px-4">Tailor</th>
                <th className="text-left px-4">Type</th>
                <th className="text-right px-4">Pieces</th>
                <th className="text-right px-4">OK</th>
                <th className="text-right px-4">Defects</th>
                <th className="text-left px-4">Finishing?</th>
                <th className="text-left px-4">Status</th>
                <th className="text-left px-4">Action</th>
              </tr>
            </thead>
            <tbody>
              {list.length === 0 && <tr><td colSpan={9} className="px-4 py-12 text-center text-slate-500 text-sm">No stitching allotments yet.</td></tr>}
              {list.map(s => (
                <tr key={s.id} className="even:bg-slate-50/60 border-t border-slate-100">
                  <td className="px-4 font-mono text-xs">{s.challan_no}</td>
                  <td className="px-4 text-sm">{s.tailor_name}</td>
                  <td className="px-4 text-xs uppercase tracking-wider text-slate-500">{s.tailor_type}</td>
                  <td className="px-4 text-right font-mono text-sm">{s.total_pieces}</td>
                  <td className="px-4 text-right font-mono text-sm text-emerald-700">{s.stitched_ok}</td>
                  <td className="px-4 text-right font-mono text-sm text-red-700">{s.defects}</td>
                  <td className="px-4 text-xs">{s.finishing_included ? "Yes (Direct Pack)" : "No (Pool)"}</td>
                  <td className="px-4"><StatusBadge status={s.status} /></td>
                  <td className="px-4">
                    {s.status !== "Completed" && <Button size="sm" variant="outline" className="crisp h-7 text-xs" onClick={() => setRecvOpen(s)}>Receive</Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="crisp max-w-xl">
          <DialogHeader><DialogTitle className="font-display">Allot Stitching</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>PO</Label>
              <Select value={form.po_id} onValueChange={v => setForm({ ...form, po_id: v })}>
                <SelectTrigger className="crisp"><SelectValue placeholder="Select PO" /></SelectTrigger>
                <SelectContent>{pos.map(p => <SelectItem key={p.id} value={p.id}>{p.po_number} · {p.color} · Ready: {p.pieces_ready_for_stitching}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Tailor</Label>
                <Select value={form.tailor_id} onValueChange={v => setForm({ ...form, tailor_id: v })}>
                  <SelectTrigger className="crisp"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{tailors.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Type</Label>
                <Select value={form.tailor_type} onValueChange={v => setForm({ ...form, tailor_type: v })}>
                  <SelectTrigger className="crisp"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="in-house">In-house</SelectItem>
                    <SelectItem value="job-worker">Job Worker</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Sizes</Label>
              <div className="grid grid-cols-4 gap-2">
                {["S", "M", "L", "XL"].map(s => (
                  <div key={s}><Label className="text-xs">{s}</Label><Input type="number" value={form.sizes[s]} onChange={e => setForm({ ...form, sizes: { ...form.sizes, [s]: e.target.value } })} className="crisp" /></div>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Rate (₹/pc)</Label><Input type="number" value={form.rate} onChange={e => setForm({ ...form, rate: e.target.value })} className="crisp" /></div>
              <div className="flex items-center gap-2 pt-6">
                <Switch checked={form.finishing_included} onCheckedChange={v => setForm({ ...form, finishing_included: v })} />
                <Label>Finishing Included</Label>
              </div>
            </div>
            <Button onClick={submit} className="w-full bg-blue-700 hover:bg-blue-800 crisp" data-testid="st-submit">Allot</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!recvOpen} onOpenChange={() => setRecvOpen(null)}>
        <DialogContent className="crisp">
          <DialogHeader><DialogTitle className="font-display">Receive Stitched Pieces</DialogTitle></DialogHeader>
          {recvOpen && (
            <div className="space-y-3">
              <div className="text-xs bg-slate-50 p-3 crisp font-mono">{recvOpen.challan_no} · Allotted {recvOpen.total_pieces}</div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Stitched OK</Label><Input type="number" value={recv.stitched_ok} onChange={e => setRecv({ ...recv, stitched_ok: e.target.value })} className="crisp" /></div>
                <div><Label>Defects</Label><Input type="number" value={recv.defects} onChange={e => setRecv({ ...recv, defects: e.target.value })} className="crisp" /></div>
              </div>
              <Button onClick={submitRecv} className="w-full bg-blue-700 hover:bg-blue-800 crisp">Confirm</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
