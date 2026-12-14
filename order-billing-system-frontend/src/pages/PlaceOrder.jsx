import { useEffect, useState } from "react";
import api from "../api";

function PlaceOrder() {
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);

  const [customerId, setCustomerId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("");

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

  const placeOrder = async () => {
    const qty = Number(quantity);
    if (!customerId || !productId || !qty || qty <= 0) {
      alert("Please select a customer, a product, and enter a valid quantity.");
      return;
    }

    try {
      await api.post("/orders/place-order", {
        customerId: Number(customerId),
        items: [
          {
            productId: Number(productId),
            quantity: qty,
          },
        ],
      });

      alert("Order Placed");
      setCustomerId("");
      setProductId("");
      setQuantity("");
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
              {product.name} (Stock: {product.stockQuantity})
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

        <button onClick={placeOrder}>Place Order</button>
      </div>
    </div>
  );
}

export default PlaceOrder;
