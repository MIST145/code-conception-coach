import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { 
  ArrowLeft, 
  FileUp, 
  Search, 
  Download, 
  RefreshCw, 
  CheckCircle2,
  AlertTriangle,
  FileCode,
  FileJson,
  FileText,
  X,
  Plus,
  Image,
  Film,
  Play,
  Filter,
  Eye
} from "lucide-react";
import { parseFile, generateLuaExport, generateJsonExport } from "@/lib/fileParser";
import { resolveAnalyzerItems, type OutputMode } from "@/lib/analyzerOutput";

interface Lista {
  id: string;
  nome: string;
}

interface AnalyzedItem {
  key: string;
  label: string;
  url: string;
  mediaType: 'picture' | 'gif' | 'video';
  source: string;
}

interface DuplicateGroup {
  key: string;
  items: AnalyzedItem[];
  selectedIndex: number;
}

type MediaTypeFilter = 'all' | 'picture' | 'gif' | 'video';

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

  // Filters
  const [mediaTypeFilter, setMediaTypeFilter] = useState<MediaTypeFilter>('all');

  // Preview dialog
  const [previewGroup, setPreviewGroup] = useState<DuplicateGroup | null>(null);
  const [previewGroupIndex, setPreviewGroupIndex] = useState<number>(-1);

  // Create list dialog
  const [showCreateListDialog, setShowCreateListDialog] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [newListDesc, setNewListDesc] = useState("");
  const [creatingList, setCreatingList] = useState(false);
  const [createListMode, setCreateListMode] = useState<OutputMode>('keep_selected');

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
            selectedIndex: 0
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
    // Update preview if open
    if (previewGroupIndex === groupIndex) {
      setPreviewGroup(prev => prev ? { ...prev, selectedIndex: itemIndex } : null);
    }
  };

  const applyKeepFirst = () => {
    setDuplicates(prev => prev.map(group => ({ ...group, selectedIndex: 0 })));
    toast.success("Selecionado: manter primeiro de cada duplicado");
  };

  const applyRenameAll = () => {
    toast.success("Os duplicados serão renomeados automaticamente no export");
  };

  const getFinalItems = (mode: OutputMode): AnalyzedItem[] =>
    resolveAnalyzerItems(uniqueItems, duplicates, mode);

  const downloadLua = (mode: OutputMode) => {
    const items = getFinalItems(mode);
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

  const downloadJson = (mode: OutputMode) => {
    const items = getFinalItems(mode);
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

  // Filter duplicates by media type
  const filteredDuplicates = duplicates.filter(group => {
    if (mediaTypeFilter === 'all') return true;
    return group.items.some(item => item.mediaType === mediaTypeFilter);
  });

  // Filter unique items by media type
  const filteredUniqueItems = uniqueItems.filter(item => {
    if (mediaTypeFilter === 'all') return true;
    return item.mediaType === mediaTypeFilter;
  });

  // Count by media type
  const getMediaTypeCounts = () => {
    const counts = { picture: 0, gif: 0, video: 0 };
    allItems.forEach(item => {
      counts[item.mediaType]++;
    });
    return counts;
  };

  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
  };

  const handleCreateList = async () => {
    if (!newListName.trim()) {
      toast.error("Nome é obrigatório");
      return;
    }

    setCreatingList(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Usuário não autenticado");

      const slug = generateSlug(newListName);

      // Create the list
      const { data: newList, error: listError } = await supabase
        .from("listas")
        .insert({
          user_id: user.id,
          nome: newListName.trim(),
          descricao: newListDesc.trim() || null,
          slug,
        })
        .select("id")
        .single();

      if (listError) throw listError;

      // Get final items
      const finalItems = getFinalItems(createListMode);

      // Insert items in batches
      const batchSize = 500;
      for (let i = 0; i < finalItems.length; i += batchSize) {
        const batch = finalItems.slice(i, i + batchSize).map(item => ({
          lista_id: newList.id,
          key: item.key,
          label: item.label,
          image: item.url,
          media_type: item.mediaType
        }));

        const { error: insertError } = await supabase.from("items").insert(batch);
        if (insertError) throw insertError;
      }

      toast.success(`Lista "${newListName}" criada com ${finalItems.length} items!`);
      setShowCreateListDialog(false);
      setNewListName("");
      setNewListDesc("");
      loadListas();
    } catch (error: any) {
      if (error.code === "23505") {
        toast.error("Já existe uma lista com este nome");
      } else {
        toast.error("Erro ao criar lista: " + error.message);
      }
    } finally {
      setCreatingList(false);
    }
  };

  const openPreview = (group: DuplicateGroup, groupIndex: number) => {
    setPreviewGroup(group);
    setPreviewGroupIndex(groupIndex);
  };

  const getMediaIcon = (type: string) => {
    switch (type) {
      case 'gif': return <Film className="h-3 w-3" />;
      case 'video': return <Play className="h-3 w-3" />;
      default: return <Image className="h-3 w-3" />;
    }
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

  const mediaCounts = analyzed ? getMediaTypeCounts() : { picture: 0, gif: 0, video: 0 };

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
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="p-4 border-l-4 border-l-primary">
                <p className="text-xs text-muted-foreground uppercase font-semibold mb-1">Total</p>
                <p className="text-2xl font-bold">{allItems.length}</p>
              </Card>
              <Card className="p-4 border-l-4 border-l-destructive">
                <p className="text-xs text-muted-foreground uppercase font-semibold mb-1">Duplicados</p>
                <p className="text-2xl font-bold text-destructive">{duplicates.length}</p>
              </Card>
              <Card className="p-4 border-l-4 border-l-green-500">
                <p className="text-xs text-muted-foreground uppercase font-semibold mb-1">Únicos</p>
                <p className="text-2xl font-bold text-green-500">{uniqueItems.length}</p>
              </Card>
              <Card className="p-4 border-l-4 border-l-accent">
                <p className="text-xs text-muted-foreground uppercase font-semibold mb-1">Por Tipo</p>
                <div className="flex gap-2 text-xs mt-1">
                  <span className="flex items-center gap-1"><Image className="h-3 w-3" />{mediaCounts.picture}</span>
                  <span className="flex items-center gap-1"><Film className="h-3 w-3" />{mediaCounts.gif}</span>
                  <span className="flex items-center gap-1"><Play className="h-3 w-3" />{mediaCounts.video}</span>
                </div>
              </Card>
            </div>

            {/* Media Type Filter */}
            <Card className="p-4">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Filtrar por tipo:</span>
                </div>
                <Select value={mediaTypeFilter} onValueChange={(v) => setMediaTypeFilter(v as MediaTypeFilter)}>
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os tipos</SelectItem>
                    <SelectItem value="picture">
                      <span className="flex items-center gap-2"><Image className="h-4 w-4" /> Imagens ({mediaCounts.picture})</span>
                    </SelectItem>
                    <SelectItem value="gif">
                      <span className="flex items-center gap-2"><Film className="h-4 w-4" /> GIFs ({mediaCounts.gif})</span>
                    </SelectItem>
                    <SelectItem value="video">
                      <span className="flex items-center gap-2"><Play className="h-4 w-4" /> Vídeos ({mediaCounts.video})</span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </Card>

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
            {filteredDuplicates.length > 0 && (
              <Card className="p-4">
                <h3 className="text-sm font-semibold mb-3">
                  Items Duplicados ({filteredDuplicates.length})
                </h3>
                <ScrollArea className="h-80">
                  <div className="space-y-4">
                    {filteredDuplicates.map((group, groupIdx) => {
                      const actualGroupIdx = duplicates.indexOf(group);
                      return (
                        <div key={group.key} className="border rounded p-3 bg-destructive/5">
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2">
                              <Badge variant="destructive">{group.items.length}x</Badge>
                              <span className="font-mono text-sm truncate">{group.key}</span>
                              {getMediaIcon(group.items[0]?.mediaType)}
                            </div>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => openPreview(group, actualGroupIdx)}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              Comparar
                            </Button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {group.items.map((item, itemIdx) => (
                              <div 
                                key={itemIdx}
                                className={`flex items-center gap-2 p-2 rounded cursor-pointer transition-colors ${
                                  group.selectedIndex === itemIdx 
                                    ? 'bg-primary/20 ring-1 ring-primary' 
                                    : 'bg-background hover:bg-accent/20'
                                }`}
                                onClick={() => selectDuplicateVersion(actualGroupIdx, itemIdx)}
                              >
                                <img 
                                  src={item.url} 
                                  alt={item.label}
                                  className="w-10 h-10 object-cover rounded flex-shrink-0"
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
                      );
                    })}
                  </div>
                </ScrollArea>
              </Card>
            )}

            {/* Export & Create List */}
            <Card className="p-4">
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Download className="h-4 w-4" />
                Exportar ou Criar Lista
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground mb-2">Manter apenas selecionados:</p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => downloadLua('keep_selected')}>
                      <FileCode className="mr-2 h-4 w-4" />
                      .lua
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => downloadJson('keep_selected')}>
                      <FileJson className="mr-2 h-4 w-4" />
                      .json
                    </Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground mb-2">Renomear e manter todos:</p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => downloadLua('rename_all')}>
                      <FileCode className="mr-2 h-4 w-4" />
                      .lua
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => downloadJson('rename_all')}>
                      <FileJson className="mr-2 h-4 w-4" />
                      .json
                    </Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground mb-2">Somente Únicos: ({uniqueItems.length} items)</p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => downloadLua('only_unique')}>
                      <FileCode className="mr-2 h-4 w-4" />
                      .lua
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => downloadJson('only_unique')}>
                      <FileJson className="mr-2 h-4 w-4" />
                      .json
                    </Button>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground mb-2">Criar nova lista diretamente:</p>
                  <Button 
                    variant="default" 
                    size="sm" 
                    onClick={() => setShowCreateListDialog(true)}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Criar Lista
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* Preview Dialog - Side by Side Comparison */}
      <Dialog open={!!previewGroup} onOpenChange={(open) => !open && setPreviewGroup(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Comparar Duplicados: {previewGroup?.key}
            </DialogTitle>
            <DialogDescription>
              Clique na imagem que deseja manter como principal
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="max-h-[60vh]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-2">
              {previewGroup?.items.map((item, idx) => (
                <div
                  key={idx}
                  className={`relative border-2 rounded-lg p-3 cursor-pointer transition-all ${
                    previewGroup.selectedIndex === idx
                      ? 'border-primary bg-primary/10 ring-2 ring-primary/50'
                      : 'border-border hover:border-primary/50'
                  }`}
                  onClick={() => selectDuplicateVersion(previewGroupIndex, idx)}
                >
                  {previewGroup.selectedIndex === idx && (
                    <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full p-1">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                  )}
                  
                  <div className="aspect-video bg-muted rounded overflow-hidden mb-3">
                    {item.mediaType === 'video' ? (
                      <video
                        src={item.url}
                        className="w-full h-full object-contain"
                        controls
                        muted
                      />
                    ) : (
                      <img
                        src={item.url}
                        alt={item.label}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/placeholder.svg';
                        }}
                      />
                    )}
                  </div>
                  
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {getMediaIcon(item.mediaType)}
                      <span className="text-sm font-medium truncate">{item.label}</span>
                    </div>
                    <p className="text-xs text-muted-foreground">{item.source}</p>
                    <p className="text-xs text-muted-foreground truncate break-all">{item.url}</p>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewGroup(null)}>
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create List Dialog */}
      <Dialog open={showCreateListDialog} onOpenChange={setShowCreateListDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar Nova Lista</DialogTitle>
            <DialogDescription>
              Crie uma lista com os {getFinalItems(createListMode).length} items do resultado
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="listName">Nome da Lista *</Label>
              <Input
                id="listName"
                placeholder="Ex: Lista Combinada"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                disabled={creatingList}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="listDesc">Descrição (opcional)</Label>
              <Textarea
                id="listDesc"
                placeholder="Descreva o propósito desta lista..."
                value={newListDesc}
                onChange={(e) => setNewListDesc(e.target.value)}
                disabled={creatingList}
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="outputMode">Items a incluir</Label>
              <Select value={createListMode} onValueChange={(value) => setCreateListMode(value as OutputMode)} disabled={creatingList}>
                <SelectTrigger id="outputMode">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="keep_selected">Manter apenas selecionados</SelectItem>
                  <SelectItem value="rename_all">Renomear e manter todos</SelectItem>
                  <SelectItem value="only_unique">Somente Únicos</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="text-xs text-muted-foreground p-2 bg-muted rounded">
              Total de items: {getFinalItems(createListMode).length}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowCreateListDialog(false)}
              disabled={creatingList}
            >
              Cancelar
            </Button>
            <Button onClick={handleCreateList} disabled={creatingList || !newListName.trim()}>
              {creatingList ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  A criar...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Criar Lista
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ListAnalyzer;
