import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Trash2, Play, Pencil, Maximize2, GripVertical } from "lucide-react";
import { useState } from "react";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";

interface Item {
  id: string;
  key: string;
  label: string;
  image: string;
  media_type: string;
  created_at: string;
  sort_order?: number;
}

interface SortableMediaItemProps {
  item: Item;
  mediaType: 'picture' | 'gif' | 'video';
  viewMode: 'grid' | 'list';
  isSelected: boolean;
  onToggleSelect: (itemId: string) => void;
  onItemClick: (item: Item) => void;
  onFullscreen: (item: Item) => void;
  onDelete: (itemId: string, itemLabel: string) => void;
  isDragEnabled: boolean;
}

export const SortableMediaItem = ({
  item,
  mediaType,
  viewMode,
  isSelected,
  onToggleSelect,
  onItemClick,
  onFullscreen,
  onDelete,
  isDragEnabled,
}: SortableMediaItemProps) => {
  const [playingVideo, setPlayingVideo] = useState(false);
  
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id, disabled: !isDragEnabled });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  if (viewMode === 'list') {
    return (
      <div ref={setNodeRef} style={style}>
        <Card
          className={`card-glass p-3 flex items-center gap-4 transition-smooth hover:bg-muted/20 ${
            isSelected ? 'ring-2 ring-primary' : ''
          } ${isDragging ? 'shadow-lg' : ''}`}
        >
          {isDragEnabled && (
            <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing">
              <GripVertical className="h-5 w-5 text-muted-foreground" />
            </div>
          )}
          <Checkbox
            checked={isSelected}
            onCheckedChange={() => onToggleSelect(item.id)}
            onClick={(e) => e.stopPropagation()}
          />
          <HoverCard openDelay={200} closeDelay={100}>
            <HoverCardTrigger asChild>
              <div className="w-12 h-12 rounded overflow-hidden flex-shrink-0 cursor-pointer">
                {mediaType === 'video' ? (
                  <div className="w-full h-full bg-muted/30 flex items-center justify-center">
                    <Play className="h-5 w-5 text-muted-foreground" />
                  </div>
                ) : (
                  <img
                    src={item.image}
                    alt={item.label}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48'%3E%3Crect fill='%23333' width='48' height='48'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%23666' font-size='20'%3E❌%3C/text%3E%3C/svg%3E";
                    }}
                  />
                )}
              </div>
            </HoverCardTrigger>
            <HoverCardContent side="right" className="w-64 p-2">
              {mediaType === 'video' ? (
                <video
                  src={item.image}
                  className="w-full h-auto rounded"
                  muted
                  autoPlay
                  loop
                />
              ) : (
                <img
                  src={item.image}
                  alt={item.label}
                  className="w-full h-auto rounded object-contain max-h-60"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Crect fill='%23333' width='200' height='200'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%23666' font-size='40'%3E❌%3C/text%3E%3C/svg%3E";
                  }}
                />
              )}
              <div className="mt-2 text-center">
                <p className="font-medium text-sm truncate">{item.label}</p>
                <p className="text-xs text-muted-foreground truncate">{item.key}</p>
              </div>
            </HoverCardContent>
          </HoverCard>
          <div className="flex-1 min-w-0">
            <p className="font-medium truncate">{item.label}</p>
            <p className="text-sm text-muted-foreground truncate">{item.key}</p>
          </div>
          <div className="flex gap-2">
            <Button size="icon" variant="ghost" onClick={() => onFullscreen(item)}>
              <Maximize2 className="h-4 w-4" />
            </Button>
            <Button size="icon" variant="ghost" onClick={() => onItemClick(item)}>
              <Pencil className="h-4 w-4" />
            </Button>
            <Button 
              size="icon" 
              variant="ghost" 
              className="text-destructive hover:text-destructive"
              onClick={() => onDelete(item.id, item.label)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div ref={setNodeRef} style={style}>
      <Card
        className={`card-glass group relative transition-smooth hover:scale-105 ${
          isSelected ? 'ring-2 ring-primary' : ''
        } ${isDragging ? 'shadow-lg' : ''}`}
      >
        {/* Drag Handle */}
        {isDragEnabled && (
          <div 
            {...attributes} 
            {...listeners}
            className="absolute top-2 left-10 z-10 cursor-grab active:cursor-grabbing p-1 rounded bg-background/80 opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <GripVertical className="h-4 w-4 text-muted-foreground" />
          </div>
        )}

        {/* Checkbox */}
        <div 
          className="absolute top-2 left-2 z-10"
          onClick={(e) => e.stopPropagation()}
        >
          <Checkbox
            checked={isSelected}
            onCheckedChange={() => onToggleSelect(item.id)}
            className="bg-background/80"
          />
        </div>

        <div 
          className="aspect-square relative overflow-hidden rounded-t-lg cursor-pointer"
          onClick={() => onFullscreen(item)}
        >
          {mediaType === 'video' ? (
            playingVideo ? (
              <video
                src={item.image}
                className="w-full h-full object-cover"
                autoPlay
                controls
                onClick={(e) => e.stopPropagation()}
                onEnded={() => setPlayingVideo(false)}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-muted/20 relative">
                <video
                  src={item.image}
                  className="w-full h-full object-cover"
                  muted
                />
                <div 
                  className="absolute inset-0 flex items-center justify-center bg-black/40 hover:bg-black/60 transition-colors"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPlayingVideo(true);
                  }}
                >
                  <Play className="h-12 w-12 text-white" />
                </div>
              </div>
            )
          ) : (
            <img
              src={item.image}
              alt={item.label}
              className="w-full h-full object-contain p-4"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect fill='%23333' width='100' height='100'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%23666' font-size='40'%3E❌%3C/text%3E%3C/svg%3E";
              }}
            />
          )}
          
          {/* Action buttons */}
          <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              size="icon"
              variant="secondary"
              className="h-8 w-8"
              onClick={(e) => {
                e.stopPropagation();
                onItemClick(item);
              }}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="destructive"
              className="h-8 w-8"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(item.id, item.label);
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="p-3">
          <p className="text-sm font-medium truncate">{item.label}</p>
          <p className="text-xs text-muted-foreground truncate">{item.key}</p>
        </div>
      </Card>
    </div>
  );
};
