import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Trash2, Play, Pencil, Maximize2 } from "lucide-react";
import { useState } from "react";

interface Item {
  id: string;
  key: string;
  label: string;
  image: string;
  media_type: string;
  created_at: string;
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
  emptyIcon
}: MediaGridProps) => {
  const [playingVideo, setPlayingVideo] = useState<string | null>(null);
  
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

  if (viewMode === 'list') {
    return (
      <div className="space-y-2">
        {items.map((item) => (
          <Card
            key={item.id}
            className={`card-glass p-3 flex items-center gap-4 transition-smooth hover:bg-muted/20 ${
              selectedItems.has(item.id) ? 'ring-2 ring-primary' : ''
            }`}
          >
            <Checkbox
              checked={selectedItems.has(item.id)}
              onCheckedChange={() => onToggleSelect(item.id)}
              onClick={(e) => e.stopPropagation()}
            />
            <div className="w-12 h-12 rounded overflow-hidden flex-shrink-0">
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
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
      {items.map((item) => (
        <Card
          key={item.id}
          className={`card-glass group relative transition-smooth hover:scale-105 ${
            selectedItems.has(item.id) ? 'ring-2 ring-primary' : ''
          }`}
        >
          {/* Checkbox */}
          <div 
            className="absolute top-2 left-2 z-10"
            onClick={(e) => e.stopPropagation()}
          >
            <Checkbox
              checked={selectedItems.has(item.id)}
              onCheckedChange={() => onToggleSelect(item.id)}
              className="bg-background/80"
            />
          </div>

          <div 
            className="aspect-square relative overflow-hidden rounded-t-lg cursor-pointer"
            onClick={() => onFullscreen(item)}
          >
            {mediaType === 'video' ? (
              playingVideo === item.id ? (
                <video
                  src={item.image}
                  className="w-full h-full object-cover"
                  autoPlay
                  controls
                  onClick={(e) => e.stopPropagation()}
                  onEnded={() => setPlayingVideo(null)}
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
                      setPlayingVideo(item.id);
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
      ))}
    </div>
  );
};
