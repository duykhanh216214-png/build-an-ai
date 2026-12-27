import { supplies } from "../Workshop/system";
import { lines, total, type Items } from "./catalog";
import type { Save } from "../Data/game";
export const transit = 12;
export type Order = {
  id: number;
  items: Items;
  paid: number;
  seconds: number;
  received: boolean;
};
export const ready = (o: Order) => !o.received && o.seconds === 0;
export function checkout(data: Save, cart: Items): Save {
  const paid = total(cart);
  if (
    paid <= 0 ||
    paid > data.cash ||
    lines(cart).some((p) => !Number.isSafeInteger(p.qty) || p.qty < 1)
  )
    return data;
  const order = {
    id: data.orders.length + 1,
    items: { ...cart },
    paid,
    seconds: transit,
    received: false,
  };
  return {
    ...data,
    cash: (Math.round(data.cash * 100) - paid * 100) / 100,
    orders: [...data.orders, order],
  };
}
export function tick(data: Save, blocked: boolean): Save {
  if (!data.orders.some((o) => o.seconds > 0)) return data;
  const orders = data.orders.map((o) =>
    o.seconds > 0
      ? { ...o, seconds: o.seconds === 1 && blocked ? 1 : o.seconds - 1 }
      : o,
  );
  return { ...data, orders };
}
export function collect(data: Save): Save {
  if (!data.orders.some(ready)) return data;
  const stock = { ...data.stock };
  const orders = data.orders.map((o) => {
    if (!ready(o)) return o;
    for (const p of lines(o.items)) stock[p.id] = (stock[p.id] ?? 0) + p.qty;
    return { ...o, received: true };
  });
  return supplies({ ...data, orders, stock });
}
