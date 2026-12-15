import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  Navigate,
} from "react-router-dom";

import Login from "./pages/Login";
import Products from "./pages/Products";
import Customers from "./pages/Customers";
import Orders from "./pages/Orders";
import Invoices from "./pages/Invoices";
import Dashboard from "./pages/Dashboard";
import PlaceOrder from "./pages/PlaceOrder";
import { getDefaultRoute, getUsername, getUserRole } from "./auth";

function getNavLinks(role) {
  if (role === "CUSTOMER") {
    return [
      { to: "/products", label: "Products & Cart" },
      { to: "/orders", label: "Cart History" },
      { to: "/invoices", label: "My Bills" },
    ];
  }
  if (role === "CASHIER") {
    return [
      { to: "/products", label: "Products" },
      { to: "/customers", label: "Customers" },
      { to: "/place-order", label: "Place Order" },
      { to: "/orders", label: "Orders" },
      { to: "/invoices", label: "Invoices" },
    ];
  }
  return [
    { to: "/dashboard", label: "Dashboard" },
    { to: "/products", label: "Products" },
    { to: "/customers", label: "Customers" },
    { to: "/place-order", label: "Place Order" },
    { to: "/orders", label: "Orders" },
    { to: "/invoices", label: "Invoices" },
  ];
}

function RoleRoute({ allowedRoles, role, children }) {
  if (!allowedRoles.includes(role)) {
    return <Navigate to={getDefaultRoute(role)} replace />;
  }
  return children;
}

function ProtectedLayout() {
  const token = localStorage.getItem("token");
  const role = getUserRole();
  const username = getUsername();

  if (!token || !role) {
    return <Navigate to="/" replace />;
  }

  const visibleLinks = getNavLinks(role);
  const fallbackRoute = getDefaultRoute(role);

  return (
    <div className="dashboard">
      <div className="sidebar">
        <h2>Billing App</h2>

        <div className="user-badge">
          <div>{username}</div>
          <small>{role}</small>
        </div>

        {visibleLinks.map((item) => (
          <Link key={item.to} to={item.to}>
            {item.label}
          </Link>
        ))}

        <button
          className="logout-btn"
          onClick={() => {
            localStorage.removeItem("token");
            window.location.href = "/";
          }}
        >
          Logout
        </button>
      </div>

      <div className="content">
        <Routes>
          <Route
            path="/dashboard"
            element={
              <RoleRoute allowedRoles={["ADMIN"]} role={role}>
                <Dashboard />
              </RoleRoute>
            }
          />
          <Route
            path="/products"
            element={
              <RoleRoute allowedRoles={["ADMIN", "CASHIER", "CUSTOMER"]} role={role}>
                <Products />
              </RoleRoute>
            }
          />
          <Route
            path="/customers"
            element={
              <RoleRoute allowedRoles={["ADMIN", "CASHIER"]} role={role}>
                <Customers />
              </RoleRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <RoleRoute allowedRoles={["ADMIN", "CASHIER", "CUSTOMER"]} role={role}>
                <Orders />
              </RoleRoute>
            }
          />
          <Route
            path="/invoices"
            element={
              <RoleRoute allowedRoles={["ADMIN", "CASHIER", "CUSTOMER"]} role={role}>
                <Invoices />
              </RoleRoute>
            }
          />
          <Route
            path="/place-order"
            element={
              <RoleRoute allowedRoles={["ADMIN", "CASHIER"]} role={role}>
                <PlaceOrder />
              </RoleRoute>
            }
          />
          <Route path="*" element={<Navigate to={fallbackRoute} replace />} />
        </Routes>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/*" element={<ProtectedLayout />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
