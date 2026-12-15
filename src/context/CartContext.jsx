import { createContext, useContext, useEffect, useState } from "react";

const CartContext = createContext(null);
const STORAGE_KEY = "zoog-cart";

// Сагс нэг удаад зөвхөн НЭГ рестораны хоол агуулна
// (нэг хүргэлт = нэг ресторан).
// Хэлбэр: { restaurant: {id, name, delivery_fee}, items: [{id, name, price, quantity}] }
const emptyCart = { restaurant: null, items: [] };

function readStoredCart() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? emptyCart;
  } catch {
    return emptyCart;
  }
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState(readStoredCart);

  // Хуудсаа refresh хийсэн ч сагс алга болохгүй
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch {
      /* storage боломжгүй бол үл тооно */
    }
  }, [cart]);

  // Өөр рестораны хоол нэмбэл false буцаана (дуудагч нь асууна)
  function addItem(restaurant, item, { replace = false } = {}) {
    if (cart.restaurant && cart.restaurant.id !== restaurant.id && !replace) {
      return false;
    }
    setCart((prev) => {
      const base = prev.restaurant?.id === restaurant.id ? prev : { restaurant, items: [] };
      const existing = base.items.find((i) => i.id === item.id);
      const items = existing
        ? base.items.map((i) => (i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i))
        : [...base.items, { id: item.id, name: item.name, price: item.price, quantity: 1 }];
      return { restaurant, items };
    });
    return true;
  }

  function updateQuantity(itemId, quantity) {
    setCart((prev) => {
      const items =
        quantity <= 0
          ? prev.items.filter((i) => i.id !== itemId)
          : prev.items.map((i) => (i.id === itemId ? { ...i, quantity } : i));
      return items.length ? { ...prev, items } : emptyCart;
    });
  }

  const clear = () => setCart(emptyCart);

  const count = cart.items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, count, subtotal, addItem, updateQuantity, clear }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
