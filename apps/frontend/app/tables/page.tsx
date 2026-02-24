'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { tablesAPI, ordersAPI } from '@/lib/api';
import { TableCard } from '@/components/table-card';

export default function TablesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: tables = [], isLoading } = useQuery({
    queryKey: ['tables'],
    queryFn: tablesAPI.getAll,
  });

  const createOrderMutation = useMutation({
    mutationFn: ordersAPI.create,
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      router.push(`/pos/${order.id}`);
    },
  });

  const handleTableClick = async (tableId: number, hasOpenOrder: boolean) => {
    if (hasOpenOrder) {
      // Récupérer la commande existante
      const order = await tablesAPI.getOpenOrder(tableId);
      if (order) {
        router.push(`/pos/${order.id}`);
      }
    } else {
      // Créer une nouvelle commande
      createOrderMutation.mutate({ tableId });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-2xl text-muted-foreground">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold mb-8">Sélection de table</h1>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {tables
            .filter((table) => table.active)
            .map((table) => (
              <TableCard
                key={table.id}
                table={table}
                onClick={() =>
                  handleTableClick(table.id, table.hasOpenOrder || false)
                }
              />
            ))}
        </div>

        {tables.filter((t) => t.active).length === 0 && (
          <div className="text-center text-muted-foreground py-12">
            Aucune table disponible
          </div>
        )}
      </div>
    </div>
  );
}
