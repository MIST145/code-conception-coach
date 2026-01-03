import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Copy, Download, FileJson, FileCode } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { generateLuaExport, generateJsonExport, ParsedItem } from "@/lib/fileParser";

interface CodeTabProps {
  listaId: string;
}

interface Item {
  key: string;
  label: string;
  image: string;
  media_type: string;
}

export const CodeTab = ({ listaId }: CodeTabProps) => {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [listaId]);

  const loadData = async () => {
    try {
      const { data, error } = await supabase
        .from("items")
        .select("key, label, image, media_type")
        .eq("lista_id", listaId);

      if (error) throw error;
      setItems(data || []);
    } catch (error: any) {
      toast.error("Erro ao carregar dados: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const pictures: ParsedItem[] = items
    .filter(i => i.media_type === 'picture')
    .map(i => ({ key: i.key, label: i.label, url: i.image, mediaType: 'picture' }));
  
  const gifs: ParsedItem[] = items
    .filter(i => i.media_type === 'gif')
    .map(i => ({ key: i.key, label: i.label, url: i.image, mediaType: 'gif' }));
  
  const videos: ParsedItem[] = items
    .filter(i => i.media_type === 'video')
    .map(i => ({ key: i.key, label: i.label, url: i.image, mediaType: 'video' }));

  const luaCode = generateLuaExport(pictures, gifs, videos);
  const jsonData = generateJsonExport(pictures, gifs, videos);
  const jsonCode = JSON.stringify(jsonData, null, 2);

  const copyToClipboard = (code: string, format: string) => {
    navigator.clipboard.writeText(code);
    toast.success(`Código ${format} copiado!`);
  };

  const downloadFile = (code: string, filename: string) => {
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
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold">💻 Exportar Base de Dados</h3>
            <p className="text-sm text-muted-foreground">
              {pictures.length} imagens • {gifs.length} gifs • {videos.length} vídeos
            </p>
          </div>
        </div>

        <Tabs defaultValue="lua" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="lua" className="flex items-center gap-2">
              <FileCode className="h-4 w-4" />
              Lua
            </TabsTrigger>
            <TabsTrigger value="json" className="flex items-center gap-2">
              <FileJson className="h-4 w-4" />
              JSON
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
                onClick={() => downloadFile(luaCode, "database_export.lua")}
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
                onClick={() => downloadFile(jsonCode, "database_export.json")}
              >
                <Download className="mr-2 h-4 w-4" />
                Descarregar .json
              </Button>
            </div>
            <pre className="bg-background/50 p-4 rounded-lg overflow-x-auto text-xs max-h-96">
              <code>{jsonCode}</code>
            </pre>
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
};
