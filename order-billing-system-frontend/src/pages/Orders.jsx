import { useEffect, useState } from "react";
import api from "../api";
import { getUserRole } from "../auth";

function Orders() {
  const role = getUserRole();
  const isStaff = role === "ADMIN" || role === "CASHIER";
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
      <h2>{isStaff ? "Orders" : "Cart History"}</h2>

      <table className="data-table">
        <thead>
          <tr>
            <th>Order ID</th>
            <th>Date</th>
            <th>Products</th>
            <th>Total Bill</th>
            <th>Order Status</th>
            <th>Payment</th>
            {isStaff && <th>Customer</th>}
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {orders.map((order) => {
            const paymentStatus = order.invoice?.paymentStatus ?? "PENDING";
            const itemsSummary =
              order.items && order.items.length > 0
                ? order.items
                    .map((item) => `${item.product?.name ?? "Item"} × ${item.quantity}`)
                    .join(", ")
                : "—";

            return (
              <tr key={order.orderId}>
                <td>{order.orderId}</td>
                <td>{order.orderDate}</td>
                <td>{itemsSummary}</td>
                <td>₹{order.invoice?.totalAmount ?? 0}</td>
                <td>{order.status}</td>
                <td>{paymentStatus}</td>
                {isStaff && <td>{order.customer?.name}</td>}
                <td>
                  {order.status === "PENDING" && paymentStatus !== "PAID" && (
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
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default Orders;
