'use client';

import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { OrderLine } from '@/lib/types';
import { Minus, Plus, Trash2 } from 'lucide-react';

interface CartProps {
  orderLines: OrderLine[];
  total: number;
  onUpdateQty: (lineId: number, qty: number) => void;
  onDeleteLine: (lineId: number) => void;
  onPay: () => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export function Cart({
  orderLines,
  total,
  onUpdateQty,
  onDeleteLine,
  onPay,
  onCancel,
  isLoading = false,
}: CartProps) {
  const isEmpty = orderLines.length === 0;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="border-b">
        <CardTitle className="flex items-center justify-between">
          <span>Commande</span>
          <Badge variant="secondary">{orderLines.length} article(s)</Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1 overflow-auto p-4 space-y-3">
        {isEmpty ? (
          <div className="text-center text-muted-foreground py-12">
            Panier vide
          </div>
        ) : (
          orderLines.map((line) => (
            <div
              key={line.id}
              className="flex items-center justify-between p-3 bg-muted rounded-lg"
            >
              <div className="flex-1">
                <div className="font-semibold">{line.product.name}</div>
                <div className="text-sm text-muted-foreground">
                  {line.price.toFixed(2)}€ × {line.qty}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => onUpdateQty(line.id, line.qty - 1)}
                  disabled={isLoading || line.qty <= 1}
                >
                  <Minus className="h-4 w-4" />
                </Button>

                <span className="w-8 text-center font-semibold">
                  {line.qty}
                </span>

                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => onUpdateQty(line.id, line.qty + 1)}
                  disabled={isLoading}
                >
                  <Plus className="h-4 w-4" />
                </Button>

                <Button
                  variant="destructive"
                  size="icon"
                  onClick={() => onDeleteLine(line.id)}
                  disabled={isLoading}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              <div className="ml-4 text-lg font-bold w-20 text-right">
                {(line.price * line.qty).toFixed(2)}€
              </div>
            </div>
          ))
        )}
      </CardContent>

      <CardFooter className="border-t p-4 flex-col space-y-4">
        <div className="w-full flex items-center justify-between text-2xl font-bold">
          <span>Total:</span>
          <span>{total.toFixed(2)}€</span>
        </div>

        <div className="w-full flex gap-2">
          <Button
            variant="outline"
            size="xl"
            onClick={onCancel}
            disabled={isLoading || isEmpty}
            className="flex-1"
          >
            Annuler
          </Button>
          <Button
            variant="default"
            size="xl"
            onClick={onPay}
            disabled={isLoading || isEmpty}
            className="flex-1"
          >
            Payer
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
