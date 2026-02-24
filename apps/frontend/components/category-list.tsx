'use client';

import { Button } from '@/components/ui/button';
import type { Category } from '@/lib/types';

interface CategoryListProps {
  categories: Category[];
  selectedCategoryId: number | null;
  onSelectCategory: (categoryId: number | null) => void;
}

export function CategoryList({
  categories,
  selectedCategoryId,
  onSelectCategory,
}: CategoryListProps) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant={selectedCategoryId === null ? 'default' : 'outline'}
        onClick={() => onSelectCategory(null)}
        size="lg"
      >
        Tout
      </Button>
      {categories
        .filter((cat) => cat.active)
        .map((category) => (
          <Button
            key={category.id}
            variant={selectedCategoryId === category.id ? 'default' : 'outline'}
            onClick={() => onSelectCategory(category.id)}
            size="lg"
          >
            {category.icon && <span className="mr-2">{category.icon}</span>}
            {category.name}
          </Button>
        ))}
    </div>
  );
}
