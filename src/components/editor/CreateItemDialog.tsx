import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface CreateItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listaId: string;
  onSuccess: () => void;
}

export const CreateItemDialog = ({ open, onOpenChange, listaId, onSuccess }: CreateItemDialogProps) => {
  const [key, setKey] = useState("");
  const [label, setLabel] = useState("");
  const [image, setImage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.from("items").insert({
        lista_id: listaId,
        key: key.trim(),
        label: label.trim(),
        image: image.trim(),
      });

      if (error) throw error;
      toast.success("Item criado!");
      setKey("");
      setLabel("");
      setImage("");
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      toast.error(error.code === "23505" ? "Key já existe" : error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Criar Novo Item</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="key">Key (Model) *</Label>
            <Input id="key" value={key} onChange={(e) => setKey(e.target.value)} required disabled={loading} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="label">Label *</Label>
            <Input id="label" value={label} onChange={(e) => setLabel(e.target.value)} required disabled={loading} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="image">Image URL *</Label>
            <Input id="image" type="url" value={image} onChange={(e) => setImage(e.target.value)} required disabled={loading} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" disabled={loading}>{loading ? "A criar..." : "Criar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
