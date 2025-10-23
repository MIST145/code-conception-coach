import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface CreateAlbumDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listaId: string;
  onSuccess: () => void;
}

export const CreateAlbumDialog = ({
  open,
  onOpenChange,
  listaId,
  onSuccess,
}: CreateAlbumDialogProps) => {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("Por favor preencha o nome do álbum");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.from("albums").insert({
        lista_id: listaId,
        name: name.trim(),
      });

      if (error) throw error;

      toast.success("Álbum criado com sucesso!");
      setName("");
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      toast.error("Erro ao criar álbum: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>🗂️ Criar Novo Álbum</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nome do Álbum</Label>
            <Input
              id="name"
              placeholder="Ex: Armas, Comidas, Ferramentas..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={50}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "A criar..." : "Criar Álbum"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
