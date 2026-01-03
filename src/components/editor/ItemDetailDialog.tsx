import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Item {
  id: string;
  key: string;
  label: string;
  image: string;
  media_type: string;
}

interface ItemDetailDialogProps {
  item: Item;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export const ItemDetailDialog = ({ item, open, onOpenChange, onSuccess }: ItemDetailDialogProps) => {
  const [key, setKey] = useState(item.key);
  const [label, setLabel] = useState(item.label);
  const [image, setImage] = useState(item.image);
  const [mediaType, setMediaType] = useState(item.media_type);
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from("items")
        .update({
          key: key.trim(),
          label: label.trim(),
          image: image.trim(),
          media_type: mediaType,
        })
        .eq("id", item.id);

      if (error) throw error;
      toast.success("Item atualizado!");
      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      toast.error("Erro ao atualizar: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar Item</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Preview */}
          <div className="aspect-video bg-muted/20 rounded-lg overflow-hidden flex items-center justify-center">
            {mediaType === 'video' ? (
              <video src={image} controls className="w-full h-full object-contain" />
            ) : (
              <img 
                src={image} 
                alt={label} 
                className="w-full h-full object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect fill='%23333' width='100' height='100'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%23666' font-size='40'%3E❌%3C/text%3E%3C/svg%3E";
                }}
              />
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-key">Key (Model)</Label>
            <Input 
              id="edit-key" 
              value={key} 
              onChange={(e) => setKey(e.target.value)} 
              disabled={loading} 
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-label">Label</Label>
            <Input 
              id="edit-label" 
              value={label} 
              onChange={(e) => setLabel(e.target.value)} 
              disabled={loading} 
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-image">URL da Imagem/Vídeo</Label>
            <Input 
              id="edit-image" 
              value={image} 
              onChange={(e) => setImage(e.target.value)} 
              disabled={loading} 
            />
          </div>

          <div className="space-y-2">
            <Label>Tipo de Media</Label>
            <Select value={mediaType} onValueChange={setMediaType} disabled={loading}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="picture">Imagem</SelectItem>
                <SelectItem value="gif">GIF</SelectItem>
                <SelectItem value="video">Vídeo</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading ? "A guardar..." : "Guardar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
