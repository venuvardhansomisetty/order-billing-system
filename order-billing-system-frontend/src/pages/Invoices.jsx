import { useEffect, useState } from "react";
import api from "../api";
import { getUserRole } from "../auth";

function Invoices() {
  const role = getUserRole();
  const canMarkPaid = role === "ADMIN" || role === "CASHIER";
  const [invoices, setInvoices] = useState([]);

  const fetchInvoices = async () => {
    try {
      const response = await api.get("/invoices");
      setInvoices(response.data);
    } catch (error) {
      console.error("Failed to load invoices:", error);
    }
  };

  useEffect(() => {
    api
      .get("/invoices")
      .then((response) => setInvoices(response.data))
      .catch((error) => console.error("Failed to load invoices:", error));
  }, []);

  const markAsPaid = async (id) => {
    try {
      await api.put(`/invoices/${id}/status/PAID`, {});
      await fetchInvoices();
    } catch (error) {
      alert(error.response?.data?.message || "Failed to update invoice status.");
    }
  };

  return (
    <div className="page-container">
      <h2>{canMarkPaid ? "Invoices" : "My Bills"}</h2>

      <table className="data-table">
        <thead>
          <tr>
            <th>Invoice ID</th>
            <th>Order ID</th>
            {canMarkPaid && <th>Customer</th>}
            <th>Amount</th>
            <th>Status</th>
            {canMarkPaid && <th>Action</th>}
          </tr>
        </thead>

        <tbody>
          {invoices.map((invoice) => (
            <tr key={invoice.invoiceId}>
              <td>{invoice.invoiceId}</td>
              <td>{invoice.order?.orderId}</td>
              {canMarkPaid && <td>{invoice.order?.customer?.name}</td>}
              <td>₹{invoice.totalAmount}</td>
              <td>{invoice.paymentStatus}</td>
              {canMarkPaid && (
                <td>
                  {invoice.paymentStatus === "PENDING" && (
                    <button onClick={() => markAsPaid(invoice.invoiceId)}>
                      Mark Paid
                    </button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Invoices;
