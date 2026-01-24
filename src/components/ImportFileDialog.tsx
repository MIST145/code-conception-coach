import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { FileUp, FileJson, FileText, FileCode } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { parseFile } from "@/lib/fileParser";
import { ConflictResolutionDialog } from "@/components/editor/ConflictResolutionDialog";

interface ImportFileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listaId: string;
  onSuccess: () => void;
}

interface ConflictItem {
  key: string;
  label: string;
  mediaType: 'picture' | 'gif' | 'video';
  existingUrl: string;
  newUrl: string;
  resolution: 'keep_existing' | 'use_new' | 'rename_new';
}

interface ParsedItem {
  key: string;
  label: string;
  url: string;
  mediaType: string;
}

export const ImportFileDialog = ({
  open,
  onOpenChange,
  listaId,
  onSuccess,
}: ImportFileDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"merge" | "replace">("merge");
  const [conflicts, setConflicts] = useState<ConflictItem[]>([]);
  const [conflictDialogOpen, setConflictDialogOpen] = useState(false);
  const [pendingItems, setPendingItems] = useState<ParsedItem[]>([]);
  const [nonConflictItems, setNonConflictItems] = useState<ParsedItem[]>([]);

  const buildParsedItems = (content: string, filename: string): ParsedItem[] => {
    const parsed = parseFile(content, filename);
    return [
      ...parsed.pictures.map(item => ({
        key: item.key,
        label: item.label,
        url: item.url,
        mediaType: 'picture'
      })),
      ...parsed.gifs.map(item => ({
        key: item.key,
        label: item.label,
        url: item.url,
        mediaType: 'gif'
      })),
      ...parsed.videos.map(item => ({
        key: item.key,
        label: item.label,
        url: item.url,
        mediaType: 'video'
      }))
    ];
  };

  const generateUniqueKey = (baseKey: string, existingKeys: Set<string>): string => {
    let counter = 1;
    let newKey = `${baseKey}_${counter}`;
    while (existingKeys.has(newKey)) {
      counter++;
      newKey = `${baseKey}_${counter}`;
    }
    return newKey;
  };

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
      const allParsedItems = buildParsedItems(content, file.name);
      
      if (allParsedItems.length === 0) {
        toast.error("Nenhum item encontrado no ficheiro");
        setLoading(false);
        return;
      }

      if (mode === "replace") {
        // Replace mode: delete existing items and insert all
        await supabase.from("items").delete().eq("lista_id", listaId);
        await insertItems(allParsedItems);
        onOpenChange(false);
        onSuccess();
      } else {
        // Merge mode: check for conflicts
        const { data: existingItems, error } = await supabase
          .from("items")
          .select("key, image")
          .eq("lista_id", listaId);

        if (error) throw error;

        const existingKeysMap = new Map<string, string>();
        (existingItems || []).forEach(item => {
          existingKeysMap.set(item.key, item.image);
        });

        // Detect duplicates inside the import itself
        const seenInImport = new Map<string, ParsedItem>();

        const conflictItems: ConflictItem[] = [];
        const noConflictItems: ParsedItem[] = [];

        allParsedItems.forEach(item => {
          const prevImported = seenInImport.get(item.key);
          if (prevImported) {
            conflictItems.push({
              key: item.key,
              label: item.label,
              mediaType: item.mediaType as any,
              existingUrl: prevImported.url,
              newUrl: item.url,
              resolution: 'keep_existing'
            });
            return;
          }
          seenInImport.set(item.key, item);

          if (existingKeysMap.has(item.key)) {
            conflictItems.push({
              key: item.key,
              label: item.label,
              mediaType: item.mediaType as any,
              existingUrl: existingKeysMap.get(item.key) || '',
              newUrl: item.url,
              resolution: 'keep_existing'
            });
          } else {
            noConflictItems.push(item);
          }
        });

        if (conflictItems.length > 0) {
          // Show conflict resolution dialog
          setConflicts(conflictItems);
          setPendingItems(allParsedItems);
          setNonConflictItems(noConflictItems);
          setConflictDialogOpen(true);
        } else {
          // No conflicts, just insert all
          await insertItems(allParsedItems);
          onOpenChange(false);
          onSuccess();
        }
      }
    } catch (error: any) {
      toast.error("Erro ao importar ficheiro: " + error.message);
    } finally {
      setLoading(false);
      event.target.value = '';
    }
  };

  const insertItems = async (items: ParsedItem[]) => {
    if (items.length === 0) return;

    // Safety net: normalize keys to avoid any unique constraint violation
    const { data: existingItems } = await supabase
      .from("items")
      .select("key")
      .eq("lista_id", listaId);
    const existingKeys = new Set((existingItems || []).map(i => i.key));

    const normalized: ParsedItem[] = items.map((item) => {
      if (!existingKeys.has(item.key)) {
        existingKeys.add(item.key);
        return item;
      }
      const uniqueKey = generateUniqueKey(item.key, existingKeys);
      existingKeys.add(uniqueKey);
      return {
        ...item,
        key: uniqueKey,
        label: `${item.label} (cópia)`
      };
    });

    const dbItems = normalized.map(item => ({
      lista_id: listaId,
      key: item.key,
      label: item.label,
      image: item.url,
      media_type: item.mediaType
    }));

    const { error } = await supabase.from("items").insert(dbItems);
    if (error) throw error;

    const pictures = normalized.filter(i => i.mediaType === 'picture').length;
    const gifs = normalized.filter(i => i.mediaType === 'gif').length;
    const videos = normalized.filter(i => i.mediaType === 'video').length;

    toast.success(
      `Importado: ${pictures} imagens, ${gifs} gifs, ${videos} vídeos`
    );
  };

  const handleConflictResolve = async (resolvedConflicts: ConflictItem[]) => {
    setLoading(true);
    setConflictDialogOpen(false);

    try {
      // Get existing keys for generating unique names
      const { data: existingItems } = await supabase
        .from("items")
        .select("key")
        .eq("lista_id", listaId);

      const existingKeys = new Set((existingItems || []).map(i => i.key));

      const itemsToInsert: ParsedItem[] = [...nonConflictItems];
      const itemsToUpdate: { key: string; url: string }[] = [];

      for (const conflict of resolvedConflicts) {
        const originalItem = pendingItems.find(
          p => p.key === conflict.key && p.url === conflict.newUrl && p.mediaType === conflict.mediaType
        );
        if (!originalItem) continue;

        switch (conflict.resolution) {
          case 'keep_existing':
            // Do nothing, keep the existing item
            break;
          case 'use_new':
            // Update existing item with new URL
            itemsToUpdate.push({
              key: conflict.key,
              url: conflict.newUrl
            });
            break;
          case 'rename_new':
            // Generate a unique key and insert as new
            const newKey = generateUniqueKey(conflict.key, existingKeys);
            existingKeys.add(newKey);
            itemsToInsert.push({
              ...originalItem,
              key: newKey,
              label: `${originalItem.label} (cópia)`
            });
            break;
        }
      }

      // Perform updates
      for (const update of itemsToUpdate) {
        const { error } = await supabase
          .from("items")
          .update({ image: update.url })
          .eq("lista_id", listaId)
          .eq("key", update.key);
        if (error) throw error;
      }

      // Insert new items
      await insertItems(itemsToInsert);

      if (itemsToUpdate.length > 0) {
        toast.success(`${itemsToUpdate.length} items atualizados`);
      }

      setConflicts([]);
      setPendingItems([]);
      setNonConflictItems([]);
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      toast.error("Erro ao resolver conflitos: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConflictCancel = () => {
    setConflicts([]);
    setPendingItems([]);
    setNonConflictItems([]);
  };

  return (
    <>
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

      <ConflictResolutionDialog
        open={conflictDialogOpen}
        onOpenChange={setConflictDialogOpen}
        conflicts={conflicts}
        onResolve={handleConflictResolve}
        onCancel={handleConflictCancel}
      />
    </>
  );
};
