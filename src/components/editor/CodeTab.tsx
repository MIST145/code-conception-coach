import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Copy, Download } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface CodeTabProps {
  listaId: string;
}

interface Item {
  key: string;
  label: string;
  image: string;
}

interface Album {
  id: string;
  name: string;
}

interface AlbumItem {
  album_id: string;
  item_key: string;
}

export const CodeTab = ({ listaId }: CodeTabProps) => {
  const [items, setItems] = useState<Item[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [albumItems, setAlbumItems] = useState<AlbumItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [listaId]);

  const loadData = async () => {
    try {
      const [itemsRes, albumsRes, albumItemsRes] = await Promise.all([
        supabase.from("items").select("key, label, image").eq("lista_id", listaId),
        supabase.from("albums").select("id, name").eq("lista_id", listaId),
        supabase.from("album_items").select("album_id, item_key"),
      ]);

      if (itemsRes.error) throw itemsRes.error;
      if (albumsRes.error) throw albumsRes.error;
      if (albumItemsRes.error) throw albumItemsRes.error;

      setItems(itemsRes.data || []);
      setAlbums(albumsRes.data || []);
      setAlbumItems(albumItemsRes.data || []);
    } catch (error: any) {
      toast.error("Erro ao carregar dados: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const generateOldFormat = () => {
    let code = "return {\n";
    items.forEach((item) => {
      code += `    ["${item.key}"] = {label = "${item.label}", weight = 1, stack = true, close = true, description = ""},\n`;
    });
    code += "}";
    return code;
  };

  const generateNewFormat = () => {
    let code = "return {\n";
    code += "    Items = {\n";
    items.forEach((item) => {
      code += `        ["${item.key}"] = {\n`;
      code += `            label = "${item.label}",\n`;
      code += `            weight = 1,\n`;
      code += `            stack = true,\n`;
      code += `            close = true,\n`;
      code += `            description = ""\n`;
      code += `        },\n`;
    });
    code += "    },\n\n";

    if (albums.length > 0) {
      code += "    Albums = {\n";
      albums.forEach((album) => {
        const albumItemKeys = albumItems
          .filter((ai) => ai.album_id === album.id)
          .map((ai) => ai.item_key);

        code += `        ["${album.name.toLowerCase().replace(/\s+/g, "_")}"] = {\n`;
        code += `            label = "${album.name}",\n`;
        code += `            items = {`;
        albumItemKeys.forEach((key, idx) => {
          code += `"${key}"`;
          if (idx < albumItemKeys.length - 1) code += ", ";
        });
        code += `}\n`;
        code += `        },\n`;
      });
      code += "    }\n";
    }

    code += "}";
    return code;
  };

  const copyToClipboard = (code: string, format: string) => {
    navigator.clipboard.writeText(code);
    toast.success(`Código ${format} copiado!`);
  };

  const downloadFile = (code: string, format: string) => {
    const blob = new Blob([code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `items_${format.toLowerCase()}.lua`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Ficheiro ${format} descarregado!`);
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-muted-foreground">A gerar código...</p>
      </div>
    );
  }

  const oldFormatCode = generateOldFormat();
  const newFormatCode = generateNewFormat();

  return (
    <div className="space-y-4">
      <Card className="card-glass p-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold">💻 Código Lua Gerado</h3>
            <p className="text-sm text-muted-foreground">
              {items.length} items • {albums.length} álbuns
            </p>
          </div>
        </div>

        <Tabs defaultValue="new" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="new">Formato Novo (com Álbuns)</TabsTrigger>
            <TabsTrigger value="old">Formato Antigo</TabsTrigger>
          </TabsList>

          <TabsContent value="new" className="space-y-3">
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(newFormatCode, "Novo")}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copiar
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadFile(newFormatCode, "Novo")}
              >
                <Download className="mr-2 h-4 w-4" />
                Descarregar .lua
              </Button>
            </div>
            <pre className="bg-background/50 p-4 rounded-lg overflow-x-auto text-xs">
              <code>{newFormatCode}</code>
            </pre>
          </TabsContent>

          <TabsContent value="old" className="space-y-3">
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => copyToClipboard(oldFormatCode, "Antigo")}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copiar
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadFile(oldFormatCode, "Antigo")}
              >
                <Download className="mr-2 h-4 w-4" />
                Descarregar .lua
              </Button>
            </div>
            <pre className="bg-background/50 p-4 rounded-lg overflow-x-auto text-xs">
              <code>{oldFormatCode}</code>
            </pre>
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
};
