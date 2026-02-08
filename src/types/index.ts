export interface ProductSlot {
  id: number;
  slot_number: number;
  name: string;
  price: number;
  stock_qty: number;
  status: "active" | "sold_out" | "paused";
  description?: string;
  image_url?: string;
}
