// Backend API types matching Prisma schema

export interface Category {
  id: number;
  name: string;
  icon: string | null;
  active: boolean;
}

export interface Product {
  id: number;
  name: string;
  price: number;
  categoryId: number;
  active: boolean;
  category?: Category;
}

export interface Table {
  id: number;
  name: string;
  area: string;
  active: boolean;
  hasOpenOrder?: boolean;
}

export interface User {
  id: number;
  username: string;
  name: string;
}

export interface OrderLine {
  id: number;
  orderId: number;
  productId: number;
  qty: number;
  price: number;
  product: Product;
}

export type OrderStatus = 'draft' | 'paid' | 'cancelled';
export type PaymentMethod = 'cash' | 'card';

export interface Order {
  id: number;
  number: string;
  tableId: number | null;
  userId: number;
  status: OrderStatus;
  total: number;
  paymentMethod: PaymentMethod | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
  table?: Table;
  user?: User;
  orderLines?: OrderLine[];
}

// API Request/Response types
export interface CreateOrderDto {
  tableId: number;
}

export interface AddOrderLineDto {
  productId: number;
  qty: number;
}

export interface UpdateOrderLineDto {
  qty: number;
}

export interface PayOrderDto {
  paymentMethod: PaymentMethod;
}

export interface TransferTableDto {
  newTableId: number;
}

// Frontend-only types
export interface CartItem {
  product: Product;
  qty: number;
}
