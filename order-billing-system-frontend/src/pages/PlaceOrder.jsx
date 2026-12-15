import { useEffect, useState } from "react";
import api from "../api";

function PlaceOrder() {
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);

  const [customerId, setCustomerId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [items, setItems] = useState([]);

  useEffect(() => {
    Promise.all([api.get("/customers"), api.get("/products")])
      .then(([custRes, prodRes]) => {
        setCustomers(custRes.data);
        setProducts(prodRes.data);
      })
      .catch((error) => {
        console.error("Failed to load customers/products:", error);
      });
  }, []);

  const addItem = () => {
    const qty = Number(quantity);
    const product = products.find((p) => String(p.productId) === String(productId));
    if (!product || !qty || qty <= 0) {
      alert("Select a product and valid quantity.");
      return;
    }

    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.productId
            ? { ...i, quantity: i.quantity + qty }
            : i
        );
      }
      return [
        ...prev,
        {
          productId: product.productId,
          name: product.name,
          price: product.price,
          quantity: qty,
        },
      ];
    });
    setProductId("");
    setQuantity("1");
  };

  const placeOrder = async () => {
    if (!customerId) {
      alert("Please select a customer.");
      return;
    }

    const orderItems =
      items.length > 0
        ? items.map((i) => ({ productId: i.productId, quantity: i.quantity }))
        : productId && Number(quantity) > 0
          ? [{ productId: Number(productId), quantity: Number(quantity) }]
          : [];

    if (orderItems.length === 0) {
      alert("Please add at least one product.");
      return;
    }

    try {
      const res = await api.post("/orders/place-order", {
        customerId: Number(customerId),
        items: orderItems,
      });

      alert(`Order #${res.data?.orderId ?? ""} placed! Total: ₹${res.data?.invoice?.totalAmount ?? ""}`);
      setCustomerId("");
      setProductId("");
      setQuantity("1");
      setItems([]);
      const prodRes = await api.get("/products");
      setProducts(prodRes.data);
    } catch (error) {
      alert(error.response?.data?.message || "Failed to place order.");
    }
  };

  return (
    <div className="page-container">
      <h2>Place Order</h2>

      <div className="form-card">
        <select
          value={customerId}
          onChange={(e) => setCustomerId(e.target.value)}
        >
          <option value="">Select Customer</option>

          {customers.map((customer) => (
            <option key={customer.customerId} value={customer.customerId}>
              {customer.name}
            </option>
          ))}
        </select>

        <select
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
        >
          <option value="">Select Product</option>

          {products.map((product) => (
            <option key={product.productId} value={product.productId}>
              {product.name} - ₹{product.price} (Stock: {product.stockQuantity})
            </option>
          ))}
        </select>

        <input
          type="number"
          min="1"
          placeholder="Quantity"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />

        <button type="button" onClick={addItem}>
          Add Item
        </button>

        <button type="button" onClick={placeOrder}>
          Place Order (One Bill)
        </button>
      </div>

      {items.length > 0 && (
        <div className="cart-card">
          <h3>Order Items</h3>
          <table className="data-table" style={{ marginTop: "10px" }}>
            <thead>
              <tr>
                <th>Product</th>
                <th>Price</th>
                <th>Quantity</th>
                <th>Subtotal</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.productId}>
                  <td>{item.name}</td>
                  <td>₹{item.price}</td>
                  <td>{item.quantity}</td>
                  <td>₹{item.price * item.quantity}</td>
                  <td>
                    <button
                      style={{ backgroundColor: "#d32f2f", color: "white" }}
                      onClick={() =>
                        setItems((prev) =>
                          prev.filter((i) => i.productId !== item.productId)
                        )
                      }
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default PlaceOrder;
