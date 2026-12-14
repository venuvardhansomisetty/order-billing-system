import { useEffect, useState } from "react";
import api from "../api";

function Dashboard() {
  const [products, setProducts] = useState(0);
  const [customers, setCustomers] = useState(0);
  const [orders, setOrders] = useState(0);
  const [paidInvoices, setPaidInvoices] = useState(0);
  const [pendingInvoices, setPendingInvoices] = useState(0);
  const [revenue, setRevenue] = useState(0);

  useEffect(() => {
    Promise.all([
      api.get("/products"),
      api.get("/customers"),
      api.get("/orders"),
      api.get("/invoices"),
    ])
      .then(([prodRes, custRes, ordRes, invRes]) => {
        setProducts(prodRes.data.length);
        setCustomers(custRes.data.length);
        setOrders(ordRes.data.length);

        const invoices = invRes.data;
        const paid = invoices.filter((inv) => inv.paymentStatus === "PAID");
        const pending = invoices.filter((inv) => inv.paymentStatus === "PENDING");
        const totalRevenue = paid.reduce(
          (sum, inv) => sum + (inv.totalAmount ?? 0),
          0
        );

        setPaidInvoices(paid.length);
        setPendingInvoices(pending.length);
        setRevenue(totalRevenue);
      })
      .catch((error) => {
        console.error("Failed to load dashboard data:", error);
      });
  }, []);

  return (
    <div>
      <h1>Dashboard</h1>

      <div className="stats-grid">
        <div className="stat-card">
          <h2>{products}</h2>
          <p>Total Products</p>
        </div>

        <div className="stat-card">
          <h2>{customers}</h2>
          <p>Total Customers</p>
        </div>

        <div className="stat-card">
          <h2>{orders}</h2>
          <p>Total Orders</p>
        </div>

        <div className="stat-card">
          <h2>₹{revenue}</h2>
          <p>Total Revenue</p>
        </div>

        <div className="stat-card">
          <h2>{paidInvoices}</h2>
          <p>Paid Invoices</p>
        </div>

        <div className="stat-card">
          <h2>{pendingInvoices}</h2>
          <p>Pending Invoices</p>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
