import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Search, FileUp, Image, Film, Video, Plus, Grid3X3, List, Trash2, Download, GripVertical } from "lucide-react";
import { toast } from "sonner";
import { MediaGrid } from "./MediaGrid";
import { ItemDetailDialog } from "./ItemDetailDialog";
import { CreateItemDialog } from "./CreateItemDialog";
import { FullscreenPreview } from "./FullscreenPreview";
import { ImportFileDialog } from "@/components/ImportFileDialog";
import { ExportDialog } from "./ExportDialog";
import { PaginationControls } from "./PaginationControls";
import { AdvancedFilters, SortField, SortOrder } from "./AdvancedFilters";
import { fetchAllListItems, fetchListCategories } from '@/lib/listItems';
import { filterByCategory, type CategoryScope } from '@/lib/listData';
import { CategorySelect, type Category } from './CategorySelect';
import { CategoryManager } from './CategoryManager';
import { Tags } from 'lucide-react';

interface Item {
  id: string;
  key: string;
  label: string;
  image: string;
  media_type: string;
  created_at: string;
  sort_order?: number;
  category?: string | null;
}

interface GalleryTabProps {
  listaId: string;
  listaNome?: string;
}

export const GalleryTab = ({ listaId, listaNome = "lista" }: GalleryTabProps) => {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("pictures");
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [fullscreenItem, setFullscreenItem] = useState<Item | null>(null);
  const [fullscreenIndex, setFullscreenIndex] = useState(0);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(24);
  
  // Advanced filters state
  const [sortField, setSortField] = useState<SortField>('sort_order');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  
  // Drag and drop state
  const [isDragEnabled, setIsDragEnabled] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryScope, setCategoryScope] = useState<CategoryScope>('all');
  const [managerOpen, setManagerOpen] = useState(false);
  const [bulkCategory, setBulkCategory] = useState<CategoryScope>('none');
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    loadItems();
  }, [listaId]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, activeTab, sortField, sortOrder, dateFrom, dateTo, categoryScope]);

  const loadItems = async () => {
    try {
      const [allItems, categoryData] = await Promise.all([fetchAllListItems(listaId), fetchListCategories(listaId)]);
      setItems(allItems);
      setCategories(categoryData);
      setCategoryScope(previous => previous.startsWith('category:') && !categoryData.some(category => `category:${category.name}` === previous) ? 'all' : previous);
    } catch (error: any) {
      toast.error("Erro ao carregar items: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Filter and sort items
  const getFilteredItems = (mediaType: string) => {
    let filtered = filterByCategory(items, categoryScope).filter(item => item.media_type === mediaType);
    
    // Apply date filters
    if (dateFrom) {
      const fromDate = new Date(dateFrom);
      filtered = filtered.filter(item => new Date(item.created_at) >= fromDate);
    }
    if (dateTo) {
      const toDate = new Date(dateTo);
      toDate.setHours(23, 59, 59, 999);
      filtered = filtered.filter(item => new Date(item.created_at) <= toDate);
    }
    
    // Apply search (global search across all items)
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.label.toLowerCase().includes(query) ||
          item.key.toLowerCase().includes(query)
      );
    }
    
    // Apply sorting
    filtered.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'created_at':
          comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          break;
        case 'label':
          comparison = a.label.localeCompare(b.label);
          break;
        case 'key':
          comparison = a.key.localeCompare(b.key);
          break;
        case 'sort_order':
        default:
          comparison = (a.sort_order || 0) - (b.sort_order || 0);
          break;
      }
      return sortOrder === 'desc' ? -comparison : comparison;
    });
    
    return filtered;
  };

  // Paginate items for current page
  const getPaginatedItems = (filteredItems: Item[]) => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredItems.slice(startIndex, startIndex + itemsPerPage);
  };

  const pictures = useMemo(() => getFilteredItems('picture'), [items, searchQuery, sortField, sortOrder, dateFrom, dateTo, categoryScope]);
  const gifs = useMemo(() => getFilteredItems('gif'), [items, searchQuery, sortField, sortOrder, dateFrom, dateTo, categoryScope]);
  const videos = useMemo(() => getFilteredItems('video'), [items, searchQuery, sortField, sortOrder, dateFrom, dateTo, categoryScope]);

  const getCurrentFilteredItems = () => {
    switch (activeTab) {
      case 'pictures': return pictures;
      case 'gifs': return gifs;
      case 'videos': return videos;
      default: return [];
    }
  };

  const currentFilteredItems = getCurrentFilteredItems();
  const totalPages = Math.ceil(currentFilteredItems.length / itemsPerPage);
  const paginatedItems = getPaginatedItems(currentFilteredItems);

  // Keyboard shortcuts
  // - ArrowLeft / ArrowRight: previous/next page
  // - Ctrl/Cmd + A: select all items on current page
  // - Escape: clear selection
  useEffect(() => {
    const isEditableTarget = (target: EventTarget | null) => {
      if (!target || !(target as HTMLElement).tagName) return false;
      const el = target as HTMLElement;
      const tag = el.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || el.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return;

      if (e.key === 'ArrowLeft') {
        if (currentPage > 1) setCurrentPage((p) => Math.max(1, p - 1));
      }

      if (e.key === 'ArrowRight') {
        if (currentPage < totalPages) setCurrentPage((p) => Math.min(totalPages, p + 1));
      }

      const isSelectAll = (e.key.toLowerCase() === 'a') && (e.ctrlKey || e.metaKey);
      if (isSelectAll) {
        e.preventDefault();
        setSelectedItems((prev) => {
          const next = new Set(prev);
          paginatedItems.forEach((item) => next.add(item.id));
          return next;
        });
      }

      if (e.key === 'Escape') {
        setSelectedItems(new Set());
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentPage, totalPages, paginatedItems]);

  const totalPictures = items.filter(i => i.media_type === 'picture').length;
  const totalGifs = items.filter(i => i.media_type === 'gif').length;
  const totalVideos = items.filter(i => i.media_type === 'video').length;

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
      setSelectedItems(prev => {
        const next = new Set(prev);
        next.delete(itemId);
        return next;
      });
      loadItems();
    } catch (error: any) {
      toast.error("Erro ao eliminar item: " + error.message);
    }
  };

  const deleteSelectedItems = async () => {
    if (selectedItems.size === 0) return;
    
    if (!confirm(`Tem certeza que deseja eliminar ${selectedItems.size} items?`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from("items")
        .delete()
        .in("id", Array.from(selectedItems));

      if (error) throw error;
      toast.success(`${selectedItems.size} items eliminados!`);
      setSelectedItems(new Set());
      loadItems();
    } catch (error: any) {
      toast.error("Erro ao eliminar items: " + error.message);
    }
  };

  const toggleSelectItem = (itemId: string) => {
    setSelectedItems(prev => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  };

  const assignCategory = async () => {
    if (!selectedItems.size) return;
    setAssigning(true);
    try {
      const ids = Array.from(selectedItems);
      for (let index = 0; index < ids.length; index += 100) {
        const { error } = await supabase.from('items')
          .update({ category: bulkCategory === 'none' ? null : bulkCategory.slice('category:'.length) })
          .eq('lista_id', listaId).in('id', ids.slice(index, index + 100));
        if (error) throw error;
      }
      toast.success(`Categoria atualizada em ${ids.length} itens`);
      setSelectedItems(new Set());
      await loadItems();
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Não foi possível atribuir a categoria'); await loadItems(); }
    finally { setAssigning(false); }
  };

  const handleFullscreen = (item: Item) => {
    const index = currentFilteredItems.findIndex(i => i.id === item.id);
    setFullscreenIndex(index);
    setFullscreenItem(item);
  };

  const getCurrentMediaType = (): 'picture' | 'gif' | 'video' => {
    switch (activeTab) {
      case 'gifs': return 'gif';
      case 'videos': return 'video';
      default: return 'picture';
    }
  };

  const handleReorder = async (reorderedItems: Item[]) => {
    // Update local state immediately for smooth UX
    const mediaType = getCurrentMediaType();
    const reorderedIds = new Set(reorderedItems.map(item => item.id));
    const otherItems = items.filter(item => !reorderedIds.has(item.id));
    const updatedItems = reorderedItems.map((item, index) => ({
      ...item,
      sort_order: index + 1
    }));
    setItems([...otherItems, ...updatedItems]);

    // Update in database
    try {
      const updates = updatedItems.map((item, index) => 
        supabase
          .from("items")
          .update({ sort_order: index + 1 })
          .eq("id", item.id)
      );
      
      await Promise.all(updates);
      toast.success("Ordem atualizada!");
    } catch (error: any) {
      toast.error("Erro ao atualizar ordem: " + error.message);
      loadItems(); // Reload to get correct state
    }
  };

  const clearFilters = () => {
    setSortField('sort_order');
    setSortOrder('asc');
    setDateFrom('');
    setDateTo('');
  };

  const handleItemsPerPageChange = (count: number) => {
    setItemsPerPage(count);
    setCurrentPage(1);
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
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Pesquisar em todos os items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2">
          <Button 
            variant={viewMode === 'grid' ? 'default' : 'outline'} 
            size="icon"
            onClick={() => setViewMode('grid')}
          >
            <Grid3X3 className="h-4 w-4" />
          </Button>
          <Button 
            variant={viewMode === 'list' ? 'default' : 'outline'} 
            size="icon"
            onClick={() => setViewMode('list')}
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
        <AdvancedFilters
          sortField={sortField}
          sortOrder={sortOrder}
          dateFrom={dateFrom}
          dateTo={dateTo}
          onSortFieldChange={setSortField}
          onSortOrderChange={setSortOrder}
          onDateFromChange={setDateFrom}
          onDateToChange={setDateTo}
          onClearFilters={clearFilters}
        />
        <div className="flex items-center gap-2 px-3 border rounded-md bg-muted/50">
          <GripVertical className="h-4 w-4 text-muted-foreground" />
          <Label htmlFor="drag-mode" className="text-sm cursor-pointer">Arrastar</Label>
          <Switch
            id="drag-mode"
            checked={isDragEnabled}
            onCheckedChange={setIsDragEnabled}
          />
        </div>
        <Button variant="outline" onClick={() => setCreateDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Criar Item
        </Button>
        <Button variant="outline" onClick={() => setExportDialogOpen(true)}>
          <Download className="mr-2 h-4 w-4" />
          Exportar
        </Button>
        <Button onClick={() => setImportDialogOpen(true)}>
          <FileUp className="mr-2 h-4 w-4" />
          Importar
        </Button>
        {selectedItems.size > 0 && (
          <Button variant="destructive" onClick={deleteSelectedItems}>
            <Trash2 className="mr-2 h-4 w-4" />
            Eliminar ({selectedItems.size})
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2" aria-label="Categorias da lista">
        <Button size="sm" variant={categoryScope === 'all' ? 'default' : 'outline'} onClick={() => setCategoryScope('all')}>Todas ({items.length})</Button>
        <Button size="sm" variant={categoryScope === 'none' ? 'default' : 'outline'} onClick={() => setCategoryScope('none')}>Sem categoria ({filterByCategory(items, 'none').length})</Button>
        {categories.map(category => <Button key={category.id} size="sm" className="max-w-full h-auto min-h-9 whitespace-normal break-words" variant={categoryScope === `category:${category.name}` ? 'default' : 'outline'}
          onClick={() => setCategoryScope(`category:${category.name}`)}>{category.name} ({filterByCategory(items, `category:${category.name}`).length})</Button>)}
        <Button variant="outline" size="sm" onClick={() => setManagerOpen(true)}><Tags className="mr-2 h-4 w-4" />Categorias</Button>
      </div>
      {selectedItems.size > 0 && <div className="flex flex-wrap items-center gap-2">
        <Label htmlFor="bulk-category">Categoria dos selecionados ({selectedItems.size})</Label>
        <div className="w-52"><CategorySelect id="bulk-category" categories={categories} value={bulkCategory} onChange={setBulkCategory} disabled={assigning} /></div>
        <Button variant="outline" onClick={assignCategory} disabled={assigning}>{assigning ? 'A guardar...' : 'Aplicar categoria'}</Button>
      </div>}

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="card-glass p-4 text-center">
          <div className="text-2xl font-bold">{items.length}</div>
          <div className="text-sm text-muted-foreground">Total</div>
        </Card>
        <Card className="card-glass p-4 text-center">
          <div className="text-2xl font-bold">{totalPictures}</div>
          <div className="text-sm text-muted-foreground">Imagens</div>
        </Card>
        <Card className="card-glass p-4 text-center">
          <div className="text-2xl font-bold">{totalGifs}</div>
          <div className="text-sm text-muted-foreground">GIFs</div>
        </Card>
        <Card className="card-glass p-4 text-center">
          <div className="text-2xl font-bold">{totalVideos}</div>
          <div className="text-sm text-muted-foreground">Vídeos</div>
        </Card>
      </div>

      {/* Media Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setCurrentPage(1); }} className="w-full">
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
            items={getPaginatedItems(pictures)}
            mediaType="picture"
            viewMode={viewMode}
            selectedItems={selectedItems}
            onToggleSelect={toggleSelectItem}
            onItemClick={setSelectedItem}
            onFullscreen={handleFullscreen}
            onDelete={deleteItem}
            emptyMessage="Sem imagens"
            emptyIcon="🖼️"
            onReorder={handleReorder}
            isDragEnabled={isDragEnabled}
          />
          <PaginationControls
            currentPage={currentPage}
            totalPages={Math.ceil(pictures.length / itemsPerPage)}
            itemsPerPage={itemsPerPage}
            totalItems={pictures.length}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={handleItemsPerPageChange}
          />
        </TabsContent>

        <TabsContent value="gifs">
          <MediaGrid
            items={getPaginatedItems(gifs)}
            mediaType="gif"
            viewMode={viewMode}
            selectedItems={selectedItems}
            onToggleSelect={toggleSelectItem}
            onItemClick={setSelectedItem}
            onFullscreen={handleFullscreen}
            onDelete={deleteItem}
            emptyMessage="Sem GIFs"
            emptyIcon="🎞️"
            onReorder={handleReorder}
            isDragEnabled={isDragEnabled}
          />
          <PaginationControls
            currentPage={currentPage}
            totalPages={Math.ceil(gifs.length / itemsPerPage)}
            itemsPerPage={itemsPerPage}
            totalItems={gifs.length}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={handleItemsPerPageChange}
          />
        </TabsContent>

        <TabsContent value="videos">
          <MediaGrid
            items={getPaginatedItems(videos)}
            mediaType="video"
            viewMode={viewMode}
            selectedItems={selectedItems}
            onToggleSelect={toggleSelectItem}
            onItemClick={setSelectedItem}
            onFullscreen={handleFullscreen}
            onDelete={deleteItem}
            emptyMessage="Sem vídeos"
            emptyIcon="🎬"
            onReorder={handleReorder}
            isDragEnabled={isDragEnabled}
          />
          <PaginationControls
            currentPage={currentPage}
            totalPages={Math.ceil(videos.length / itemsPerPage)}
            itemsPerPage={itemsPerPage}
            totalItems={videos.length}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={handleItemsPerPageChange}
          />
        </TabsContent>
      </Tabs>

      <ImportFileDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        listaId={listaId}
        onSuccess={loadItems}
      />

      <ExportDialog
        key={`export-${exportDialogOpen}-${categoryScope}`}
        open={exportDialogOpen}
        onOpenChange={setExportDialogOpen}
        listaId={listaId}
        listaNome={listaNome}
        categories={categories}
        initialScope={categoryScope}
      />

      <CreateItemDialog
        key={`create-${createDialogOpen}-${categoryScope}`}
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        listaId={listaId}
        defaultMediaType={getCurrentMediaType()}
        onSuccess={loadItems}
        categories={categories}
        defaultCategory={categoryScope.startsWith('category:') ? categoryScope.slice('category:'.length) : null}
      />

      {selectedItem && (
        <ItemDetailDialog
          key={selectedItem.id}
          item={selectedItem}
          open={!!selectedItem}
          onOpenChange={(open) => !open && setSelectedItem(null)}
          onSuccess={loadItems}
          categories={categories}
        />
      )}

      <CategoryManager open={managerOpen} onOpenChange={setManagerOpen} listaId={listaId} categories={categories} onSuccess={loadItems} />

      {fullscreenItem && (
        <FullscreenPreview
          items={currentFilteredItems}
          currentIndex={fullscreenIndex}
          open={!!fullscreenItem}
          onOpenChange={(open) => !open && setFullscreenItem(null)}
          onNavigate={(index) => {
            setFullscreenIndex(index);
            setFullscreenItem(currentFilteredItems[index]);
          }}
        />
      )}
    </div>
  );
};
