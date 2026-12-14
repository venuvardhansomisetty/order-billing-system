import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

function extractToken(data) {
  let token;

  if (typeof data === "string") {
    token = data.trim();

    try {
      const parsed = JSON.parse(token);
      if (typeof parsed === "string") {
        token = parsed;
      } else if (parsed && typeof parsed === "object") {
        token = parsed.token ?? parsed.accessToken ?? parsed.jwt;
      }
    } catch {
      // Plain text JWT token.
    }
  } else if (data && typeof data === "object") {
    token = data.token ?? data.accessToken ?? data.jwt ?? data.data?.token;
  }

  return typeof token === "string" && token.trim() ? token.trim() : null;
}

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg("");

    if (!username.trim() || !password.trim()) {
      setErrorMsg("Username and password are required.");
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/users/login", {
        username: username.trim(),
        password,
      });

      if (response.data && typeof response.data === "object" && response.data.message) {
        setErrorMsg(response.data.message);
        return;
      }

      const token = extractToken(response.data);
      if (!token) {
        setErrorMsg("Login failed. Server did not return a valid token.");
        return;
      }

      localStorage.setItem("token", token);
      navigate("/dashboard");
    } catch (error) {
      const serverMsg = error.response?.data?.message;
      setErrorMsg(serverMsg || "Login failed. Check your username and password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <form className="login-card" onSubmit={handleSubmit}>
        <h1>Order Billing System</h1>
        <p className="login-subtitle">Inventory &amp; Billing Dashboard</p>

        {errorMsg && <p className="auth-error">{errorMsg}</p>}

        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />

        <button className="login-btn" type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </div>
  );
}

export default Login;
