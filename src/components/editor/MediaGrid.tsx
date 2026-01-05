import { Card } from "@/components/ui/card";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { SortableMediaItem } from "./SortableMediaItem";

interface Item {
  id: string;
  key: string;
  label: string;
  image: string;
  media_type: string;
  created_at: string;
  sort_order?: number;
}

interface MediaGridProps {
  items: Item[];
  mediaType: 'picture' | 'gif' | 'video';
  viewMode: 'grid' | 'list';
  selectedItems: Set<string>;
  onToggleSelect: (itemId: string) => void;
  onItemClick: (item: Item) => void;
  onFullscreen: (item: Item) => void;
  onDelete: (itemId: string, itemLabel: string) => void;
  emptyMessage: string;
  emptyIcon: string;
  onReorder?: (items: Item[]) => void;
  isDragEnabled?: boolean;
}

export const MediaGrid = ({ 
  items, 
  mediaType, 
  viewMode,
  selectedItems,
  onToggleSelect,
  onItemClick, 
  onFullscreen,
  onDelete,
  emptyMessage,
  emptyIcon,
  onReorder,
  isDragEnabled = false,
}: MediaGridProps) => {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = items.findIndex((item) => item.id === active.id);
      const newIndex = items.findIndex((item) => item.id === over.id);
      const newItems = arrayMove(items, oldIndex, newIndex);
      onReorder?.(newItems);
    }
  };
  
  if (items.length === 0) {
    return (
      <Card className="card-glass p-12 text-center">
        <div className="text-6xl mb-4">{emptyIcon}</div>
        <h3 className="text-xl font-semibold mb-2">{emptyMessage}</h3>
        <p className="text-muted-foreground">
          Importe um ficheiro ou crie manualmente
        </p>
      </Card>
    );
  }

  const sortingStrategy = viewMode === 'list' ? verticalListSortingStrategy : rectSortingStrategy;

  if (viewMode === 'list') {
    return (
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={items.map(i => i.id)} strategy={sortingStrategy}>
          <div className="space-y-2">
            {items.map((item) => (
              <SortableMediaItem
                key={item.id}
                item={item}
                mediaType={mediaType}
                viewMode={viewMode}
                isSelected={selectedItems.has(item.id)}
                onToggleSelect={onToggleSelect}
                onItemClick={onItemClick}
                onFullscreen={onFullscreen}
                onDelete={onDelete}
                isDragEnabled={isDragEnabled}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={items.map(i => i.id)} strategy={sortingStrategy}>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {items.map((item) => (
            <SortableMediaItem
              key={item.id}
              item={item}
              mediaType={mediaType}
              viewMode={viewMode}
              isSelected={selectedItems.has(item.id)}
              onToggleSelect={onToggleSelect}
              onItemClick={onItemClick}
              onFullscreen={onFullscreen}
              onDelete={onDelete}
              isDragEnabled={isDragEnabled}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
};
