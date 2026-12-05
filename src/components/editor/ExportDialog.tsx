import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Download, FileCode, FileJson, FileText } from "lucide-react";
import { toast } from "sonner";
import { fetchAllListItems } from '@/lib/listItems';
import { filterByCategory, type CategoryScope } from '@/lib/listData';
import { CategorySelect, type Category } from './CategorySelect';
import { generateLuaExport, generateJsonExport, ParsedItem } from "@/lib/fileParser";

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listaId: string;
  listaNome: string;
  categories: Category[];
  initialScope?: CategoryScope;
}

export const ExportDialog = ({ open, onOpenChange, listaId, listaNome, categories, initialScope = 'all' }: ExportDialogProps) => {
  const [format, setFormat] = useState<'lua' | 'json' | 'txt'>('lua');
  const [loading, setLoading] = useState(false);
  const [scope, setScope] = useState<CategoryScope>(initialScope);

  const handleExport = async () => {
    setLoading(true);
    try {
      const items = filterByCategory(await fetchAllListItems(listaId), scope);
      
      const pictures: ParsedItem[] = items
        .filter(i => i.media_type === 'picture')
        .map(i => ({ key: i.key, label: i.label, url: i.image, mediaType: 'picture' }));
      
      const gifs: ParsedItem[] = items
        .filter(i => i.media_type === 'gif')
        .map(i => ({ key: i.key, label: i.label, url: i.image, mediaType: 'gif' }));
      
      const videos: ParsedItem[] = items
        .filter(i => i.media_type === 'video')
        .map(i => ({ key: i.key, label: i.label, url: i.image, mediaType: 'video' }));

      let content: string;
      let filename: string;
      
      switch (format) {
        case 'lua':
          content = generateLuaExport(pictures, gifs, videos);
          filename = `${listaNome.replace(/\s+/g, '_')}_export.lua`;
          break;
        case 'json':
          content = JSON.stringify(generateJsonExport(pictures, gifs, videos), null, 2);
          filename = `${listaNome.replace(/\s+/g, '_')}_export.json`;
          break;
        case 'txt':
          content = generateLuaExport(pictures, gifs, videos);
          filename = `${listaNome.replace(/\s+/g, '_')}_export.txt`;
          break;
      }

      if (scope !== 'all') {
        const suffix = scope === 'none' ? 'sem_categoria' : scope.slice('category:'.length).replace(/[^\p{L}\p{N}_-]+/gu, '_');
        filename = filename.replace('_export.', `_${suffix}_export.`);
      }
      const blob = new Blob([content], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast.success(`Ficheiro ${filename} exportado com ${items.length} itens!`);
      onOpenChange(false);
    } catch (error: any) {
      toast.error("Erro ao exportar: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
            Exportar Lista
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="export-category">Exportar</Label>
            <CategorySelect id="export-category" allowAll categories={categories} value={scope} onChange={setScope} disabled={loading} />
          </div>
          <div>
            <Label className="text-sm font-medium mb-3 block">Formato do ficheiro</Label>
            <RadioGroup value={format} onValueChange={(v) => setFormat(v as 'lua' | 'json' | 'txt')}>
              <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                <RadioGroupItem value="lua" id="lua" />
                <Label htmlFor="lua" className="flex items-center gap-2 cursor-pointer flex-1">
                  <FileCode className="h-4 w-4 text-orange-500" />
                  <div>
                    <div className="font-medium">Lua (.lua)</div>
                    <div className="text-xs text-muted-foreground">Compatível com FiveM</div>
                  </div>
                </Label>
              </div>
              <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                <RadioGroupItem value="json" id="json" />
                <Label htmlFor="json" className="flex items-center gap-2 cursor-pointer flex-1">
                  <FileJson className="h-4 w-4 text-blue-500" />
                  <div>
                    <div className="font-medium">JSON (.json)</div>
                    <div className="text-xs text-muted-foreground">Formato universal</div>
                  </div>
                </Label>
              </div>
              <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                <RadioGroupItem value="txt" id="txt" />
                <Label htmlFor="txt" className="flex items-center gap-2 cursor-pointer flex-1">
                  <FileText className="h-4 w-4 text-gray-500" />
                  <div>
                    <div className="font-medium">Text (.txt)</div>
                    <div className="text-xs text-muted-foreground">Texto simples (formato Lua)</div>
                  </div>
                </Label>
              </div>
            </RadioGroup>
          </div>

          <Button onClick={handleExport} disabled={loading} className="w-full">
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                A exportar...
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" />
                Exportar
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
