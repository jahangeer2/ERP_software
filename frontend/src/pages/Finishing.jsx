import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { PackageCheck } from "lucide-react";

const TASKS = ["chain", "button", "collar", "laces", "press"];

export default function Finishing() {
  const [list, setList] = useState([]);
  const load = () => api.get("/finishing").then(r => setList(r.data));
  useEffect(() => { load(); }, []);

  const toggle = async (id, task, done) => {
    try {
      await api.post("/finishing/task", { finishing_id: id, task, done });
      load();
    } catch (e) { toast.error("Failed"); }
  };

  const pack = async (id) => {
    try {
      await api.post(`/finishing/${id}/pack`);
      toast.success("Marked Packed");
      load();
    } catch (e) { toast.error(e.response?.data?.detail || "Failed"); }
  };

  return (
    <>
      <PageHeader
        kicker="Module 06"
        title="Finishing"
        subtitle="Track Chain, Button, Collar, Laces and Press tasks. All required before packing."
      />
      <div className="p-8">
        <div className="bg-white border border-slate-200 crisp">
          <table className="w-full tbl-dense" data-testid="finishing-table">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-4">PO #</th>
                <th className="text-right px-4">Pieces</th>
                {TASKS.map(t => <th key={t} className="text-center px-4 capitalize">{t}</th>)}
                <th className="text-left px-4">Status</th>
                <th className="text-left px-4">Action</th>
              </tr>
            </thead>
            <tbody>
              {list.length === 0 && <tr><td colSpan={9} className="px-4 py-12 text-center text-slate-500 text-sm">No items pending finishing.</td></tr>}
              {list.map(f => {
                const allDone = TASKS.every(t => f.tasks?.[t]);
                return (
                  <tr key={f.id} className="even:bg-slate-50/60 border-t border-slate-100">
                    <td className="px-4 font-mono text-xs">{f.po_number}</td>
                    <td className="px-4 text-right font-mono text-sm">{f.pieces}</td>
                    {TASKS.map(t => (
                      <td key={t} className="px-4 text-center">
                        <Checkbox
                          checked={!!f.tasks?.[t]}
                          onCheckedChange={(v) => toggle(f.id, t, !!v)}
                          data-testid={`fin-${f.id}-${t}`}
                          className="crisp"
                        />
                      </td>
                    ))}
                    <td className="px-4"><StatusBadge status={f.status} /></td>
                    <td className="px-4">
                      <Button size="sm" disabled={!allDone} onClick={() => pack(f.id)}
                              className="crisp h-7 text-xs bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40"
                              data-testid={`fin-pack-${f.id}`}>
                        <PackageCheck className="w-3 h-3 mr-1" /> Pack
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
