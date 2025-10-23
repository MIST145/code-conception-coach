import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Plus } from "lucide-react";
import { toast } from "sonner";
import { GalleryTab } from "@/components/editor/GalleryTab";
import { AlbumsTab } from "@/components/editor/AlbumsTab";
import { CodeTab } from "@/components/editor/CodeTab";

interface Lista {
  id: string;
  nome: string;
  descricao: string | null;
  slug: string;
}

const Editor = () => {
  const { listaId } = useParams<{ listaId: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [lista, setLista] = useState<Lista | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user && listaId) {
      loadLista();
    }
  }, [user, listaId]);

  const loadLista = async () => {
    try {
      const { data, error } = await supabase
        .from("listas")
        .select("*")
        .eq("id", listaId)
        .single();

      if (error) throw error;
      setLista(data);
    } catch (error: any) {
      toast.error("Erro ao carregar lista: " + error.message);
      navigate("/");
    } finally {
      setLoading(false);
    }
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

  if (!lista) return null;

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => navigate("/")}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Dashboard
            </Button>
            <div>
              <h1 className="text-3xl font-bold">{lista.nome}</h1>
              {lista.descricao && (
                <p className="text-muted-foreground">{lista.descricao}</p>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="gallery" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="gallery">🖼️ Galeria</TabsTrigger>
            <TabsTrigger value="albums">🗂️ Álbuns</TabsTrigger>
            <TabsTrigger value="code">💻 Código</TabsTrigger>
          </TabsList>

          <TabsContent value="gallery">
            <GalleryTab listaId={lista.id} />
          </TabsContent>

          <TabsContent value="albums">
            <AlbumsTab listaId={lista.id} />
          </TabsContent>

          <TabsContent value="code">
            <CodeTab listaId={lista.id} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Editor;
