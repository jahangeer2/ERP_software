import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";

export default function MasterParty({ kind, title }) {
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", address: "", gstin: "", rate: 0 });
  const showRate = kind !== "customers";

  const load = () => api.get(`/${kind}`).then(r => setList(r.data));
  useEffect(() => { load(); }, [kind]);

  const submit = async () => {
    if (!form.name) { toast.error("Name required"); return; }
    try {
      await api.post(`/${kind}`, { ...form, rate: parseFloat(form.rate) || 0 });
      toast.success("Saved");
      setOpen(false); setForm({ name: "", phone: "", address: "", gstin: "", rate: 0 }); load();
    } catch (e) { toast.error("Failed"); }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete?")) return;
    await api.delete(`/${kind}/${id}`);
    toast.success("Deleted"); load();
  };

  return (
    <>
      <PageHeader
        kicker="Master Data"
        title={title}
        subtitle={`Manage ${title.toLowerCase()} master records.`}
        actions={<Button onClick={() => setOpen(true)} className="bg-slate-900 hover:bg-slate-800 crisp" data-testid={`new-${kind}`}><Plus className="w-4 h-4 mr-2" /> New</Button>}
      />
      <div className="p-8">
        <div className="bg-white border border-slate-200 crisp">
          <table className="w-full tbl-dense">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-4">Name</th>
                <th className="text-left px-4">Phone</th>
                <th className="text-left px-4">Address</th>
                <th className="text-left px-4">GSTIN</th>
                {showRate && <th className="text-right px-4">Rate</th>}
                <th></th>
              </tr>
            </thead>
            <tbody>
              {list.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-slate-500 text-sm">No {title.toLowerCase()} yet.</td></tr>}
              {list.map(p => (
                <tr key={p.id} className="even:bg-slate-50/60 border-t border-slate-100">
                  <td className="px-4 text-sm font-medium">{p.name}</td>
                  <td className="px-4 text-sm">{p.phone || "-"}</td>
                  <td className="px-4 text-sm text-slate-600">{p.address || "-"}</td>
                  <td className="px-4 text-xs font-mono">{p.gstin || "-"}</td>
                  {showRate && <td className="px-4 text-right font-mono text-sm">₹{p.rate || 0}</td>}
                  <td className="px-4 text-right">
                    <Button size="sm" variant="ghost" onClick={() => remove(p.id)} className="crisp h-7"><Trash2 className="w-3 h-3" /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="crisp">
          <DialogHeader><DialogTitle className="font-display">New {title.slice(0, -1)}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Name *</Label><Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="crisp" data-testid={`${kind}-name`} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Phone</Label><Input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="crisp" /></div>
              <div><Label>GSTIN</Label><Input value={form.gstin} onChange={e => setForm({ ...form, gstin: e.target.value })} className="crisp font-mono" /></div>
            </div>
            <div><Label>Address</Label><Input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} className="crisp" /></div>
            {showRate && <div><Label>Default Rate (₹)</Label><Input type="number" value={form.rate} onChange={e => setForm({ ...form, rate: e.target.value })} className="crisp" /></div>}
            <Button onClick={submit} className="w-full bg-blue-700 hover:bg-blue-800 crisp" data-testid={`${kind}-submit`}>Save</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
