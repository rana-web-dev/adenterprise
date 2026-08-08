export interface CartItem {
    _id: string;
    name: string;
    category: string;
    salePrice: number;
    regularPrice: number;
    stock: number;
    images: string[];
    quantity: number;
}

export const CART_STORAGE_KEY = 'asenterprise-cart';

export const readCart = (): CartItem[] => {
    if (typeof window === 'undefined') {
        return [];
    }

    try {
        const storedCart = window.localStorage.getItem(CART_STORAGE_KEY);
        if (!storedCart) {
            return [];
        }

        const parsedCart = JSON.parse(storedCart) as CartItem[];
        return Array.isArray(parsedCart) ? parsedCart : [];
    } catch (error) {
        console.error('Unable to parse cart from storage:', error);
        return [];
    }
};

export const saveCart = (cartItems: CartItem[]) => {
    if (typeof window === 'undefined') {
        return;
    }

    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    try {
        // notify listeners in the app that the cart changed
        window.dispatchEvent(new CustomEvent('cart:updated', { detail: cartItems }));
    } catch (e) {
        // ignore in non-browser environments
    }
};

export const addToCart = (product: Omit<CartItem, 'quantity'>) => {
    const cart = readCart();
    const existingItem = cart.find((item) => item._id === product._id);

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }

    saveCart(cart);
    return cart;
};

export const updateCartQuantity = (productId: string, quantity: number) => {
    const cart = readCart();
    const nextCart = cart
        .map((item) => {
            if (item._id !== productId) {
                return item;
            }

            const safeQuantity = Math.max(1, quantity);
            return {
                ...item,
                quantity: safeQuantity,
            };
        })
        .filter((item) => item.quantity > 0);

    saveCart(nextCart);
    return nextCart;
};

export const removeCartItem = (productId: string) => {
    const cart = readCart().filter((item) => item._id !== productId);
    saveCart(cart);
    return cart;
};

export const clearCart = () => {
    if (typeof window === 'undefined') {
        return [];
    }

    window.localStorage.removeItem(CART_STORAGE_KEY);
    return [];
};

export const getCartTotals = (cartItems: CartItem[]) => {
    const subtotal = cartItems.reduce((total, item) => total + item.salePrice * item.quantity, 0);
    const shipping = cartItems.length > 0 ? 80 : 0;
    const total = subtotal + shipping;

    return { subtotal, shipping, total };
};
