import { useEffect, useState } from "react";
import { api, fileToBase64 } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Image as ImgIcon, Eye } from "lucide-react";

const blank = {
  po_number: "", customer_name: "", color: "", design_code: "",
  fabric_quality: "", fabric_rate: 0, fabric_meters: 0,
  embroidery_required: false, image_dyeing: "", image_printing: "", image_embroidery: "",
  notes: "",
};

function ImageDrop({ label, value, onChange, testid }) {
  const handle = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const b64 = await fileToBase64(f);
    onChange(b64);
  };
  return (
    <div>
      <Label className="text-xs uppercase tracking-wider text-slate-600 font-semibold">{label}</Label>
      <label className="mt-1 flex items-center justify-center h-32 border-2 border-dashed border-slate-300 hover:border-blue-500 crisp cursor-pointer bg-slate-50 overflow-hidden">
        {value ? (
          <img src={value} alt={label} className="w-full h-full object-cover" />
        ) : (
          <div className="text-center">
            <ImgIcon className="w-6 h-6 text-slate-400 mx-auto" />
            <p className="text-xs text-slate-500 mt-1">Click to upload</p>
          </div>
        )}
        <input type="file" accept="image/*" className="hidden" onChange={handle} data-testid={testid} />
      </label>
    </div>
  );
}

export default function POMaster() {
  const [pos, setPos] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [view, setView] = useState(null);

  const load = () => api.get("/pos").then(r => setPos(r.data));
  useEffect(() => { load(); }, []);

  const update = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.po_number || !form.color || !form.design_code) {
      toast.error("PO number, color and design code are required"); return;
    }
    try {
      await api.post("/pos", {
        ...form,
        fabric_rate: parseFloat(form.fabric_rate) || 0,
        fabric_meters: parseFloat(form.fabric_meters) || 0,
      });
      toast.success("PO created");
      setOpen(false); setForm(blank); load();
    } catch (e) {
      toast.error(e.response?.data?.detail || "Failed to create PO");
    }
  };

  return (
    <>
      <PageHeader
        kicker="Module 01"
        title="PO Master & Design"
        subtitle="Create POs, upload design references, and track raw fabric inward."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-slate-900 hover:bg-slate-800 crisp" data-testid="create-po-btn">
                <Plus className="w-4 h-4 mr-2" /> New PO
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto crisp">
              <DialogHeader>
                <DialogTitle className="font-display">Create Purchase Order</DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>PO Number *</Label>
                  <Input value={form.po_number} onChange={e => update("po_number", e.target.value)} className="crisp" data-testid="po-number-input" />
                </div>
                <div>
                  <Label>Customer Name</Label>
                  <Input value={form.customer_name} onChange={e => update("customer_name", e.target.value)} className="crisp" />
                </div>
                <div>
                  <Label>Color *</Label>
                  <Input value={form.color} onChange={e => update("color", e.target.value)} className="crisp" data-testid="po-color-input" />
                </div>
                <div>
                  <Label>Design Code *</Label>
                  <Input value={form.design_code} onChange={e => update("design_code", e.target.value)} className="crisp font-mono" data-testid="po-design-code-input" />
                </div>
                <div>
                  <Label>Fabric Quality</Label>
                  <Input value={form.fabric_quality} onChange={e => update("fabric_quality", e.target.value)} className="crisp" />
                </div>
                <div>
                  <Label>Fabric Rate (₹/m)</Label>
                  <Input type="number" value={form.fabric_rate} onChange={e => update("fabric_rate", e.target.value)} className="crisp" />
                </div>
                <div>
                  <Label>Fabric Meters (Inward) *</Label>
                  <Input type="number" value={form.fabric_meters} onChange={e => update("fabric_meters", e.target.value)} className="crisp" data-testid="po-meters-input" />
                </div>
                <div className="flex items-center gap-3 pt-6">
                  <Switch checked={form.embroidery_required} onCheckedChange={v => update("embroidery_required", v)} data-testid="po-embroidery-switch" />
                  <Label>Embroidery Required</Label>
                </div>
                <div className="md:col-span-2">
                  <Label>Notes</Label>
                  <Textarea value={form.notes} onChange={e => update("notes", e.target.value)} className="crisp" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 mt-2">
                <ImageDrop label="Dyeing Reference" value={form.image_dyeing} onChange={v => update("image_dyeing", v)} testid="po-img-dyeing" />
                <ImageDrop label="Printing Reference" value={form.image_printing} onChange={v => update("image_printing", v)} testid="po-img-printing" />
                <ImageDrop label="Embroidery Reference" value={form.image_embroidery} onChange={v => update("image_embroidery", v)} testid="po-img-embroidery" />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setOpen(false)} className="crisp">Cancel</Button>
                <Button onClick={submit} className="bg-blue-700 hover:bg-blue-800 crisp" data-testid="po-submit-btn">Create PO</Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="p-8">
        <div className="bg-white border border-slate-200 crisp">
          <table className="w-full tbl-dense" data-testid="pos-table">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-4">PO #</th>
                <th className="text-left px-4">Customer</th>
                <th className="text-left px-4">Color / Design</th>
                <th className="text-left px-4">Fabric</th>
                <th className="text-left px-4">Embroidery</th>
                <th className="text-left px-4">Status</th>
                <th className="text-left px-4">Action</th>
              </tr>
            </thead>
            <tbody>
              {pos.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-500 text-sm">No POs yet. Click "New PO" to begin.</td></tr>
              )}
              {pos.map(p => (
                <tr key={p.id} className="even:bg-slate-50/60 hover:bg-blue-50/30 border-t border-slate-100">
                  <td className="px-4 font-mono text-xs">{p.po_number}</td>
                  <td className="px-4 text-sm">{p.customer_name || "-"}</td>
                  <td className="px-4">
                    <div className="text-sm font-medium">{p.color}</div>
                    <div className="text-[11px] text-slate-500 font-mono">{p.design_code}</div>
                  </td>
                  <td className="px-4 text-sm font-mono">
                    {p.fabric_in_stock}m / {p.fabric_meters}m
                  </td>
                  <td className="px-4 text-xs">
                    <span className={p.embroidery_required ? "text-blue-700 font-medium" : "text-slate-500"}>
                      {p.embroidery_required ? "Required" : "No"}
                    </span>
                  </td>
                  <td className="px-4"><StatusBadge status={p.status} /></td>
                  <td className="px-4">
                    <Button variant="ghost" size="sm" onClick={() => setView(p)} className="crisp h-7 text-xs">
                      <Eye className="w-3 h-3 mr-1" /> View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={!!view} onOpenChange={() => setView(null)}>
        <DialogContent className="max-w-3xl crisp">
          <DialogHeader>
            <DialogTitle className="font-display">PO {view?.po_number}</DialogTitle>
          </DialogHeader>
          {view && (
            <div className="space-y-3 text-sm">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {[
                  ["Color", view.color], ["Design", view.design_code],
                  ["Fabric Quality", view.fabric_quality], ["Rate", `₹${view.fabric_rate}`],
                  ["Fabric Inward", `${view.fabric_meters}m`], ["In Stock", `${view.fabric_in_stock}m`],
                  ["Ready to Cut", `${view.fabric_ready_to_cut}m`], ["At Vendor", `${view.fabric_with_vendor}m`],
                  ["Status", view.status],
                ].map(([k, v]) => (
                  <div key={k} className="border border-slate-200 p-2 crisp">
                    <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{k}</p>
                    <p className="text-sm font-medium mt-0.5">{v ?? "-"}</p>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-3">
                {["image_dyeing", "image_printing", "image_embroidery"].map((k) => (
                  view[k] ? <img key={k} src={view[k]} className="border border-slate-200 crisp w-full h-32 object-cover" alt={k} /> :
                    <div key={k} className="border border-dashed border-slate-300 crisp h-32 flex items-center justify-center text-xs text-slate-400">{k.replace("image_", "")}</div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
