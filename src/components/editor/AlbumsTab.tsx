import { Card } from "@/components/ui/card";

export const AlbumsTab = ({ listaId }: { listaId: string }) => {
  return (
    <Card className="card-glass p-12 text-center">
      <div className="text-6xl mb-4">🗂️</div>
      <h3 className="text-xl font-semibold mb-2">Álbuns em breve</h3>
      <p className="text-muted-foreground">Funcionalidade em desenvolvimento</p>
    </Card>
  );
};
