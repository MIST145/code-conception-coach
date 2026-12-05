import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CategorySelect, type Category } from './CategorySelect';
import type { CategoryScope } from '@/lib/listData';

interface CreateItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listaId: string;
  defaultMediaType?: 'picture' | 'gif' | 'video';
  onSuccess: () => void;
  categories: Category[];
  defaultCategory?: string | null;
}

export const CreateItemDialog = ({ 
  open, 
  onOpenChange, 
  listaId, 
  defaultMediaType = 'picture',
  onSuccess,
  categories,
  defaultCategory = null,
}: CreateItemDialogProps) => {
  const [key, setKey] = useState("");
  const [label, setLabel] = useState("");
  const [image, setImage] = useState("");
  const [mediaType, setMediaType] = useState<string>(defaultMediaType);
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState<CategoryScope>(defaultCategory ? `category:${defaultCategory}` : 'none');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.from("items").insert({
        lista_id: listaId,
        key: key.trim(),
        label: label.trim(),
        image: image.trim(),
        media_type: mediaType,
        category: category === 'none' ? null : category.slice('category:'.length),
      });

      if (error) throw error;
      toast.success("Item criado!");
      setKey("");
      setLabel("");
      setImage("");
      setMediaType(defaultMediaType);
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
            <Input 
              id="key" 
              value={key} 
              onChange={(e) => setKey(e.target.value)} 
              placeholder="ex: weapon_pistol"
              required 
              disabled={loading} 
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="label">Label *</Label>
            <Input 
              id="label" 
              value={label} 
              onChange={(e) => setLabel(e.target.value)} 
              placeholder="ex: Pistola"
              required 
              disabled={loading} 
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="image">URL da Imagem/Vídeo *</Label>
            <Input 
              id="image" 
              type="url" 
              value={image} 
              onChange={(e) => setImage(e.target.value)} 
              placeholder="https://..."
              required 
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
            <div className="w-full space-y-2 mb-2">
              <Label htmlFor="create-category">Categoria</Label>
              <CategorySelect id="create-category" categories={categories} value={category} onChange={setCategory} disabled={loading} />
            </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "A criar..." : "Criar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
