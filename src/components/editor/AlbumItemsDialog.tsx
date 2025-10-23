import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Search, Plus, X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";

interface Album {
  id: string;
  name: string;
}

interface Item {
  key: string;
  label: string;
  image: string;
}

interface AlbumItemsDialogProps {
  album: Album;
  listaId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export const AlbumItemsDialog = ({
  album,
  listaId,
  open,
  onOpenChange,
  onSuccess,
}: AlbumItemsDialogProps) => {
  const [albumItems, setAlbumItems] = useState<Item[]>([]);
  const [availableItems, setAvailableItems] = useState<Item[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [showAddMode, setShowAddMode] = useState(false);

  useEffect(() => {
    if (open) {
      loadItems();
    }
  }, [open, album.id]);

  const loadItems = async () => {
    setLoading(true);
    try {
      // Load items in album
      const { data: albumData, error: albumError } = await supabase
        .from("album_items")
        .select("item_key")
        .eq("album_id", album.id);

      if (albumError) throw albumError;

      const albumItemKeys = albumData.map((ai) => ai.item_key);

      // Load all items
      const { data: itemsData, error: itemsError } = await supabase
        .from("items")
        .select("key, label, image")
        .eq("lista_id", listaId);

      if (itemsError) throw itemsError;

      const inAlbum = itemsData.filter((item) => albumItemKeys.includes(item.key));
      const notInAlbum = itemsData.filter((item) => !albumItemKeys.includes(item.key));

      setAlbumItems(inAlbum);
      setAvailableItems(notInAlbum);
    } catch (error: any) {
      toast.error("Erro ao carregar items: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const addItemsToAlbum = async () => {
    if (selectedItems.size === 0) return;

    try {
      const inserts = Array.from(selectedItems).map((itemKey) => ({
        album_id: album.id,
        item_key: itemKey,
      }));

      const { error } = await supabase.from("album_items").insert(inserts);

      if (error) throw error;

      toast.success(`${selectedItems.size} item(s) adicionado(s) ao álbum!`);
      setSelectedItems(new Set());
      setShowAddMode(false);
      loadItems();
      onSuccess();
    } catch (error: any) {
      toast.error("Erro ao adicionar items: " + error.message);
    }
  };

  const removeItemFromAlbum = async (itemKey: string) => {
    try {
      const { error } = await supabase
        .from("album_items")
        .delete()
        .eq("album_id", album.id)
        .eq("item_key", itemKey);

      if (error) throw error;

      toast.success("Item removido do álbum!");
      loadItems();
      onSuccess();
    } catch (error: any) {
      toast.error("Erro ao remover item: " + error.message);
    }
  };

  const toggleItemSelection = (itemKey: string) => {
    const newSelection = new Set(selectedItems);
    if (newSelection.has(itemKey)) {
      newSelection.delete(itemKey);
    } else {
      newSelection.add(itemKey);
    }
    setSelectedItems(newSelection);
  };

  const filteredAvailableItems = availableItems.filter(
    (item) =>
      item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.key.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[80vh]">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">A carregar...</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>🗂️ {album.name}</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4">
          {!showAddMode ? (
            <>
              <div className="flex justify-between items-center">
                <p className="text-sm text-muted-foreground">
                  {albumItems.length} item(s) neste álbum
                </p>
                <Button onClick={() => setShowAddMode(true)} size="sm">
                  <Plus className="mr-2 h-4 w-4" />
                  Adicionar Items
                </Button>
              </div>

              {albumItems.length === 0 ? (
                <Card className="card-glass p-8 text-center">
                  <p className="text-muted-foreground">Nenhum item no álbum</p>
                </Card>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  {albumItems.map((item) => (
                    <Card key={item.key} className="card-glass group relative">
                      <div className="aspect-square relative overflow-hidden rounded-t-lg">
                        <img
                          src={item.image}
                          alt={item.label}
                          className="w-full h-full object-contain p-3"
                        />
                        <Button
                          size="icon"
                          variant="destructive"
                          className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => removeItemFromAlbum(item.key)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="p-2">
                        <p className="text-xs font-medium truncate">{item.label}</p>
                        <p className="text-xs text-muted-foreground truncate">{item.key}</p>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="space-y-3">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Pesquisar items..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Button variant="outline" onClick={() => setShowAddMode(false)}>
                    Cancelar
                  </Button>
                  <Button
                    onClick={addItemsToAlbum}
                    disabled={selectedItems.size === 0}
                  >
                    Adicionar ({selectedItems.size})
                  </Button>
                </div>

                {filteredAvailableItems.length === 0 ? (
                  <Card className="card-glass p-8 text-center">
                    <p className="text-muted-foreground">
                      {availableItems.length === 0
                        ? "Todos os items já estão no álbum"
                        : "Nenhum resultado encontrado"}
                    </p>
                  </Card>
                ) : (
                  <div className="grid grid-cols-3 gap-3">
                    {filteredAvailableItems.map((item) => (
                      <Card
                        key={item.key}
                        className={`card-glass cursor-pointer transition-all ${
                          selectedItems.has(item.key) ? "ring-2 ring-primary" : ""
                        }`}
                        onClick={() => toggleItemSelection(item.key)}
                      >
                        <div className="aspect-square relative overflow-hidden rounded-t-lg">
                          <img
                            src={item.image}
                            alt={item.label}
                            className="w-full h-full object-contain p-3"
                          />
                          <div className="absolute top-2 right-2">
                            <Checkbox checked={selectedItems.has(item.key)} />
                          </div>
                        </div>
                        <div className="p-2">
                          <p className="text-xs font-medium truncate">{item.label}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            {item.key}
                          </p>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
