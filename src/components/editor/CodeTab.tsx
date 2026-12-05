import { useEffect, useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fetchAllListItems, fetchListCategories } from '@/lib/listItems';
import { filterByCategory, type CategoryScope } from '@/lib/listData';
import { CategorySelect, type Category } from './CategorySelect';
import { toast } from "sonner";
import { Copy, Download, FileJson, FileCode, Search, FileText } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { generateLuaExport, generateJsonExport, ParsedItem } from "@/lib/fileParser";

interface CodeTabProps {
  listaId: string;
  listaNome?: string;
}

interface Item {
  key: string;
  label: string;
  image: string;
  media_type: string;
  category?: string | null;
}

export const CodeTab = ({ listaId, listaNome = "lista" }: CodeTabProps) => {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [scope, setScope] = useState<CategoryScope>('all');

  useEffect(() => {
    loadData();
  }, [listaId]);

  const loadData = async () => {
    try {
      const [data, categoryData] = await Promise.all([fetchAllListItems(listaId), fetchListCategories(listaId)]);
      setItems(data);
      setCategories(categoryData);
    } catch (error: any) {
      toast.error("Erro ao carregar dados: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = useMemo(() => {
    const scopedItems = filterByCategory(items, scope);
    if (!searchQuery.trim()) return scopedItems;
    
    const query = searchQuery.toLowerCase();
    return scopedItems.filter(
      (item) =>
        item.label.toLowerCase().includes(query) ||
        item.key.toLowerCase().includes(query) ||
        item.image.toLowerCase().includes(query)
    );
  }, [items, searchQuery, scope]);

  const pictures: ParsedItem[] = filteredItems
    .filter(i => i.media_type === 'picture')
    .map(i => ({ key: i.key, label: i.label, url: i.image, mediaType: 'picture' }));
  
  const gifs: ParsedItem[] = filteredItems
    .filter(i => i.media_type === 'gif')
    .map(i => ({ key: i.key, label: i.label, url: i.image, mediaType: 'gif' }));
  
  const videos: ParsedItem[] = filteredItems
    .filter(i => i.media_type === 'video')
    .map(i => ({ key: i.key, label: i.label, url: i.image, mediaType: 'video' }));

  const luaCode = generateLuaExport(pictures, gifs, videos);
  const jsonData = generateJsonExport(pictures, gifs, videos);
  const jsonCode = JSON.stringify(jsonData, null, 2);

  const copyToClipboard = (code: string, format: string) => {
    navigator.clipboard.writeText(code);
    toast.success(`Código ${format} copiado!`);
  };

  const downloadFile = (code: string, extension: string) => {
    const filename = `${listaNome.replace(/\s+/g, '_')}_export.${extension}`;
    const blob = new Blob([code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Ficheiro ${filename} descarregado!`);
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-muted-foreground">A gerar código...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="card-glass p-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-lg font-semibold">💻 Exportar Base de Dados</h3>
            <p className="text-sm text-muted-foreground">
              {pictures.length} imagens • {gifs.length} gifs • {videos.length} vídeos
              {searchQuery && ` (filtrado de ${items.length} total)`}
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Pesquisar no código..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <div className="max-w-sm mb-4">
          <CategorySelect allowAll categories={categories} value={scope} onChange={setScope} />
        </div>
        <Tabs defaultValue="lua" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="lua" className="flex items-center gap-2">
              <FileCode className="h-4 w-4" />
              Lua
            </TabsTrigger>
            <TabsTrigger value="json" className="flex items-center gap-2">
              <FileJson className="h-4 w-4" />
              JSON
            </TabsTrigger>
            <TabsTrigger value="txt" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              TXT
            </TabsTrigger>
          </TabsList>

          <TabsContent value="lua" className="space-y-3">
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(luaCode, "Lua")}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copiar
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadFile(luaCode, "lua")}
              >
                <Download className="mr-2 h-4 w-4" />
                Descarregar .lua
              </Button>
            </div>
            <pre className="bg-background/50 p-4 rounded-lg overflow-x-auto text-xs max-h-96">
              <code>{luaCode}</code>
            </pre>
          </TabsContent>

          <TabsContent value="json" className="space-y-3">
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(jsonCode, "JSON")}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copiar
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadFile(jsonCode, "json")}
              >
                <Download className="mr-2 h-4 w-4" />
                Descarregar .json
              </Button>
            </div>
            <pre className="bg-background/50 p-4 rounded-lg overflow-x-auto text-xs max-h-96">
              <code>{jsonCode}</code>
            </pre>
          </TabsContent>

          <TabsContent value="txt" className="space-y-3">
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(luaCode, "TXT")}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copiar
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadFile(luaCode, "txt")}
              >
                <Download className="mr-2 h-4 w-4" />
                Descarregar .txt
              </Button>
            </div>
            <pre className="bg-background/50 p-4 rounded-lg overflow-x-auto text-xs max-h-96">
              <code>{luaCode}</code>
            </pre>
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
};
