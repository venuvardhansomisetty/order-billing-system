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
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("ADMIN");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!username.trim() || !password.trim()) {
      setErrorMsg("Username and password are required.");
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        await api.post("/users/register", {
          username: username.trim(),
          password,
          role,
        });
        setSuccessMsg("Account registered! Signing in...");
      }

      const response = await api.post("/users/login", {
        username: username.trim(),
        password,
      });

      const token = extractToken(response.data);
      if (!token) {
        setErrorMsg("Login succeeded, but the server did not return a readable token.");
        return;
      }

      localStorage.setItem("token", token);
      navigate("/dashboard");
    } catch (error) {
      const serverMsg = error.response?.data?.message;
      setErrorMsg(
        serverMsg ||
          (isRegister
            ? "Registration failed. Try a different username."
            : "Login failed. Check your username and password.")
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <form className="login-card" onSubmit={handleSubmit}>
        <h1>Order Billing System</h1>
        <p className="login-subtitle">
          {isRegister ? "Create an Account" : "Inventory & Billing Dashboard"}
        </p>

        {errorMsg && <p className="auth-error">{errorMsg}</p>}
        {successMsg && <p className="auth-success">{successMsg}</p>}

        <input
          type="text"
          placeholder="Username or Email"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />

        {isRegister && (
          <select
            className="login-select"
            value={role}
            onChange={(event) => setRole(event.target.value)}
          >
            <option value="ADMIN">ADMIN</option>
            <option value="USER">USER</option>
          </select>
        )}

        <button className="login-btn" type="submit" disabled={loading}>
          {loading ? "Please wait..." : isRegister ? "Register & Sign In" : "Sign In"}
        </button>

        <button
          type="button"
          className="auth-toggle-btn"
          onClick={() => {
            setIsRegister((prev) => !prev);
            setErrorMsg("");
            setSuccessMsg("");
          }}
        >
          {isRegister
            ? "Already have an account? Sign In"
            : "New user? Register an account"}
        </button>
      </form>
    </div>
  );
}

export default Login;
