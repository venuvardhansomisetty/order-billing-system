import { useEffect, useState } from "react";
import api from "../api";

function Products() {
  const [products, setProducts] = useState([]);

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

  return (
    <div className="page-container">
      <h2>Products</h2>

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

      {editId && (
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
            <th>Action</th>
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
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}

export default Products;
