import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AlertTriangle, Check, RefreshCw } from "lucide-react";

interface ConflictItem {
  key: string;
  label: string;
  existingUrl: string;
  newUrl: string;
  resolution: 'keep_existing' | 'use_new' | 'rename_new';
}

interface ConflictResolutionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conflicts: ConflictItem[];
  onResolve: (resolvedConflicts: ConflictItem[]) => void;
  onCancel: () => void;
}

export const ConflictResolutionDialog = ({
  open,
  onOpenChange,
  conflicts,
  onResolve,
  onCancel,
}: ConflictResolutionDialogProps) => {
  const [resolvedConflicts, setResolvedConflicts] = useState<ConflictItem[]>(conflicts);
  const [bulkAction, setBulkAction] = useState<'keep_existing' | 'use_new' | 'rename_new' | null>(null);

  const handleResolutionChange = (index: number, resolution: 'keep_existing' | 'use_new' | 'rename_new') => {
    setResolvedConflicts(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], resolution };
      return updated;
    });
  };

  const applyBulkAction = (action: 'keep_existing' | 'use_new' | 'rename_new') => {
    setBulkAction(action);
    setResolvedConflicts(prev => prev.map(conflict => ({
      ...conflict,
      resolution: action
    })));
  };

  const handleConfirm = () => {
    onResolve(resolvedConflicts);
  };

  const handleCancel = () => {
    onCancel();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-amber-500">
            <AlertTriangle className="h-5 w-5" />
            Conflitos Encontrados ({conflicts.length})
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
          {/* Bulk Actions */}
          <div className="bg-muted/50 p-4 rounded-lg space-y-3">
            <Label className="font-medium">Ação em massa para todos os conflitos:</Label>
            <div className="flex flex-wrap gap-2">
              <Button
                variant={bulkAction === 'keep_existing' ? 'default' : 'outline'}
                size="sm"
                onClick={() => applyBulkAction('keep_existing')}
              >
                <Check className="mr-2 h-4 w-4" />
                Manter Existentes
              </Button>
              <Button
                variant={bulkAction === 'use_new' ? 'default' : 'outline'}
                size="sm"
                onClick={() => applyBulkAction('use_new')}
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Substituir por Novos
              </Button>
              <Button
                variant={bulkAction === 'rename_new' ? 'default' : 'outline'}
                size="sm"
                onClick={() => applyBulkAction('rename_new')}
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Renomear e Adicionar Novos
              </Button>
            </div>
          </div>

          {/* Individual Conflicts */}
          <ScrollArea className="flex-1 border rounded-lg">
            <div className="p-4 space-y-4">
              {resolvedConflicts.map((conflict, index) => (
                <div key={conflict.key} className="border rounded-lg p-4 bg-card">
                  <div className="flex items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{conflict.key}</p>
                      <p className="text-sm text-muted-foreground truncate">{conflict.label}</p>
                    </div>
                    <RadioGroup
                      value={conflict.resolution}
                      onValueChange={(value) => handleResolutionChange(index, value as any)}
                      className="flex gap-4"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="keep_existing" id={`keep-${index}`} />
                        <Label htmlFor={`keep-${index}`} className="text-sm cursor-pointer">
                          Manter existente
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="use_new" id={`new-${index}`} />
                        <Label htmlFor={`new-${index}`} className="text-sm cursor-pointer">
                          Usar novo
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="rename_new" id={`rename-${index}`} />
                        <Label htmlFor={`rename-${index}`} className="text-sm cursor-pointer">
                          Renomear novo
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>
                  
                  <div className="mt-3 grid grid-cols-2 gap-4 text-xs">
                    <div className="bg-muted/30 p-2 rounded">
                      <span className="text-muted-foreground">Existente: </span>
                      <span className="truncate block">{conflict.existingUrl}</span>
                    </div>
                    <div className="bg-muted/30 p-2 rounded">
                      <span className="text-muted-foreground">Novo: </span>
                      <span className="truncate block">{conflict.newUrl}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={handleCancel}>
            Cancelar
          </Button>
          <Button onClick={handleConfirm}>
            Aplicar e Importar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};