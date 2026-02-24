'use client';

import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { Product } from '@/lib/types';

interface ProductGridProps {
  products: Product[];
  onAddProduct: (product: Product) => void;
}

export function ProductGrid({ products, onAddProduct }: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="text-center text-muted-foreground py-12">
        Aucun produit disponible
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {products.map((product) => (
        <Card
          key={product.id}
          className="cursor-pointer transition-all hover:scale-105 hover:shadow-lg"
          onClick={() => onAddProduct(product)}
        >
          <CardContent className="p-4">
            <div className="text-lg font-semibold mb-2">{product.name}</div>
            <div className="text-2xl font-bold text-primary">
              {product.price.toFixed(2)}€
            </div>
          </CardContent>
          <CardFooter className="p-4 pt-0">
            <Button
              className="w-full"
              size="lg"
              onClick={(e) => {
                e.stopPropagation();
                onAddProduct(product);
              }}
            >
              Ajouter
            </Button>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
