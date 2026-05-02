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
import { AlertTriangle, Send, PackageCheck } from "lucide-react";

export default function JobWork() {
  const [pos, setPos] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [outwards, setOutwards] = useState([]);
  const [outOpen, setOutOpen] = useState(false);
  const [recOpen, setRecOpen] = useState(null);
  const [form, setForm] = useState({ po_id: "", vendor_id: "", job_type: "Dyeing", meters: 0, rate: 0, notes: "" });
  const [recv, setRecv] = useState({ received_meters: 0, notes: "" });

  const load = async () => {
    const [a, b, c] = await Promise.all([api.get("/pos"), api.get("/vendors"), api.get("/jobwork/outward")]);
    setPos(a.data); setVendors(b.data); setOutwards(c.data);
  };
  useEffect(() => { load(); }, []);

  const submitOut = async () => {
    const v = vendors.find(x => x.id === form.vendor_id);
    if (!form.po_id || !v || !form.meters) { toast.error("Fill all fields"); return; }
    try {
      await api.post("/jobwork/outward", { ...form, vendor_name: v.name, meters: parseFloat(form.meters), rate: parseFloat(form.rate) });
      toast.success("Outward challan generated");
      setOutOpen(false); setForm({ po_id: "", vendor_id: "", job_type: "Dyeing", meters: 0, rate: 0, notes: "" });
      load();
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };

  const submitRecv = async () => {
    try {
      const res = await api.post("/jobwork/inward", { outward_id: recOpen.id, received_meters: parseFloat(recv.received_meters), notes: recv.notes });
      if (res.data.wastage_alert) toast.warning(`Wastage Alert: ${res.data.wastage_pct}% - exceeds 5% threshold`);
      else toast.success(`Received. Wastage ${res.data.wastage_pct}%`);
      setRecOpen(null); setRecv({ received_meters: 0, notes: "" }); load();
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };

  return (
    <>
      <PageHeader
        kicker="Module 02"
        title="Fabric Job Work"
        subtitle="Dyeing & Printing — outward challans, receipts, and wastage tracking."
        actions={
          <Button onClick={() => setOutOpen(true)} className="bg-slate-900 hover:bg-slate-800 crisp" data-testid="new-outward-btn">
            <Send className="w-4 h-4 mr-2" /> New Outward
          </Button>
        }
      />

      <div className="p-8">
        <div className="bg-white border border-slate-200 crisp">
          <table className="w-full tbl-dense" data-testid="jobwork-table">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-4">Challan #</th>
                <th className="text-left px-4">Vendor</th>
                <th className="text-left px-4">Type</th>
                <th className="text-right px-4">Sent (m)</th>
                <th className="text-right px-4">Recv (m)</th>
                <th className="text-right px-4">Wastage</th>
                <th className="text-left px-4">Status</th>
                <th className="text-left px-4">Action</th>
              </tr>
            </thead>
            <tbody>
              {outwards.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-slate-500 text-sm">No challans yet.</td></tr>
              )}
              {outwards.map(o => (
                <tr key={o.id} className={`even:bg-slate-50/60 border-t border-slate-100 ${o.wastage_alert ? "bg-red-50/60" : ""}`}>
                  <td className="px-4 font-mono text-xs">{o.challan_no}</td>
                  <td className="px-4 text-sm">{o.vendor_name}</td>
                  <td className="px-4 text-sm">{o.job_type}</td>
                  <td className="px-4 text-right font-mono text-sm">{o.meters}</td>
                  <td className="px-4 text-right font-mono text-sm">{o.received_meters || "-"}</td>
                  <td className="px-4 text-right font-mono text-sm">
                    {o.wastage_pct > 0 ? (
                      <span className={o.wastage_alert ? "text-red-700 font-bold flex items-center justify-end gap-1" : "text-slate-700"}>
                        {o.wastage_alert && <AlertTriangle className="w-3 h-3" />}
                        {o.wastage_pct}%
                      </span>
                    ) : "-"}
                  </td>
                  <td className="px-4"><StatusBadge status={o.status} danger={o.wastage_alert} /></td>
                  <td className="px-4">
                    {o.status === "Pending Receipt" && (
                      <Button size="sm" variant="outline" onClick={() => setRecOpen(o)} className="crisp h-7 text-xs" data-testid={`receive-${o.id}`}>
                        <PackageCheck className="w-3 h-3 mr-1" /> Receive
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Outward dialog */}
      <Dialog open={outOpen} onOpenChange={setOutOpen}>
        <DialogContent className="crisp">
          <DialogHeader><DialogTitle className="font-display">New Outward Challan</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>PO</Label>
              <Select value={form.po_id} onValueChange={v => setForm({ ...form, po_id: v })}>
                <SelectTrigger className="crisp" data-testid="ow-po-select"><SelectValue placeholder="Select PO" /></SelectTrigger>
                <SelectContent>{pos.map(p => <SelectItem key={p.id} value={p.id}>{p.po_number} · {p.color} · {p.fabric_in_stock}m</SelectItem>)}</SelectContent>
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
              <Label>Job Type</Label>
              <Select value={form.job_type} onValueChange={v => setForm({ ...form, job_type: v })}>
                <SelectTrigger className="crisp"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Dyeing">Dyeing</SelectItem>
                  <SelectItem value="Printing">Printing</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Meters Sent</Label><Input type="number" value={form.meters} onChange={e => setForm({ ...form, meters: e.target.value })} className="crisp" data-testid="ow-meters" /></div>
              <div><Label>Rate (₹/m)</Label><Input type="number" value={form.rate} onChange={e => setForm({ ...form, rate: e.target.value })} className="crisp" /></div>
            </div>
            <Button onClick={submitOut} className="w-full bg-blue-700 hover:bg-blue-800 crisp" data-testid="ow-submit">Generate Challan</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Receive dialog */}
      <Dialog open={!!recOpen} onOpenChange={() => setRecOpen(null)}>
        <DialogContent className="crisp">
          <DialogHeader><DialogTitle className="font-display">Receive Fabric</DialogTitle></DialogHeader>
          {recOpen && (
            <div className="space-y-3">
              <div className="text-xs bg-slate-50 p-3 crisp font-mono">
                {recOpen.challan_no} · Sent: {recOpen.meters}m
              </div>
              <div>
                <Label>Net Meters Received</Label>
                <Input type="number" value={recv.received_meters} onChange={e => setRecv({ ...recv, received_meters: e.target.value })} className="crisp" data-testid="recv-meters" />
                <p className="text-xs text-slate-500 mt-1">Wastage = Sent - Received. Alert if &gt;5%.</p>
              </div>
              <Button onClick={submitRecv} className="w-full bg-blue-700 hover:bg-blue-800 crisp" data-testid="recv-submit">Confirm Receipt</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
