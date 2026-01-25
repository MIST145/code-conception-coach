import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, LogOut, FileUp, Trash2, Search } from "lucide-react";
import { toast } from "sonner";
import { CreateListDialog } from "@/components/CreateListDialog";
import { ImportFileDialog } from "@/components/ImportFileDialog";

interface Lista {
  id: string;
  nome: string;
  descricao: string | null;
  slug: string;
  is_synced: boolean;
  has_local_changes: boolean;
  updated_at: string;
  items?: { count: number }[];
}

const Dashboard = () => {
  const { user, signOut, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [listas, setListas] = useState<Lista[]>([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [selectedListaId, setSelectedListaId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      loadListas();
    }
  }, [user]);

  const loadListas = async () => {
    try {
      const { data, error } = await supabase
        .from("listas")
        .select(`
          *,
          items(count)
        `)
        .order("updated_at", { ascending: false });

      if (error) throw error;
      setListas(data || []);
    } catch (error: any) {
      toast.error("Erro ao carregar listas: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const deleteLista = async (listaId: string, listaNome: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (!confirm(`Tem certeza que deseja eliminar a lista "${listaNome}"? Esta ação é irreversível e eliminará todos os items associados.`)) {
      return;
    }

    try {
      // First delete all items in the list
      const { error: itemsError } = await supabase
        .from("items")
        .delete()
        .eq("lista_id", listaId);

      if (itemsError) throw itemsError;

      // Then delete the list itself
      const { error } = await supabase
        .from("listas")
        .delete()
        .eq("id", listaId);

      if (error) throw error;
      toast.success("Lista eliminada!");
      loadListas();
    } catch (error: any) {
      toast.error("Erro ao eliminar lista: " + error.message);
    }
  };

  const getStatusBadge = (lista: Lista) => {
    if (lista.has_local_changes) {
      return <Badge variant="outline" className="border-warning text-warning">📝 Modificado</Badge>;
    }
    if (lista.is_synced) {
      return <Badge variant="outline" className="border-success text-success">☁️ Sincronizado</Badge>;
    }
    return <Badge variant="outline" className="border-muted-foreground">💻 Local</Badge>;
  };

  const formatDate = (date: string) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (days > 0) return `há ${days} dia${days > 1 ? 's' : ''}`;
    if (hours > 0) return `há ${hours} hora${hours > 1 ? 's' : ''}`;
    return 'há alguns minutos';
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">A carregar...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              🎨 FiveManage Lists
            </h1>
            <p className="text-muted-foreground">
              Gestão profissional de items para FiveM
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => signOut()}>
              <LogOut className="mr-2 h-4 w-4" />
              Sair
            </Button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 mb-6">
          <Button onClick={() => setCreateDialogOpen(true)} className="glow-primary">
            <Plus className="mr-2 h-4 w-4" />
            Nova Lista
          </Button>
          <Button variant="outline" onClick={() => navigate("/analyzer")}>
            <Search className="mr-2 h-4 w-4" />
            Analisador de Listas
          </Button>
        </div>

        {/* Lists Grid */}
        {listas.length === 0 ? (
          <Card className="card-glass p-12 text-center">
            <div className="text-6xl mb-4">📋</div>
            <h3 className="text-xl font-semibold mb-2">Nenhuma lista criada</h3>
            <p className="text-muted-foreground mb-6">
              Crie sua primeira lista para começar a gerir items
            </p>
            <Button onClick={() => setCreateDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Criar Primeira Lista
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {listas.map((lista) => (
              <Card key={lista.id} className="card-glass p-6 transition-smooth hover:shadow-lg">
                <div
                  className="cursor-pointer"
                  onClick={() => navigate(`/editor/${lista.id}`)}
                >
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="text-lg font-semibold">{lista.nome}</h3>
                    {getStatusBadge(lista)}
                  </div>

                  {lista.descricao && (
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                      {lista.descricao}
                    </p>
                  )}

                  <div className="flex justify-between items-center text-sm mb-4">
                    <span className="text-muted-foreground">
                      {lista.items?.[0]?.count || 0} items
                    </span>
                    <span className="text-muted-foreground">
                      {formatDate(lista.updated_at)}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedListaId(lista.id);
                      setImportDialogOpen(true);
                    }}
                  >
                    <FileUp className="mr-2 h-4 w-4" />
                    Importar
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={(e) => deleteLista(lista.id, lista.nome, e)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <CreateListDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onSuccess={loadListas}
      />

      {selectedListaId && (
        <ImportFileDialog
          open={importDialogOpen}
          onOpenChange={setImportDialogOpen}
          listaId={selectedListaId}
          onSuccess={loadListas}
        />
      )}
    </div>
  );
};

export default Dashboard;
