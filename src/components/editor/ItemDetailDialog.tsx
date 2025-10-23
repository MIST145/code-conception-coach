import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface Item {
  id: string;
  key: string;
  label: string;
  image: string;
}

interface ItemDetailDialogProps {
  item: Item;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export const ItemDetailDialog = ({ item, open, onOpenChange }: ItemDetailDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{item.label}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <img src={item.image} alt={item.label} className="w-full h-48 object-contain" />
          <div><strong>Key:</strong> {item.key}</div>
          <div><strong>Label:</strong> {item.label}</div>
          <div><strong>Image:</strong> {item.image}</div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
