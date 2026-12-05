export interface Product {
  id: string;
  name: string;
  arName: string;
  category: string;
  categoryLabel: string;
  price: number;
  badge: string;
  bestSeller: boolean;
  size: string;
  image: string;
  description: string;
}

export interface Wilaya {
  id: number;
  name: string;
  is_active: boolean;
}

export interface ShippingMethod {
  id: number;
  wilaya_id: number;
  company: string;
  delivery_type: "home" | "office";
  fee: number;
  estimated_days: string;
  is_active: boolean;
}

export interface CartItem {
  id: string;
  qty: number;
}

export interface Order {
  id: string;
  name: string;
  phone: string;
  wilaya: string;
  address: string;
  total: number;
  date: string;
  itemsCount: number;
}
