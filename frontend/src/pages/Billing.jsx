import { useEffect, useState } from "react";
import { api, API } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { FileText, Plus, Trash2, Download } from "lucide-react";

export default function Billing() {
  const [pos, setPos] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ po_id: "", customer_id: "", invoice_type: "GST", gst_pct: 5, items: [{ description: "", quantity: 1, rate: 0 }] });

  const load = async () => {
    const [a, b, c] = await Promise.all([api.get("/pos"), api.get("/customers"), api.get("/invoices")]);
    setPos(a.data); setCustomers(b.data); setInvoices(c.data);
  };
  useEffect(() => { load(); }, []);

  const updateItem = (i, k, v) => {
    const items = [...form.items]; items[i] = { ...items[i], [k]: k === "description" ? v : parseFloat(v) || 0 };
    setForm({ ...form, items });
  };
  const addItem = () => setForm({ ...form, items: [...form.items, { description: "", quantity: 1, rate: 0 }] });
  const delItem = (i) => setForm({ ...form, items: form.items.filter((_, x) => x !== i) });

  const submit = async () => {
    const c = customers.find(x => x.id === form.customer_id);
    if (!form.po_id || !c) { toast.error("Select PO & customer"); return; }
    try {
      await api.post("/invoices", { ...form, customer_name: c.name, gst_pct: parseFloat(form.gst_pct) });
      toast.success("Invoice generated");
      setOpen(false);
      setForm({ po_id: "", customer_id: "", invoice_type: "GST", gst_pct: 5, items: [{ description: "", quantity: 1, rate: 0 }] });
      load();
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };

  const downloadPdf = async (id) => {
    const res = await fetch(`${API}/invoices/${id}/pdf`, { credentials: "include" });
    if (!res.ok) { toast.error("Failed to download"); return; }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
  };

  const subtotal = form.items.reduce((s, it) => s + (it.quantity * it.rate), 0);
  const gst = form.invoice_type === "GST" ? (subtotal * (parseFloat(form.gst_pct) || 0) / 100) : 0;

  return (
    <>
      <PageHeader
        kicker="Module 07"
        title="Billing"
        subtitle="Generate GST and Non-GST PDF invoices. Marks PO as completed."
        actions={<Button onClick={() => setOpen(true)} className="bg-slate-900 hover:bg-slate-800 crisp" data-testid="bill-new"><FileText className="w-4 h-4 mr-2" /> New Invoice</Button>}
      />
      <div className="p-8">
        <div className="bg-white border border-slate-200 crisp">
          <table className="w-full tbl-dense">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-4">Invoice #</th>
                <th className="text-left px-4">Customer</th>
                <th className="text-left px-4">Type</th>
                <th className="text-right px-4">Subtotal</th>
                <th className="text-right px-4">GST</th>
                <th className="text-right px-4">Total</th>
                <th className="text-left px-4">Date</th>
                <th className="text-left px-4">Action</th>
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 && <tr><td colSpan={8} className="px-4 py-12 text-center text-slate-500 text-sm">No invoices yet.</td></tr>}
              {invoices.map(i => (
                <tr key={i.id} className="even:bg-slate-50/60 border-t border-slate-100">
                  <td className="px-4 font-mono text-xs">{i.invoice_no}</td>
                  <td className="px-4 text-sm">{i.customer_name}</td>
                  <td className="px-4 text-xs">
                    <span className={`crisp px-2 py-0.5 border ${i.invoice_type === "GST" ? "bg-blue-50 border-blue-200 text-blue-800" : "bg-slate-100 border-slate-200"}`}>
                      {i.invoice_type}
                    </span>
                  </td>
                  <td className="px-4 text-right font-mono text-sm">₹{i.subtotal}</td>
                  <td className="px-4 text-right font-mono text-sm">₹{i.gst_amount}</td>
                  <td className="px-4 text-right font-mono text-sm font-bold">₹{i.total}</td>
                  <td className="px-4 text-xs text-slate-600">{i.created_at?.slice(0, 10)}</td>
                  <td className="px-4">
                    <Button size="sm" variant="outline" onClick={() => downloadPdf(i.id)} className="crisp h-7 text-xs" data-testid={`pdf-${i.id}`}>
                      <Download className="w-3 h-3 mr-1" /> PDF
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="crisp max-w-2xl">
          <DialogHeader><DialogTitle className="font-display">New Invoice</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>PO</Label>
                <Select value={form.po_id} onValueChange={v => setForm({ ...form, po_id: v })}>
                  <SelectTrigger className="crisp"><SelectValue placeholder="Select PO" /></SelectTrigger>
                  <SelectContent>{pos.map(p => <SelectItem key={p.id} value={p.id}>{p.po_number} · {p.color} · Pack: {p.pieces_packed}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Customer</Label>
                <Select value={form.customer_id} onValueChange={v => setForm({ ...form, customer_id: v })}>
                  <SelectTrigger className="crisp"><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{customers.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label>Invoice Type</Label>
              <RadioGroup value={form.invoice_type} onValueChange={v => setForm({ ...form, invoice_type: v })} className="flex gap-4 mt-1">
                <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="GST" /> GST</label>
                <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="NON_GST" /> Non-GST</label>
              </RadioGroup>
            </div>

            {form.invoice_type === "GST" && (
              <div className="w-32">
                <Label>GST %</Label>
                <Input type="number" value={form.gst_pct} onChange={e => setForm({ ...form, gst_pct: e.target.value })} className="crisp" />
              </div>
            )}

            <div>
              <Label className="flex items-center justify-between">
                Line Items
                <Button size="sm" variant="ghost" onClick={addItem} className="crisp text-xs"><Plus className="w-3 h-3 mr-1" /> Add</Button>
              </Label>
              <div className="space-y-2 mt-1">
                {form.items.map((it, i) => (
                  <div key={i} className="grid grid-cols-12 gap-2">
                    <Input placeholder="Description" value={it.description} onChange={e => updateItem(i, "description", e.target.value)} className="crisp col-span-6" />
                    <Input type="number" placeholder="Qty" value={it.quantity} onChange={e => updateItem(i, "quantity", e.target.value)} className="crisp col-span-2" />
                    <Input type="number" placeholder="Rate" value={it.rate} onChange={e => updateItem(i, "rate", e.target.value)} className="crisp col-span-3" />
                    <Button size="sm" variant="ghost" onClick={() => delItem(i)} className="crisp col-span-1"><Trash2 className="w-3 h-3" /></Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-50 p-3 crisp text-sm space-y-1">
              <div className="flex justify-between"><span>Subtotal</span><span className="font-mono">₹{subtotal.toFixed(2)}</span></div>
              {form.invoice_type === "GST" && <div className="flex justify-between"><span>GST</span><span className="font-mono">₹{gst.toFixed(2)}</span></div>}
              <div className="flex justify-between font-bold border-t border-slate-200 pt-1"><span>Total</span><span className="font-mono">₹{(subtotal + gst).toFixed(2)}</span></div>
            </div>

            <Button onClick={submit} className="w-full bg-blue-700 hover:bg-blue-800 crisp" data-testid="bill-submit">Generate Invoice</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
