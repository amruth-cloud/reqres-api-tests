export interface ReqresUser {
  id?: number;
  email?: string;
  first_name?: string;
  last_name?: string;
  avatar?: string;
  name?: string;
  job?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CollectionRecord<T = Record<string, unknown>> {
  id: string | number;
  data: T;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductData {
  name: string;
  price: number;
  category: string;
  in_stock: boolean;
}
