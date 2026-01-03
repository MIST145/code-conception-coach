import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, FileUp, Image, Film, Video } from "lucide-react";
import { toast } from "sonner";
import { MediaGrid } from "./MediaGrid";
import { ItemDetailDialog } from "./ItemDetailDialog";
import { ImportFileDialog } from "@/components/ImportFileDialog";

interface Item {
  id: string;
  key: string;
  label: string;
  image: string;
  media_type: string;
  created_at: string;
}

interface GalleryTabProps {
  listaId: string;
}

export const GalleryTab = ({ listaId }: GalleryTabProps) => {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("pictures");

  useEffect(() => {
    loadItems();
  }, [listaId]);

  const loadItems = async () => {
    try {
      const { data, error } = await supabase
        .from("items")
        .select("*")
        .eq("lista_id", listaId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setItems(data || []);
    } catch (error: any) {
      toast.error("Erro ao carregar items: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const filterItems = (mediaType: string) => {
    let filtered = items.filter(item => item.media_type === mediaType);
    
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.label.toLowerCase().includes(query) ||
          item.key.toLowerCase().includes(query)
      );
    }
    
    return filtered;
  };

  const deleteItem = async (itemId: string, itemLabel: string) => {
    if (!confirm(`Tem certeza que deseja eliminar "${itemLabel}"?`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from("items")
        .delete()
        .eq("id", itemId);

      if (error) throw error;
      toast.success("Item eliminado!");
      loadItems();
    } catch (error: any) {
      toast.error("Erro ao eliminar item: " + error.message);
    }
  };

  const pictures = filterItems('picture');
  const gifs = filterItems('gif');
  const videos = filterItems('video');

  const totalPictures = items.filter(i => i.media_type === 'picture').length;
  const totalGifs = items.filter(i => i.media_type === 'gif').length;
  const totalVideos = items.filter(i => i.media_type === 'video').length;

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-muted-foreground">A carregar items...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Actions Bar */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Pesquisar items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button onClick={() => setImportDialogOpen(true)}>
          <FileUp className="mr-2 h-4 w-4" />
          Importar
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="card-glass p-4 text-center">
          <div className="text-2xl font-bold">{items.length}</div>
          <div className="text-sm text-muted-foreground">Total</div>
        </Card>
        <Card className="card-glass p-4 text-center">
          <div className="text-2xl font-bold text-blue-400">{totalPictures}</div>
          <div className="text-sm text-muted-foreground">Imagens</div>
        </Card>
        <Card className="card-glass p-4 text-center">
          <div className="text-2xl font-bold text-purple-400">{totalGifs}</div>
          <div className="text-sm text-muted-foreground">GIFs</div>
        </Card>
        <Card className="card-glass p-4 text-center">
          <div className="text-2xl font-bold text-green-400">{totalVideos}</div>
          <div className="text-sm text-muted-foreground">Vídeos</div>
        </Card>
      </div>

      {/* Media Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger value="pictures" className="flex items-center gap-2">
            <Image className="h-4 w-4" />
            Imagens ({pictures.length})
          </TabsTrigger>
          <TabsTrigger value="gifs" className="flex items-center gap-2">
            <Film className="h-4 w-4" />
            GIFs ({gifs.length})
          </TabsTrigger>
          <TabsTrigger value="videos" className="flex items-center gap-2">
            <Video className="h-4 w-4" />
            Vídeos ({videos.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pictures">
          <MediaGrid
            items={pictures}
            mediaType="picture"
            onItemClick={setSelectedItem}
            onDelete={deleteItem}
            emptyMessage="Sem imagens"
            emptyIcon="🖼️"
          />
        </TabsContent>

        <TabsContent value="gifs">
          <MediaGrid
            items={gifs}
            mediaType="gif"
            onItemClick={setSelectedItem}
            onDelete={deleteItem}
            emptyMessage="Sem GIFs"
            emptyIcon="🎞️"
          />
        </TabsContent>

        <TabsContent value="videos">
          <MediaGrid
            items={videos}
            mediaType="video"
            onItemClick={setSelectedItem}
            onDelete={deleteItem}
            emptyMessage="Sem vídeos"
            emptyIcon="🎬"
          />
        </TabsContent>
      </Tabs>

      <ImportFileDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        listaId={listaId}
        onSuccess={loadItems}
      />

      {selectedItem && (
        <ItemDetailDialog
          item={selectedItem}
          open={!!selectedItem}
          onOpenChange={(open) => !open && setSelectedItem(null)}
          onSuccess={loadItems}
        />
      )}
    </div>
  );
};
