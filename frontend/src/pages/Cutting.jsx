import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Scissors as Sci } from "lucide-react";

export default function Cutting() {
  const [pos, setPos] = useState([]);
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ po_id: "", meters_consumed: 0, sizes: { S: 0, M: 0, L: 0, XL: 0 }, waste_meters: 0, fabric_lot: "", notes: "" });

  const load = async () => {
    const [a, b] = await Promise.all([api.get("/pos"), api.get("/cutting")]);
    setPos(a.data); setList(b.data);
  };
  useEffect(() => { load(); }, []);

  const selectedPO = pos.find(p => p.id === form.po_id);
  const totalPieces = Object.values(form.sizes).reduce((a, b) => a + (parseInt(b) || 0), 0);

  const submit = async () => {
    if (!form.po_id || !form.meters_consumed || totalPieces === 0) { toast.error("Fill all fields"); return; }
    try {
      await api.post("/cutting", {
        ...form,
        meters_consumed: parseFloat(form.meters_consumed),
        waste_meters: parseFloat(form.waste_meters) || 0,
        sizes: Object.fromEntries(Object.entries(form.sizes).map(([k, v]) => [k, parseInt(v) || 0])),
      });
      toast.success("Cutting recorded");
      setOpen(false);
      setForm({ po_id: "", meters_consumed: 0, sizes: { S: 0, M: 0, L: 0, XL: 0 }, waste_meters: 0, fabric_lot: "", notes: "" });
      load();
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };

  return (
    <>
      <PageHeader
        kicker="Module 03"
        title="Cutting"
        subtitle="Convert ready-to-cut fabric meters into garment pieces by size."
        actions={
          <Button onClick={() => setOpen(true)} className="bg-slate-900 hover:bg-slate-800 crisp" data-testid="new-cut-btn">
            <Sci className="w-4 h-4 mr-2" /> New Cutting Lot
          </Button>
        }
      />
      <div className="p-8">
        <div className="bg-white border border-slate-200 crisp">
          <table className="w-full tbl-dense">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-4">Cutting ID</th>
                <th className="text-left px-4">Color/Design</th>
                <th className="text-right px-4">Meters</th>
                <th className="text-right px-4">S</th>
                <th className="text-right px-4">M</th>
                <th className="text-right px-4">L</th>
                <th className="text-right px-4">XL</th>
                <th className="text-right px-4">Total</th>
                <th className="text-right px-4">Waste(m)</th>
              </tr>
            </thead>
            <tbody>
              {list.length === 0 && <tr><td colSpan={9} className="px-4 py-12 text-center text-slate-500 text-sm">No cutting lots yet.</td></tr>}
              {list.map(c => (
                <tr key={c.id} className="even:bg-slate-50/60 border-t border-slate-100">
                  <td className="px-4 font-mono text-xs">{c.cutting_id}</td>
                  <td className="px-4 text-sm">{c.color} · <span className="font-mono text-xs">{c.design_code}</span></td>
                  <td className="px-4 text-right font-mono text-sm">{c.meters_consumed}</td>
                  <td className="px-4 text-right font-mono text-sm">{c.sizes?.S || 0}</td>
                  <td className="px-4 text-right font-mono text-sm">{c.sizes?.M || 0}</td>
                  <td className="px-4 text-right font-mono text-sm">{c.sizes?.L || 0}</td>
                  <td className="px-4 text-right font-mono text-sm">{c.sizes?.XL || 0}</td>
                  <td className="px-4 text-right font-mono text-sm font-bold">{c.total_pieces}</td>
                  <td className="px-4 text-right font-mono text-sm text-amber-700">{c.waste_meters}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="crisp max-w-xl">
          <DialogHeader><DialogTitle className="font-display">New Cutting Lot</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>PO</Label>
              <Select value={form.po_id} onValueChange={v => setForm({ ...form, po_id: v })}>
                <SelectTrigger className="crisp" data-testid="cut-po-select"><SelectValue placeholder="Select PO" /></SelectTrigger>
                <SelectContent>{pos.map(p => <SelectItem key={p.id} value={p.id}>{p.po_number} · {p.color} · Ready: {p.fabric_ready_to_cut}m</SelectItem>)}</SelectContent>
              </Select>
              {selectedPO && <p className="text-xs text-slate-500 mt-1">Available ready-to-cut: {selectedPO.fabric_ready_to_cut}m</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Meters Consumed</Label><Input type="number" value={form.meters_consumed} onChange={e => setForm({ ...form, meters_consumed: e.target.value })} className="crisp" data-testid="cut-meters" /></div>
              <div><Label>Waste (m)</Label><Input type="number" value={form.waste_meters} onChange={e => setForm({ ...form, waste_meters: e.target.value })} className="crisp" /></div>
            </div>
            <div>
              <Label>Sizes (pieces)</Label>
              <div className="grid grid-cols-4 gap-2 mt-1">
                {["S", "M", "L", "XL"].map(s => (
                  <div key={s}>
                    <Label className="text-xs">{s}</Label>
                    <Input type="number" value={form.sizes[s]} onChange={e => setForm({ ...form, sizes: { ...form.sizes, [s]: e.target.value } })} className="crisp" data-testid={`cut-size-${s}`} />
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-500 mt-1">Total pieces: <span className="font-mono font-bold">{totalPieces}</span></p>
            </div>
            <div><Label>Fabric Lot</Label><Input value={form.fabric_lot} onChange={e => setForm({ ...form, fabric_lot: e.target.value })} className="crisp font-mono" /></div>
            <Button onClick={submit} className="w-full bg-blue-700 hover:bg-blue-800 crisp" data-testid="cut-submit">Record Cutting</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
