'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { ordersAPI, printAPI } from '@/lib/api';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { PaymentMethod } from '@/lib/types';

interface PaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: number;
  total: number;
}

export function PaymentDialog({
  open,
  onOpenChange,
  orderId,
  total,
}: PaymentDialogProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('cash');

  const payMutation = useMutation({
    mutationFn: (paymentMethod: PaymentMethod) =>
      ordersAPI.pay(orderId, { paymentMethod }),
    onSuccess: async () => {
      // Tenter d'imprimer le ticket (best effort)
      try {
        await printAPI.ticket(orderId);
      } catch (error) {
        console.warn('Impression échouée:', error);
      }

      // Invalider les requêtes et rediriger
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      onOpenChange(false);
      router.push('/tables');
    },
  });

  const handlePay = () => {
    payMutation.mutate(selectedMethod);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl">Paiement</DialogTitle>
          <DialogDescription>
            Sélectionnez le mode de paiement
          </DialogDescription>
        </DialogHeader>

        <div className="py-6">
          <div className="text-center mb-6">
            <div className="text-sm text-muted-foreground mb-2">
              Montant total
            </div>
            <div className="text-5xl font-bold">{total.toFixed(2)}€</div>
          </div>

          <div className="space-y-3">
            <Button
              variant={selectedMethod === 'cash' ? 'default' : 'outline'}
              size="xl"
              className="w-full"
              onClick={() => setSelectedMethod('cash')}
            >
              💵 Espèces
            </Button>
            <Button
              variant={selectedMethod === 'card' ? 'default' : 'outline'}
              size="xl"
              className="w-full"
              onClick={() => setSelectedMethod('card')}
            >
              💳 Carte Bancaire
            </Button>
          </div>
        </div>

        <DialogFooter className="flex gap-2">
          <Button
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
            disabled={payMutation.isPending}
            className="flex-1"
          >
            Annuler
          </Button>
          <Button
            variant="default"
            size="lg"
            onClick={handlePay}
            disabled={payMutation.isPending}
            className="flex-1"
          >
            {payMutation.isPending ? 'Paiement...' : 'Valider'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
