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
  name: string;
  fee: number;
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
