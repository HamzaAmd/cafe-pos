'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Table } from '@/lib/types';
import { cn } from '@/lib/utils';

interface TableCardProps {
  table: Table;
  onClick: () => void;
}

export function TableCard({ table, onClick }: TableCardProps) {
  const isOccupied = table.hasOpenOrder;

  return (
    <Card
      onClick={onClick}
      className={cn(
        'cursor-pointer transition-all hover:scale-105 hover:shadow-lg',
        isOccupied
          ? 'border-orange-500 bg-orange-50'
          : 'border-green-500 bg-green-50'
      )}
    >
      <CardContent className="p-6">
        <div className="flex flex-col items-center justify-center space-y-3">
          <div className="text-4xl font-bold">{table.name}</div>
          <div className="text-sm text-muted-foreground">{table.area}</div>
          <Badge
            variant={isOccupied ? 'warning' : 'success'}
            className="text-xs"
          >
            {isOccupied ? 'Occupée' : 'Disponible'}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}
