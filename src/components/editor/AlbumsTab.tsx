import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Plus, Search, Trash2, FolderOpen, ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { CreateAlbumDialog } from "./CreateAlbumDialog";
import { AlbumItemsDialog } from "./AlbumItemsDialog";

interface Album {
  id: string;
  name: string;
  created_at: string;
  items?: { count: number }[];
}

interface AlbumsTabProps {
  listaId: string;
}

export const AlbumsTab = ({ listaId }: AlbumsTabProps) => {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [filteredAlbums, setFilteredAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedAlbum, setSelectedAlbum] = useState<Album | null>(null);

  useEffect(() => {
    loadAlbums();
  }, [listaId]);

  useEffect(() => {
    filterAlbums();
  }, [searchQuery, albums]);

  const loadAlbums = async () => {
    try {
      const { data, error } = await supabase
        .from("albums")
        .select(`
          *,
          album_items(count)
        `)
        .eq("lista_id", listaId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setAlbums(data || []);
    } catch (error: any) {
      toast.error("Erro ao carregar álbuns: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const filterAlbums = () => {
    if (!searchQuery.trim()) {
      setFilteredAlbums(albums);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = albums.filter((album) =>
      album.name.toLowerCase().includes(query)
    );
    setFilteredAlbums(filtered);
  };

  const deleteAlbum = async (albumId: string, albumName: string) => {
    if (!confirm(`Tem certeza que deseja eliminar o álbum "${albumName}"?`)) {
      return;
    }

    try {
      const { error } = await supabase.from("albums").delete().eq("id", albumId);

      if (error) throw error;
      toast.success("Álbum eliminado!");
      loadAlbums();
    } catch (error: any) {
      toast.error("Erro ao eliminar álbum: " + error.message);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-muted-foreground">A carregar álbuns...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Pesquisar álbuns..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button onClick={() => setCreateDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Novo Álbum
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card className="card-glass p-4 text-center">
          <div className="text-2xl font-bold">{albums.length}</div>
          <div className="text-sm text-muted-foreground">Total Álbuns</div>
        </Card>
        <Card className="card-glass p-4 text-center">
          <div className="text-2xl font-bold">{filteredAlbums.length}</div>
          <div className="text-sm text-muted-foreground">Visíveis</div>
        </Card>
        <Card className="card-glass p-4 text-center">
          <div className="text-2xl font-bold">
            {albums.reduce((sum, album) => sum + (album.items?.[0]?.count || 0), 0)}
          </div>
          <div className="text-sm text-muted-foreground">Total Items</div>
        </Card>
      </div>

      {filteredAlbums.length === 0 ? (
        <Card className="card-glass p-12 text-center">
          <div className="text-6xl mb-4">🗂️</div>
          <h3 className="text-xl font-semibold mb-2">
            {albums.length === 0 ? "Nenhum álbum criado" : "Nenhum resultado"}
          </h3>
          <p className="text-muted-foreground mb-6">
            {albums.length === 0
              ? "Crie seu primeiro álbum para organizar items"
              : `Nenhum resultado para "${searchQuery}"`}
          </p>
          {albums.length === 0 && (
            <Button onClick={() => setCreateDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Criar Primeiro Álbum
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAlbums.map((album) => (
            <Card
              key={album.id}
              className="card-glass group relative cursor-pointer transition-smooth hover:scale-105 p-6"
              onClick={() => setSelectedAlbum(album)}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <FolderOpen className="h-8 w-8 text-primary" />
                  <div>
                    <h3 className="text-lg font-semibold">{album.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {album.items?.[0]?.count || 0} items
                    </p>
                  </div>
                </div>
                <Button
                  size="icon"
                  variant="destructive"
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteAlbum(album.id, album.name);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <ImagePlus className="h-4 w-4" />
                <span>Clique para gerir items</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <CreateAlbumDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        listaId={listaId}
        onSuccess={loadAlbums}
      />

      {selectedAlbum && (
        <AlbumItemsDialog
          album={selectedAlbum}
          listaId={listaId}
          open={!!selectedAlbum}
          onOpenChange={(open) => !open && setSelectedAlbum(null)}
          onSuccess={loadAlbums}
        />
      )}
    </div>
  );
};
