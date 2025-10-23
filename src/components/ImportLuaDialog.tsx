import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { FileUp } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

interface ImportLuaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listaId: string;
  onSuccess: () => void;
}

export const ImportLuaDialog = ({
  open,
  onOpenChange,
  listaId,
  onSuccess,
}: ImportLuaDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"merge" | "replace">("merge");

  const parseLuaFile = (content: string) => {
    const items: any[] = [];
    const albums: any[] = [];

    // Try to detect format
    const hasAlbums = content.includes("Albums");

    if (hasAlbums) {
      // New format with Albums
      const itemsMatch = content.match(/Items\s*=\s*\{([\s\S]*?)\},\s*Albums/);
      if (itemsMatch) {
        const itemsContent = itemsMatch[1];
        const itemRegex = /\["([^"]+)"\]\s*=\s*\{[^}]*label\s*=\s*"([^"]+)"[^}]*\}/g;
        let match;
        while ((match = itemRegex.exec(itemsContent)) !== null) {
          items.push({
            key: match[1],
            label: match[2],
            image: `https://cfx-nui-qb-inventory/html/images/${match[1]}.png`,
          });
        }
      }

      const albumsMatch = content.match(/Albums\s*=\s*\{([\s\S]*?)\}/);
      if (albumsMatch) {
        const albumsContent = albumsMatch[1];
        const albumRegex = /\["([^"]+)"\]\s*=\s*\{[^}]*label\s*=\s*"([^"]+)"[^}]*items\s*=\s*\{([^}]+)\}/g;
        let match;
        while ((match = albumRegex.exec(albumsContent)) !== null) {
          const albumKey = match[1];
          const albumLabel = match[2];
          const itemsStr = match[3];
          const itemKeys = itemsStr.match(/"([^"]+)"/g)?.map((k) => k.replace(/"/g, "")) || [];

          albums.push({
            name: albumLabel,
            items: itemKeys,
          });
        }
      }
    } else {
      // Old format without Albums
      const itemRegex = /\["([^"]+)"\]\s*=\s*\{[^}]*label\s*=\s*"([^"]+)"[^}]*\}/g;
      let match;
      while ((match = itemRegex.exec(content)) !== null) {
        items.push({
          key: match[1],
          label: match[2],
          image: `https://cfx-nui-qb-inventory/html/images/${match[1]}.png`,
        });
      }
    }

    return { items, albums };
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".lua")) {
      toast.error("Por favor selecione um ficheiro .lua");
      return;
    }

    setLoading(true);

    try {
      const content = await file.text();
      const { items, albums } = parseLuaFile(content);

      if (items.length === 0) {
        toast.error("Nenhum item encontrado no ficheiro");
        setLoading(false);
        return;
      }

      // Replace mode: delete existing items and albums
      if (mode === "replace") {
        await supabase.from("items").delete().eq("lista_id", listaId);
        await supabase.from("albums").delete().eq("lista_id", listaId);
      }

      // Insert items
      const itemsToInsert = items.map((item) => ({
        lista_id: listaId,
        ...item,
      }));

      const { error: itemsError } = await supabase.from("items").insert(itemsToInsert);
      if (itemsError) throw itemsError;

      // Insert albums if any
      if (albums.length > 0) {
        const albumsToInsert = albums.map((album) => ({
          lista_id: listaId,
          name: album.name,
        }));

        const { data: insertedAlbums, error: albumsError } = await supabase
          .from("albums")
          .insert(albumsToInsert)
          .select();

        if (albumsError) throw albumsError;

        // Insert album items
        const albumItemsToInsert: any[] = [];
        albums.forEach((album, idx) => {
          const albumId = insertedAlbums[idx].id;
          album.items.forEach((itemKey: string) => {
            albumItemsToInsert.push({
              album_id: albumId,
              item_key: itemKey,
            });
          });
        });

        if (albumItemsToInsert.length > 0) {
          const { error: albumItemsError } = await supabase
            .from("album_items")
            .insert(albumItemsToInsert);
          if (albumItemsError) throw albumItemsError;
        }
      }

      toast.success(
        `Importado: ${items.length} items${albums.length > 0 ? ` e ${albums.length} álbuns` : ""}`
      );
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      toast.error("Erro ao importar ficheiro: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>📁 Importar Ficheiro .lua</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Modo de Importação</Label>
            <RadioGroup value={mode} onValueChange={(v) => setMode(v as any)}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="merge" id="merge" />
                <Label htmlFor="merge" className="cursor-pointer">
                  Adicionar aos existentes (merge)
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="replace" id="replace" />
                <Label htmlFor="replace" className="cursor-pointer">
                  Substituir todos (replace)
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label htmlFor="file">Selecione o ficheiro .lua</Label>
            <div className="flex items-center justify-center w-full">
              <label
                htmlFor="file"
                className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-accent/50 transition-colors"
              >
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <FileUp className="w-8 h-8 mb-2 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    Clique para selecionar ficheiro .lua
                  </p>
                </div>
                <input
                  id="file"
                  type="file"
                  className="hidden"
                  accept=".lua"
                  onChange={handleFileUpload}
                  disabled={loading}
                />
              </label>
            </div>
          </div>

          {loading && (
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
              <p className="text-sm text-muted-foreground">A importar...</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
