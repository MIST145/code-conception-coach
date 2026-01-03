import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { FileUp, FileJson, FileText, FileCode } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { parseFile } from "@/lib/fileParser";

interface ImportFileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listaId: string;
  onSuccess: () => void;
}

export const ImportFileDialog = ({
  open,
  onOpenChange,
  listaId,
  onSuccess,
}: ImportFileDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"merge" | "replace">("merge");

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validExtensions = ['.lua', '.txt', '.json'];
    const ext = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
    
    if (!validExtensions.includes(ext)) {
      toast.error("Formato não suportado. Use .lua, .txt ou .json");
      return;
    }

    setLoading(true);

    try {
      const content = await file.text();
      const parsed = parseFile(content, file.name);

      const totalItems = parsed.pictures.length + parsed.gifs.length + parsed.videos.length;
      
      if (totalItems === 0) {
        toast.error("Nenhum item encontrado no ficheiro");
        setLoading(false);
        return;
      }

      // Replace mode: delete existing items
      if (mode === "replace") {
        await supabase.from("items").delete().eq("lista_id", listaId);
      }

      // Prepare all items for insertion
      const allItems = [
        ...parsed.pictures.map(item => ({
          lista_id: listaId,
          key: item.key,
          label: item.label,
          image: item.url,
          media_type: 'picture'
        })),
        ...parsed.gifs.map(item => ({
          lista_id: listaId,
          key: item.key,
          label: item.label,
          image: item.url,
          media_type: 'gif'
        })),
        ...parsed.videos.map(item => ({
          lista_id: listaId,
          key: item.key,
          label: item.label,
          image: item.url,
          media_type: 'video'
        }))
      ];

      if (allItems.length > 0) {
        const { error } = await supabase.from("items").insert(allItems);
        if (error) throw error;
      }

      toast.success(
        `Importado: ${parsed.pictures.length} imagens, ${parsed.gifs.length} gifs, ${parsed.videos.length} vídeos`
      );
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      toast.error("Erro ao importar ficheiro: " + error.message);
    } finally {
      setLoading(false);
      // Reset input
      event.target.value = '';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>📁 Importar Ficheiro</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex gap-2 justify-center text-sm text-muted-foreground">
            <span className="flex items-center gap-1"><FileCode className="h-4 w-4" /> .lua</span>
            <span className="flex items-center gap-1"><FileText className="h-4 w-4" /> .txt</span>
            <span className="flex items-center gap-1"><FileJson className="h-4 w-4" /> .json</span>
          </div>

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
            <Label htmlFor="file">Selecione o ficheiro</Label>
            <div className="flex items-center justify-center w-full">
              <label
                htmlFor="file"
                className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-accent/50 transition-colors border-border"
              >
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <FileUp className="w-8 h-8 mb-2 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    Clique para selecionar ficheiro
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    .lua, .txt ou .json
                  </p>
                </div>
                <input
                  id="file"
                  type="file"
                  className="hidden"
                  accept=".lua,.txt,.json"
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
