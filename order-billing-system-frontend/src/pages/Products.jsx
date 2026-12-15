import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import { getUserRole } from "../auth";

function Products() {
  const role = getUserRole();
  const isAdmin = role === "ADMIN";
  const isCustomer = role === "CUSTOMER";
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [quantities, setQuantities] = useState({});
  const [cart, setCart] = useState([]);
  const [checkingOut, setCheckingOut] = useState(false);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [stockQuantity, setStockQuantity] = useState("");

  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editStock, setEditStock] = useState("");
  const [search, setSearch] = useState("");

  const fetchProducts = async () => {
    try {
      const response = await api.get("/products");
      setProducts(response.data);
    } catch (error) {
      console.error("Failed to load products:", error);
    }
  };

  useEffect(() => {
    api
      .get("/products")
      .then((response) => setProducts(response.data))
      .catch((error) => console.error("Failed to load products:", error));
  }, []);

  const addProduct = async () => {
    if (!name.trim() || price === "" || stockQuantity === "") {
      alert("Please fill in product name, price, and stock quantity.");
      return;
    }

    try {
      await api.post("/products", {
        name: name.trim(),
        price: Number(price),
        stockQuantity: Number(stockQuantity),
      });
      await fetchProducts();
      setName("");
      setPrice("");
      setStockQuantity("");
    } catch (error) {
      alert(error.response?.data?.message || "Failed to add product (Admin role required).");
    }
  };

  const updateProduct = async () => {
    try {
      await api.put(`/products/${editId}`, {
        name: editName.trim(),
        price: Number(editPrice),
        stockQuantity: Number(editStock),
      });
      await fetchProducts();
      setEditId(null);
    } catch (error) {
      alert(error.response?.data?.message || "Failed to update product.");
    }
  };

  const deleteProduct = async (id) => {
    try {
      await api.delete(`/products/${id}`);
      await fetchProducts();
    } catch (error) {
      alert(error.response?.data?.message || "Failed to delete product.");
    }
  };

  const addToCart = (product) => {
    const qty = Number(quantities[product.productId] || 1);
    if (!qty || qty <= 0) {
      alert("Please enter a valid quantity.");
      return;
    }

    const available = product.stockQuantity ?? 0;
    if (qty > available) {
      alert(`Only ${available} left in stock for ${product.name}.`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.productId);
      if (existing) {
        const nextQty = existing.quantity + qty;
        if (nextQty > available) {
          alert(`Only ${available} left in stock for ${product.name}.`);
          return prev;
        }
        return prev.map((item) =>
          item.productId === product.productId
            ? { ...item, quantity: nextQty }
            : item
        );
      }
      return [
        ...prev,
        {
          productId: product.productId,
          name: product.name,
          price: product.price,
          stockQuantity: available,
          quantity: qty,
        },
      ];
    });
  };

  const updateCartQuantity = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          if (nextQty > item.stockQuantity) {
            alert(`Only ${item.stockQuantity} left in stock for ${item.name}.`);
            return item;
          }
          return { ...item, quantity: nextQty };
        })
        .filter(Boolean)
    );
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const checkoutCart = async () => {
    if (cart.length === 0) {
      alert("Your cart is empty.");
      return;
    }

    setCheckingOut(true);
    try {
      const response = await api.post("/orders/place-order", {
        items: cart.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      });
      const total = response.data?.invoice?.totalAmount ?? cartTotal;
      setCart([]);
      await fetchProducts();
      alert(`Order #${response.data?.orderId ?? ""} placed! Total Bill: ₹${total}`);
      navigate("/orders");
    } catch (error) {
      alert(error.response?.data?.message || "Failed to place order.");
    } finally {
      setCheckingOut(false);
    }
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div className="page-container">
      <h2>Products</h2>

      {isAdmin && (
        <div className="form-card">
          <h3>Add Product</h3>

          <input
            placeholder="Product Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <input
            type="number"
            placeholder="Price"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />

          <input
            type="number"
            placeholder="Stock Quantity"
            value={stockQuantity}
            onChange={(e) => setStockQuantity(e.target.value)}
          />

          <button onClick={addProduct}>Add Product</button>
        </div>
      )}

      {isAdmin && editId && (
        <div className="form-card">
          <h3>Edit Product</h3>

          <input
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
          />

          <input
            type="number"
            value={editPrice}
            onChange={(e) => setEditPrice(e.target.value)}
          />

          <input
            type="number"
            value={editStock}
            onChange={(e) => setEditStock(e.target.value)}
          />

          <button onClick={updateProduct}>Update Product</button>
        </div>
      )}

      {isCustomer && cart.length > 0 && (
        <div className="cart-card">
          <h3>Your Cart (1 Combined Bill)</h3>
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
              {cart.map((item) => (
                <tr key={item.productId}>
                  <td>{item.name}</td>
                  <td>₹{item.price}</td>
                  <td>
                    <button onClick={() => updateCartQuantity(item.productId, -1)}>
                      -
                    </button>
                    <span style={{ margin: "0 10px" }}>{item.quantity}</span>
                    <button onClick={() => updateCartQuantity(item.productId, 1)}>
                      +
                    </button>
                  </td>
                  <td>₹{item.price * item.quantity}</td>
                  <td>
                    <button
                      style={{ backgroundColor: "#d32f2f", color: "white" }}
                      onClick={() => removeFromCart(item.productId)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="cart-footer">
            <strong>Total Bill: ₹{cartTotal}</strong>
            <button onClick={checkoutCart} disabled={checkingOut}>
              {checkingOut ? "Placing Order..." : "Buy All as One Bill"}
            </button>
          </div>
        </div>
      )}

      <input
        className="search-box"
        placeholder="Search Product..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <table className="data-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Name</th>
            <th>Price</th>
            <th>Stock</th>
            {(isAdmin || isCustomer) && <th>Action</th>}
          </tr>
        </thead>

        <tbody>
          {products
            .filter((product) =>
              (product.name ?? "").toLowerCase().includes(search.toLowerCase())
            )
            .map((product) => (
              <tr key={product.productId}>
                <td>{product.productId}</td>
                <td>{product.name}</td>
                <td>₹{product.price}</td>
                <td>{product.stockQuantity}</td>
                {isAdmin && (
                  <td>
                    <button
                      onClick={() => {
                        setEditId(product.productId);
                        setEditName(product.name ?? "");
                        setEditPrice(product.price ?? "");
                        setEditStock(product.stockQuantity ?? "");
                      }}
                    >
                      Edit
                    </button>

                    <button
                      style={{
                        marginLeft: "10px",
                        backgroundColor: "red",
                        color: "white",
                      }}
                      onClick={() => deleteProduct(product.productId)}
                    >
                      Delete
                    </button>
                  </td>
                )}
                {isCustomer && (
                  <td>
                    <input
                      type="number"
                      min="1"
                      max={product.stockQuantity || 1}
                      style={{ width: "70px", padding: "6px", marginRight: "8px" }}
                      value={quantities[product.productId] ?? 1}
                      onChange={(e) =>
                        setQuantities((prev) => ({
                          ...prev,
                          [product.productId]: e.target.value,
                        }))
                      }
                    />
                    <button
                      disabled={(product.stockQuantity ?? 0) <= 0}
                      onClick={() => addToCart(product)}
                    >
                      {(product.stockQuantity ?? 0) <= 0
                        ? "Out of Stock"
                        : "Add to Cart"}
                    </button>
                  </td>
                )}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

export default Products;
