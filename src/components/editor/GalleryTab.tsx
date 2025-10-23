import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { CreateItemDialog } from "./CreateItemDialog";
import { ItemDetailDialog } from "./ItemDetailDialog";

interface Item {
  id: string;
  key: string;
  label: string;
  image: string;
  created_at: string;
}

interface GalleryTabProps {
  listaId: string;
}

export const GalleryTab = ({ listaId }: GalleryTabProps) => {
  const [items, setItems] = useState<Item[]>([]);
  const [filteredItems, setFilteredItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);

  useEffect(() => {
    loadItems();
  }, [listaId]);

  useEffect(() => {
    filterItems();
  }, [searchQuery, items]);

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

  const filterItems = () => {
    if (!searchQuery.trim()) {
      setFilteredItems(items);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = items.filter(
      (item) =>
        item.label.toLowerCase().includes(query) ||
        item.key.toLowerCase().includes(query)
    );
    setFilteredItems(filtered);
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
        <Button onClick={() => setCreateDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Novo Item
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="card-glass p-4 text-center">
          <div className="text-2xl font-bold">{items.length}</div>
          <div className="text-sm text-muted-foreground">Total Items</div>
        </Card>
        <Card className="card-glass p-4 text-center">
          <div className="text-2xl font-bold">{filteredItems.length}</div>
          <div className="text-sm text-muted-foreground">Visíveis</div>
        </Card>
        <Card className="card-glass p-4 text-center">
          <div className="text-2xl font-bold">0</div>
          <div className="text-sm text-muted-foreground">Selecionados</div>
        </Card>
      </div>

      {/* Items Grid */}
      {filteredItems.length === 0 ? (
        <Card className="card-glass p-12 text-center">
          <div className="text-6xl mb-4">📷</div>
          <h3 className="text-xl font-semibold mb-2">
            {items.length === 0 ? "Nenhum item na lista" : "Nenhum resultado"}
          </h3>
          <p className="text-muted-foreground mb-6">
            {items.length === 0
              ? "Crie seu primeiro item para começar"
              : `Nenhum resultado para "${searchQuery}"`}
          </p>
          {items.length === 0 && (
            <Button onClick={() => setCreateDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Criar Primeiro Item
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredItems.map((item) => (
            <Card
              key={item.id}
              className="card-glass group relative cursor-pointer transition-smooth hover:scale-105"
              onClick={() => setSelectedItem(item)}
            >
              <div className="aspect-square relative overflow-hidden rounded-t-lg">
                <img
                  src={item.image}
                  alt={item.label}
                  className="w-full h-full object-contain p-4"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect fill='%23333' width='100' height='100'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%23666' font-size='40'%3E❌%3C/text%3E%3C/svg%3E";
                  }}
                />
                <Button
                  size="icon"
                  variant="destructive"
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteItem(item.id, item.label);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="p-3">
                <p className="text-sm font-medium truncate">{item.label}</p>
                <p className="text-xs text-muted-foreground truncate">{item.key}</p>
              </div>
            </Card>
          ))}
        </div>
      )}

      <CreateItemDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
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
