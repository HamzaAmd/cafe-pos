import type {
  Category,
  Product,
  Table,
  Order,
  CreateOrderDto,
  AddOrderLineDto,
  UpdateOrderLineDto,
  PayOrderDto,
  TransferTableDto,
} from './types';

// API base URL - configurable via env
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';

// Generic fetch wrapper with error handling
async function fetchAPI<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const url = `${API_URL}${endpoint}`;

  try {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({
        message: response.statusText,
      }));
      throw new Error(error.message || `HTTP ${response.status}`);
    }

    return response.json();
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Une erreur réseau est survenue');
  }
}

// Categories API
export const categoriesAPI = {
  getAll: () => fetchAPI<Category[]>('/categories'),
};

// Products API
export const productsAPI = {
  getAll: () => fetchAPI<Product[]>('/products'),
  getById: (id: number) => fetchAPI<Product>(`/products/${id}`),
};

// Tables API
export const tablesAPI = {
  getAll: () => fetchAPI<Table[]>('/tables'),
  getOpenOrder: (tableId: number) =>
    fetchAPI<Order | null>(`/tables/${tableId}/open-order`),
};

// Orders API
export const ordersAPI = {
  create: (data: CreateOrderDto) =>
    fetchAPI<Order>('/orders', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getById: (id: number) => fetchAPI<Order>(`/orders/${id}`),

  addLine: (orderId: number, data: AddOrderLineDto) =>
    fetchAPI<Order>(`/orders/${orderId}/lines`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateLine: (orderId: number, lineId: number, data: UpdateOrderLineDto) =>
    fetchAPI<Order>(`/orders/${orderId}/lines/${lineId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteLine: (orderId: number, lineId: number) =>
    fetchAPI<Order>(`/orders/${orderId}/lines/${lineId}`, {
      method: 'DELETE',
    }),

  pay: (orderId: number, data: PayOrderDto) =>
    fetchAPI<Order>(`/orders/${orderId}/pay`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  cancel: (orderId: number) =>
    fetchAPI<Order>(`/orders/${orderId}/cancel`, {
      method: 'POST',
    }),

  transferTable: (orderId: number, data: TransferTableDto) =>
    fetchAPI<Order>(`/orders/${orderId}/transfer-table`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// Print API
export const printAPI = {
  test: () =>
    fetchAPI<{ message: string }>('/print/test', {
      method: 'POST',
    }),

  ticket: (orderId: number) =>
    fetchAPI<{ message: string }>(`/print/ticket/${orderId}`, {
      method: 'POST',
    }),
};
