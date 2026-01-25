import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { 
  ArrowLeft, 
  FileUp, 
  Search, 
  Download, 
  Trash2, 
  RefreshCw, 
  CheckCircle2,
  AlertTriangle,
  FileCode,
  FileJson,
  FileText,
  X
} from "lucide-react";
import { parseFile, generateLuaExport, generateJsonExport } from "@/lib/fileParser";

interface Lista {
  id: string;
  nome: string;
}

interface AnalyzedItem {
  key: string;
  label: string;
  url: string;
  mediaType: 'picture' | 'gif' | 'video';
  source: string; // "Lista: X" or "Ficheiro: Y"
}

interface DuplicateGroup {
  key: string;
  items: AnalyzedItem[];
  selectedIndex: number; // which item to keep
}

const ListAnalyzer = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  // Available lists
  const [listas, setListas] = useState<Lista[]>([]);
  const [selectedListIds, setSelectedListIds] = useState<string[]>([]);
  const [loadingListas, setLoadingListas] = useState(true);

  // Uploaded files
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);

  // Analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzed, setAnalyzed] = useState(false);
  const [allItems, setAllItems] = useState<AnalyzedItem[]>([]);
  const [duplicates, setDuplicates] = useState<DuplicateGroup[]>([]);
  const [uniqueItems, setUniqueItems] = useState<AnalyzedItem[]>([]);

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
        .select("id, nome")
        .order("nome", { ascending: true });

      if (error) throw error;
      setListas(data || []);
    } catch (error: any) {
      toast.error("Erro ao carregar listas: " + error.message);
    } finally {
      setLoadingListas(false);
    }
  };

  const toggleListSelection = (listaId: string) => {
    setSelectedListIds(prev => 
      prev.includes(listaId) 
        ? prev.filter(id => id !== listaId)
        : [...prev, listaId]
    );
    setAnalyzed(false);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const validExtensions = ['.lua', '.txt', '.json'];
    
    const validFiles = files.filter(file => {
      const ext = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
      return validExtensions.includes(ext);
    });

    if (validFiles.length < files.length) {
      toast.warning("Alguns ficheiros foram ignorados (formato não suportado)");
    }

    setUploadedFiles(prev => [...prev, ...validFiles]);
    setAnalyzed(false);
    event.target.value = '';
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
    setAnalyzed(false);
  };

  const runAnalysis = async () => {
    if (selectedListIds.length === 0 && uploadedFiles.length === 0) {
      toast.error("Selecione pelo menos uma lista ou ficheiro");
      return;
    }

    setIsAnalyzing(true);
    const items: AnalyzedItem[] = [];

    try {
      // Load items from selected lists
      for (const listaId of selectedListIds) {
        const lista = listas.find(l => l.id === listaId);
        const listName = lista?.nome || "Lista";

        // Fetch all items in batches
        let allListItems: any[] = [];
        let from = 0;
        const batchSize = 1000;
        let hasMore = true;

        while (hasMore) {
          const { data, error } = await supabase
            .from("items")
            .select("key, label, image, media_type")
            .eq("lista_id", listaId)
            .range(from, from + batchSize - 1);

          if (error) throw error;

          if (data && data.length > 0) {
            allListItems = [...allListItems, ...data];
            from += batchSize;
            hasMore = data.length === batchSize;
          } else {
            hasMore = false;
          }
        }

        allListItems.forEach(item => {
          items.push({
            key: item.key,
            label: item.label,
            url: item.image,
            mediaType: item.media_type as any,
            source: `Lista: ${listName}`
          });
        });
      }

      // Parse uploaded files
      for (const file of uploadedFiles) {
        const content = await file.text();
        try {
          const parsed = parseFile(content, file.name);

          parsed.pictures.forEach(item => {
            items.push({
              key: item.key,
              label: item.label,
              url: item.url,
              mediaType: 'picture',
              source: `Ficheiro: ${file.name}`
            });
          });

          parsed.gifs.forEach(item => {
            items.push({
              key: item.key,
              label: item.label,
              url: item.url,
              mediaType: 'gif',
              source: `Ficheiro: ${file.name}`
            });
          });

          parsed.videos.forEach(item => {
            items.push({
              key: item.key,
              label: item.label,
              url: item.url,
              mediaType: 'video',
              source: `Ficheiro: ${file.name}`
            });
          });
        } catch (e: any) {
          toast.error(`Erro ao processar ${file.name}: ${e.message}`);
        }
      }

      setAllItems(items);

      // Find duplicates
      const keyMap = new Map<string, AnalyzedItem[]>();
      items.forEach(item => {
        const existing = keyMap.get(item.key) || [];
        existing.push(item);
        keyMap.set(item.key, existing);
      });

      const dupeGroups: DuplicateGroup[] = [];
      const uniqueList: AnalyzedItem[] = [];

      keyMap.forEach((groupItems, key) => {
        if (groupItems.length > 1) {
          dupeGroups.push({
            key,
            items: groupItems,
            selectedIndex: 0 // default to first item
          });
        } else {
          uniqueList.push(groupItems[0]);
        }
      });

      setDuplicates(dupeGroups);
      setUniqueItems(uniqueList);
      setAnalyzed(true);

      toast.success(`Análise concluída: ${items.length} items, ${dupeGroups.length} duplicados`);
    } catch (error: any) {
      toast.error("Erro na análise: " + error.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const selectDuplicateVersion = (groupIndex: number, itemIndex: number) => {
    setDuplicates(prev => prev.map((group, i) => 
      i === groupIndex ? { ...group, selectedIndex: itemIndex } : group
    ));
  };

  const applyKeepFirst = () => {
    setDuplicates(prev => prev.map(group => ({ ...group, selectedIndex: 0 })));
    toast.success("Selecionado: manter primeiro de cada duplicado");
  };

  const applyRenameAll = () => {
    // This will be handled in export - add all items with renamed keys
    toast.success("Os duplicados serão renomeados automaticamente no export");
  };

  const getFinalItems = (renameMode: boolean): AnalyzedItem[] => {
    const result: AnalyzedItem[] = [...uniqueItems];
    const usedKeys = new Set(uniqueItems.map(i => i.key));

    duplicates.forEach(group => {
      if (renameMode) {
        // Add all items, renaming duplicates
        group.items.forEach((item, idx) => {
          if (idx === 0) {
            result.push(item);
            usedKeys.add(item.key);
          } else {
            let newKey = `${item.key}_${idx}`;
            let counter = idx;
            while (usedKeys.has(newKey)) {
              counter++;
              newKey = `${item.key}_${counter}`;
            }
            result.push({ ...item, key: newKey, label: `${item.label} (${counter})` });
            usedKeys.add(newKey);
          }
        });
      } else {
        // Keep only selected
        result.push(group.items[group.selectedIndex]);
      }
    });

    return result;
  };

  const downloadLua = (renameMode: boolean) => {
    const items = getFinalItems(renameMode);
    const pictures = items.filter(i => i.mediaType === 'picture').map(i => ({
      key: i.key, label: i.label, url: i.url, mediaType: i.mediaType
    }));
    const gifs = items.filter(i => i.mediaType === 'gif').map(i => ({
      key: i.key, label: i.label, url: i.url, mediaType: i.mediaType
    }));
    const videos = items.filter(i => i.mediaType === 'video').map(i => ({
      key: i.key, label: i.label, url: i.url, mediaType: i.mediaType
    }));

    const lua = generateLuaExport(pictures, gifs, videos);
    downloadFile(lua, 'database_merged.lua', 'text/plain');
    toast.success(`Exportado: ${items.length} items`);
  };

  const downloadJson = (renameMode: boolean) => {
    const items = getFinalItems(renameMode);
    const pictures = items.filter(i => i.mediaType === 'picture').map(i => ({
      key: i.key, label: i.label, url: i.url, mediaType: i.mediaType
    }));
    const gifs = items.filter(i => i.mediaType === 'gif').map(i => ({
      key: i.key, label: i.label, url: i.url, mediaType: i.mediaType
    }));
    const videos = items.filter(i => i.mediaType === 'video').map(i => ({
      key: i.key, label: i.label, url: i.url, mediaType: i.mediaType
    }));

    const json = generateJsonExport(pictures, gifs, videos);
    downloadFile(JSON.stringify(json, null, 2), 'database_merged.json', 'application/json');
    toast.success(`Exportado: ${items.length} items`);
  };

  const downloadFile = (content: string, filename: string, contentType: string) => {
    const blob = new Blob([content], { type: contentType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (authLoading || loadingListas) {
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
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button variant="outline" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              🔍 Analisador de Listas
            </h1>
            <p className="text-muted-foreground text-sm">
              Analise, compare e funda múltiplas listas e ficheiros
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Select Lists */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Search className="h-5 w-5" />
              Selecionar Listas Existentes
            </h3>
            <ScrollArea className="h-48">
              {listas.length === 0 ? (
                <p className="text-muted-foreground text-sm">Nenhuma lista encontrada</p>
              ) : (
                <div className="space-y-2">
                  {listas.map(lista => (
                    <div
                      key={lista.id}
                      className="flex items-center gap-3 p-2 rounded hover:bg-accent/20 cursor-pointer"
                      onClick={() => toggleListSelection(lista.id)}
                    >
                      <Checkbox 
                        checked={selectedListIds.includes(lista.id)}
                        onCheckedChange={() => toggleListSelection(lista.id)}
                      />
                      <span className="text-sm">{lista.nome}</span>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
            {selectedListIds.length > 0 && (
              <Badge variant="secondary" className="mt-3">
                {selectedListIds.length} lista(s) selecionada(s)
              </Badge>
            )}
          </Card>

          {/* Upload Files */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <FileUp className="h-5 w-5" />
              Importar Ficheiros
            </h3>
            
            <div className="flex gap-2 justify-center text-xs text-muted-foreground mb-3">
              <span className="flex items-center gap-1"><FileCode className="h-3 w-3" /> .lua</span>
              <span className="flex items-center gap-1"><FileText className="h-3 w-3" /> .txt</span>
              <span className="flex items-center gap-1"><FileJson className="h-3 w-3" /> .json</span>
            </div>

            <label className="flex flex-col items-center justify-center w-full h-24 border-2 border-dashed rounded-lg cursor-pointer hover:bg-accent/20 transition-colors border-border mb-3">
              <FileUp className="w-6 h-6 mb-1 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Clique para adicionar ficheiros</span>
              <input
                type="file"
                className="hidden"
                accept=".lua,.txt,.json"
                multiple
                onChange={handleFileUpload}
              />
            </label>

            <ScrollArea className="h-24">
              <div className="space-y-1">
                {uploadedFiles.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between text-sm bg-accent/10 rounded px-2 py-1">
                    <span className="truncate">{file.name}</span>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeFile(idx)}>
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </ScrollArea>

            {uploadedFiles.length > 0 && (
              <Badge variant="secondary" className="mt-2">
                {uploadedFiles.length} ficheiro(s)
              </Badge>
            )}
          </Card>
        </div>

        {/* Analyze Button */}
        <div className="flex justify-center mb-8">
          <Button 
            size="lg" 
            onClick={runAnalysis}
            disabled={isAnalyzing || (selectedListIds.length === 0 && uploadedFiles.length === 0)}
            className="px-8"
          >
            {isAnalyzing ? (
              <>
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                A analisar...
              </>
            ) : (
              <>
                <Search className="mr-2 h-4 w-4" />
                Analisar
              </>
            )}
          </Button>
        </div>

        {/* Results */}
        {analyzed && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="p-4 border-l-4 border-l-primary">
                <p className="text-xs text-muted-foreground uppercase font-semibold mb-1">Total de Items</p>
                <p className="text-3xl font-bold">{allItems.length}</p>
              </Card>
              <Card className="p-4 border-l-4 border-l-destructive">
                <p className="text-xs text-muted-foreground uppercase font-semibold mb-1">Duplicados</p>
                <p className="text-3xl font-bold text-destructive">{duplicates.length}</p>
              </Card>
              <Card className="p-4 border-l-4 border-l-green-500">
                <p className="text-xs text-muted-foreground uppercase font-semibold mb-1">Únicos</p>
                <p className="text-3xl font-bold text-green-500">{uniqueItems.length}</p>
              </Card>
            </div>

            {/* Actions */}
            {duplicates.length > 0 && (
              <Card className="p-4">
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-warning" />
                  Gestão de Duplicados
                </h3>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={applyKeepFirst}>
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    Manter Primeiro de Cada
                  </Button>
                  <Button variant="outline" size="sm" onClick={applyRenameAll}>
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Renomear e Manter Todos
                  </Button>
                </div>
              </Card>
            )}

            {/* Duplicates List */}
            {duplicates.length > 0 && (
              <Card className="p-4">
                <h3 className="text-sm font-semibold mb-3">
                  Items Duplicados ({duplicates.length})
                </h3>
                <ScrollArea className="h-64">
                  <div className="space-y-4">
                    {duplicates.map((group, groupIdx) => (
                      <div key={group.key} className="border rounded p-3 bg-destructive/5">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="destructive">{group.items.length}x</Badge>
                          <span className="font-mono text-sm">{group.key}</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {group.items.map((item, itemIdx) => (
                            <div 
                              key={itemIdx}
                              className={`flex items-center gap-2 p-2 rounded cursor-pointer transition-colors ${
                                group.selectedIndex === itemIdx 
                                  ? 'bg-primary/20 ring-1 ring-primary' 
                                  : 'bg-background hover:bg-accent/20'
                              }`}
                              onClick={() => selectDuplicateVersion(groupIdx, itemIdx)}
                            >
                              <img 
                                src={item.url} 
                                alt={item.label}
                                className="w-10 h-10 object-cover rounded"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = '/placeholder.svg';
                                }}
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs truncate">{item.label}</p>
                                <p className="text-xs text-muted-foreground truncate">{item.source}</p>
                              </div>
                              {group.selectedIndex === itemIdx && (
                                <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0" />
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </Card>
            )}

            {/* Export */}
            <Card className="p-4">
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Download className="h-4 w-4" />
                Exportar Resultado Final
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground mb-2">Manter apenas selecionados:</p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => downloadLua(false)}>
                      <FileCode className="mr-2 h-4 w-4" />
                      Exportar .lua
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => downloadJson(false)}>
                      <FileJson className="mr-2 h-4 w-4" />
                      Exportar .json
                    </Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground mb-2">Renomear e manter todos:</p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => downloadLua(true)}>
                      <FileCode className="mr-2 h-4 w-4" />
                      Exportar .lua
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => downloadJson(true)}>
                      <FileJson className="mr-2 h-4 w-4" />
                      Exportar .json
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default ListAnalyzer;
