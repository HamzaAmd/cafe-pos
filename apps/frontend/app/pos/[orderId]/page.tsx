'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useParams } from 'next/navigation';
import { categoriesAPI, productsAPI, ordersAPI } from '@/lib/api';
import { CategoryList } from '@/components/category-list';
import { ProductGrid } from '@/components/product-grid';
import { Cart } from '@/components/cart';
import { PaymentDialog } from '@/components/payment-dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft } from 'lucide-react';
import type { Product } from '@/lib/types';

export default function POSPage() {
  const router = useRouter();
  const params = useParams();
  const orderId = parseInt(params.orderId as string);
  const queryClient = useQueryClient();

  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null
  );
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);

  // Fetch data
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: categoriesAPI.getAll,
  });

  const { data: allProducts = [] } = useQuery({
    queryKey: ['products'],
    queryFn: productsAPI.getAll,
  });

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => ordersAPI.getById(orderId),
    refetchInterval: 2000, // Refresh every 2 seconds
  });

  // Mutations
  const addLineMutation = useMutation({
    mutationFn: (productId: number) =>
      ordersAPI.addLine(orderId, { productId, qty: 1 }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', orderId] });
    },
  });

  const updateLineMutation = useMutation({
    mutationFn: ({ lineId, qty }: { lineId: number; qty: number }) =>
      ordersAPI.updateLine(orderId, lineId, { qty }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', orderId] });
    },
  });

  const deleteLineMutation = useMutation({
    mutationFn: (lineId: number) => ordersAPI.deleteLine(orderId, lineId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order', orderId] });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => ordersAPI.cancel(orderId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] });
      router.push('/tables');
    },
  });

  // Handlers
  const handleAddProduct = (product: Product) => {
    // Check if product already in cart
    const existingLine = order?.orderLines?.find(
      (line) => line.productId === product.id
    );

    if (existingLine) {
      updateLineMutation.mutate({
        lineId: existingLine.id,
        qty: existingLine.qty + 1,
      });
    } else {
      addLineMutation.mutate(product.id);
    }
  };

  const handleUpdateQty = (lineId: number, qty: number) => {
    if (qty < 1) return;
    updateLineMutation.mutate({ lineId, qty });
  };

  const handleDeleteLine = (lineId: number) => {
    deleteLineMutation.mutate(lineId);
  };

  const handleCancel = () => {
    if (confirm('Voulez-vous vraiment annuler cette commande ?')) {
      cancelMutation.mutate();
    }
  };

  // Filter products
  const filteredProducts = allProducts.filter((product) => {
    if (!product.active) return false;
    if (selectedCategoryId === null) return true;
    return product.categoryId === selectedCategoryId;
  });

  if (isLoading || !order) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-2xl text-muted-foreground">Chargement...</div>
      </div>
    );
  }

  if (order.status !== 'draft') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Commande {order.status}</h1>
          <Button onClick={() => router.push('/tables')}>
            Retour aux tables
          </Button>
        </div>
      </div>
    );
  }

  const isProcessing =
    addLineMutation.isPending ||
    updateLineMutation.isPending ||
    deleteLineMutation.isPending;

  return (
    <>
      <div className="min-h-screen bg-background">
        {/* Header */}
        <div className="border-b bg-card p-4">
          <div className="max-w-screen-2xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => router.push('/tables')}
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold">
                  {order.table?.name || 'Commande'}
                </h1>
                <p className="text-sm text-muted-foreground">
                  N° {order.number}
                </p>
              </div>
            </div>
            <Badge variant="secondary" className="text-lg px-4 py-2">
              {order.total.toFixed(2)}€
            </Badge>
          </div>
        </div>

        {/* Main content - 3 columns */}
        <div className="max-w-screen-2xl mx-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left column - Categories & Products (2/3) */}
            <div className="lg:col-span-2 space-y-6">
              <CategoryList
                categories={categories}
                selectedCategoryId={selectedCategoryId}
                onSelectCategory={setSelectedCategoryId}
              />

              <ProductGrid
                products={filteredProducts}
                onAddProduct={handleAddProduct}
              />
            </div>

            {/* Right column - Cart (1/3) */}
            <div className="lg:col-span-1">
              <div className="sticky top-6">
                <Cart
                  orderLines={order.orderLines || []}
                  total={order.total}
                  onUpdateQty={handleUpdateQty}
                  onDeleteLine={handleDeleteLine}
                  onPay={() => setIsPaymentOpen(true)}
                  onCancel={handleCancel}
                  isLoading={isProcessing}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <PaymentDialog
        open={isPaymentOpen}
        onOpenChange={setIsPaymentOpen}
        orderId={orderId}
        total={order.total}
      />
    </>
  );
}
