import { useEffect, useState } from "react";
import api from "../api";
import { getUsername, getUserRole } from "../auth";

function PlaceOrder() {
  const role = getUserRole();
  const isStaff = role === "ADMIN" || role === "CASHIER";
  const username = getUsername();

  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);

  const [customerId, setCustomerId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("");

  useEffect(() => {
    const requests = [api.get("/products")];
    if (isStaff) {
      requests.push(api.get("/customers"));
    }

    Promise.all(requests)
      .then(([prodRes, custRes]) => {
        setProducts(prodRes.data);
        if (custRes) {
          setCustomers(custRes.data);
        }
      })
      .catch((error) => {
        console.error("Failed to load order options:", error);
      });
  }, [isStaff]);

  const placeOrder = async () => {
    const qty = Number(quantity);
    if ((isStaff && !customerId) || !productId || !qty || qty <= 0) {
      alert("Please fill in all required order fields with a valid quantity.");
      return;
    }

    try {
      const payload = {
        items: [
          {
            productId: Number(productId),
            quantity: qty,
          },
        ],
      };
      if (isStaff) {
        payload.customerId = Number(customerId);
      }

      await api.post("/orders/place-order", payload);

      alert("Order Placed");
      setCustomerId("");
      setProductId("");
      setQuantity("");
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
        {isStaff ? (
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
        ) : (
          <input type="text" value={`Customer: ${username}`} disabled />
        )}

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

        <button onClick={placeOrder}>Place Order</button>
      </div>
    </div>
  );
}

export default PlaceOrder;
