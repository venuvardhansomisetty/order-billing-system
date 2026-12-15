import { useEffect, useState } from "react";
import api from "../api";

function Orders() {
  const [orders, setOrders] = useState([]);

  const fetchOrders = async () => {
    try {
      const response = await api.get("/orders");
      setOrders(response.data);
    } catch (error) {
      console.error("Failed to load orders:", error);
    }
  };

  useEffect(() => {
    api
      .get("/orders")
      .then((response) => setOrders(response.data))
      .catch((error) => console.error("Failed to load orders:", error));
  }, []);

  const cancelOrder = async (orderId) => {
    try {
      await api.put(`/orders/${orderId}/cancel`);
      await fetchOrders();
    } catch (error) {
      alert(error.response?.data?.message || "Failed to cancel order.");
    }
  };

  return (
    <div className="page-container">
      <h2>Orders</h2>

      <table className="data-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Date</th>
            <th>Status</th>
            <th>Customer</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {orders.map((order) => (
            <tr key={order.orderId}>
              <td>{order.orderId}</td>
              <td>{order.orderDate}</td>
              <td>{order.status}</td>
              <td>{order.customer?.name}</td>
              <td>
                {order.status === "PENDING" && (
                  <button
                    style={{
                      backgroundColor: "#d32f2f",
                      color: "white",
                      border: "none",
                      padding: "6px 12px",
                      borderRadius: "4px",
                      cursor: "pointer",
                    }}
                    onClick={() => cancelOrder(order.orderId)}
                  >
                    Cancel Order
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Orders;
