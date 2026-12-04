
import { useEffect, useState, type FormEvent } from "react";
import "./App.css";

const API = "http://localhost:5001/api";

type User = {
  _id: string;
  name: string;
  email: string;
  role: "customer" | "provider" | "admin";
  isVerified?: boolean;
};

type Booking = {
  _id: string;
  trackingNumber: string;
  serviceName: string;
  serviceCategory: string;
  area: string;
  address: string;
  status: string;
  scheduledAt: string;
  history?: { status: string; createdAt: string }[];
  provider?: string;
};

type ProviderApplication = {
  _id: string;
  user?: {
    name?: string;
    email?: string;
  };
  status?: string;
};

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("user");
    return saved ? JSON.parse(saved) : null;
  });

  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loginRole, setLoginRole] = useState<
    "customer" | "provider" | "admin"
  >("customer");

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [pending, setPending] = useState<ProviderApplication[]>([]);
  const [available, setAvailable] = useState<Booking[]>([]);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState("All");

  const [documents, setDocuments] = useState<FileList | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "customer",
  });

  const [bookingForm, setBookingForm] = useState({
    serviceCategory: "Home Services",
    serviceName: "Home Cleaning",
    area: "",
    address: "",
    description: "",
    scheduledAt: "",
  });

  async function request(path: string, method = "GET", body?: any) {
    const response = await fetch(`${API}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Request failed");
    }

    return data;
  }

  async function authenticate(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const data = await request(
        mode === "login" ? "/auth/login" : "/auth/register",
        "POST",
        form
      );

      if (mode === "register") {
        setMessage("Account created! Please log in.");
        setMode("login");
        setLoginRole(form.role as "customer" | "provider");
      } else {
        if (data.user.role !== loginRole) {
          setMessage(
            "This account does not belong to the selected login portal."
          );
          return;
        }

        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));

        setToken(data.token);
        setUser(data.user);
        setMessage("Welcome to Sahulat!");
      }
    } catch (error: any) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadDashboard() {
    if (!user || !token) return;

    try {
      if (user.role === "customer") {
        const data = await request("/bookings/my");
        setBookings(data);
      } else if (user.role === "provider") {
        const myBookings = await request("/bookings/my");
        const availableJobs = await request("/bookings/available");

        setBookings(myBookings);
        setAvailable(availableJobs);
      } else if (user.role === "admin") {
        const allBookings = await request("/bookings/admin/all");
        const pendingProviders = await request("/providers/pending");

        setBookings(allBookings);
        setPending(pendingProviders);
      }
    } catch (error: any) {
      setMessage(error.message);
    }
  }

  useEffect(() => {
    if (user && token) {
      loadDashboard();
    }
  }, [user, token]);

  async function createBooking(e: FormEvent) {
    e.preventDefault();

    try {
      const data = await request("/bookings", "POST", bookingForm);

      setMessage(
        `Booking created! Tracking: ${data.booking.trackingNumber}`
      );

      setBookingForm({
        serviceCategory: "Home Services",
        serviceName: "Home Cleaning",
        area: "",
        address: "",
        description: "",
        scheduledAt: "",
      });

      await loadDashboard();
    } catch (error: any) {
      setMessage(error.message);
    }
  }

  async function perform(path: string, method = "PATCH", body?: any) {
    try {
      const data = await request(path, method, body);
      setMessage(data.message || "Action successful");
      await loadDashboard();
    } catch (error: any) {
      setMessage(error.message);
    }
  }

  async function uploadProviderDocuments(e: FormEvent) {
    e.preventDefault();

    if (!documents || documents.length === 0) {
      setMessage("Please select at least one document.");
      return;
    }

    const formData = new FormData();

    Array.from(documents).forEach((file) => {
      formData.append("documents", file);
    });

    try {
      const response = await fetch(`${API}/providers/documents`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Document upload failed");
      }

      setMessage(data.message || "Documents uploaded successfully.");
      setDocuments(null);
      setFileInputKey((previous) => previous + 1);

      await loadDashboard();
    } catch (error: any) {
      setMessage(error.message);
    }
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken("");
    setUser(null);
    setBookings([]);
    setPending([]);
    setAvailable([]);
    setStatusFilter("All");
    setDocuments(null);
    setMessage("You have logged out.");
  }

  if (!user) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <div className="brand-mark">S</div>

          <p className="eyebrow">YOUR EVERYDAY HELP, ONE PLACE</p>

          <h1>
            {mode === "register"
              ? "Create Account"
              : loginRole === "admin"
              ? "Admin Login"
              : loginRole === "provider"
              ? "Provider Login"
              : "Welcome to Sahulat."}
          </h1>

          <p className="muted">
            Book trusted home and health services with ease.
          </p>

          <div className="tabs">
            <button
              type="button"
              onClick={() => {
                setLoginRole("customer");
                setMode("login");
              }}
            >
              Customer
            </button>

            <button
              type="button"
              onClick={() => {
                setLoginRole("provider");
                setMode("login");
              }}
            >
              Provider
            </button>

            <button
              type="button"
              onClick={() => {
                setLoginRole("admin");
                setMode("login");
              }}
            >
              Admin Login
            </button>

            <button
              type="button"
              onClick={() => {
                setMode("register");
                setForm({
                  name: "",
                  email: "",
                  password: "",
                  role: "customer",
                });
              }}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={authenticate} className="form">
            {mode === "register" && (
              <label>
                Full name
                <input
                  required
                  placeholder="Your name"
                  value={form.name}
                  onChange={(e) =>
                    setForm({ ...form, name: e.target.value })
                  }
                />
              </label>
            )}

            <label>
              Email address
              <input
                required
                type="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
              />
            </label>

            <label>
              Password
              <input
                required
                type="password"
                minLength={8}
                placeholder="At least 8 characters"
                value={form.password}
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
                }
              />
            </label>

            {mode === "register" && (
              <label>
                Account type
                <select
                  value={form.role}
                  onChange={(e) =>
                    setForm({ ...form, role: e.target.value })
                  }
                >
                  <option value="customer">Customer</option>
                  <option value="provider">Service Provider</option>
                </select>
              </label>
            )}

            <button className="primary full" disabled={loading}>
              {loading
                ? "Please wait..."
                : mode === "login"
                ? "Login to Sahulat →"
                : "Create account →"}
            </button>
          </form>

          {message && <p className="notice">{message}</p>}

          <p className="tiny">
            Secure access • Simple booking • Reliable service
          </p>
        </section>
      </main>
    );
  }

  const totalBookings = bookings.length;

  const requestedBookings = bookings.filter(
    (b) => b.status === "Requested"
  ).length;

  const activeBookings = bookings.filter((b) =>
    ["Accepted", "On the way", "In Progress"].includes(b.status)
  ).length;

  const completedBookings = bookings.filter(
    (b) => b.status === "Completed"
  ).length;

  const filteredBookings = bookings.filter(
    (b) => statusFilter === "All" || b.status === statusFilter
  );

  return (
    <main className="dashboard">
      <aside className="sidebar">
        <div className="logo">
          <span>S</span> Sahulat
        </div>

        <p className="side-label">WORKSPACE</p>

        <div className="side-link selected">▦ &nbsp; Dashboard</div>

        <div className="side-link">
          ◷ &nbsp; {user.role === "provider" ? "My Jobs" : "Bookings"}
        </div>

        <div className="side-bottom">
          <div className="avatar">
            {user.name.charAt(0).toUpperCase()}
          </div>

          <div className="profile">
            <b>{user.name}</b>
            <small>{user.role}</small>
          </div>

          <button className="logout" onClick={logout}>
            ↪ Logout
          </button>
        </div>
      </aside>

      <section className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">SAHULAT / WORKSPACE</p>

            <h2>
              {user.role === "admin"
                ? "Admin Dashboard"
                : user.role === "provider"
                ? "Provider Dashboard"
                : "Customer Dashboard"}
            </h2>
          </div>

          <div className="user-chip">
            {user.name}
            <span className="role-pill">{user.role}</span>
          </div>
        </header>

        {message && (
          <div className="notice">
            {message}
            <button onClick={() => setMessage("")}>×</button>
          </div>
        )}

        <div className="welcome">
          <div>
            <p className="eyebrow">GOOD TO SEE YOU</p>

            <h1>
              {user.role === "customer"
                ? "What can we help you with?"
                : user.role === "provider"
                ? "Manage your service jobs."
                : "Marketplace overview."}
            </h1>

            <p className="muted">
              Everything you need, organized in one simple place.
            </p>
          </div>

          <div className="welcome-icon">✦</div>
        </div>

        <div className="stats">
          <div className="stat-card">
            <span>Total bookings</span>
            <strong>{totalBookings}</strong>
            <small>All booking records</small>
          </div>

          <div className="stat-card">
            <span>Requested</span>
            <strong>{requestedBookings}</strong>
            <small>Waiting for a provider</small>
          </div>

          <div className="stat-card">
            <span>In progress</span>
            <strong>{activeBookings}</strong>
            <small>Currently active</small>
          </div>

          <div className="stat-card">
            <span>Completed</span>
            <strong>{completedBookings}</strong>
            <small>Successfully completed</small>
          </div>
        </div>

        {/* CUSTOMER BOOKING */}
       
{/* CUSTOMER BOOKING ACTIVITY */}
{user.role === "customer" && (
  <section className="panel">
    <div className="panel-heading">
      <div>
        <p className="eyebrow">CUSTOMER ACTIVITY</p>
        <h3>My Bookings</h3>
      </div>
      <button className="refresh" onClick={loadDashboard}>
        ↻ Refresh
      </button>
    </div>

    {bookings.length === 0 ? (
      <p className="muted">You have no bookings yet.</p>
    ) : (
      bookings.map((booking) => (
        <div className="booking-row" key={booking._id}>
          <div>
            <b>{booking.serviceName}</b>
            <p>{booking.trackingNumber} · {booking.area}</p>
            <small>{new Date(booking.scheduledAt).toLocaleString()}</small>
          </div>
          <div className="booking-actions">
            <span className="status">{booking.status}</span>
            {booking.status === "Requested" && (
              <button
                className="secondary small"
                onClick={() => perform(`/bookings/${booking._id}/cancel`)}
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      ))
    )}
  </section>
)}

{/* PROVIDER JOB ACTIVITY */}
{user.role === "provider" && (
  <section className="panel">
    <div className="panel-heading">
      <div>
        <p className="eyebrow">PROVIDER ACTIVITY</p>
        <h3>My Assigned Jobs</h3>
      </div>
      <button className="refresh" onClick={loadDashboard}>
        ↻ Refresh
      </button>
    </div>

    {bookings.length === 0 ? (
      <p className="muted">No assigned jobs yet.</p>
    ) : (
      bookings.map((booking) => (
        <div className="booking-row" key={booking._id}>
          <div>
            <b>{booking.serviceName}</b>
            <p>{booking.trackingNumber} · {booking.area}</p>
            <small>{new Date(booking.scheduledAt).toLocaleString()}</small>
          </div>
          <div className="booking-actions">
            <span className="status">{booking.status}</span>
            {booking.status !== "Completed" &&
              booking.status !== "Cancelled" && (
                <button
                  className="primary small"
                  onClick={() => {
                    const next: Record<string, string> = {
                      Accepted: "On the way",
                      "On the way": "In Progress",
                      "In Progress": "Completed",
                    };
                    if (next[booking.status]) {
                      perform(
                        `/bookings/${booking._id}/status`,
                        "PATCH",
                        { status: next[booking.status] }
                      );
                    }
                  }}
                >
                  Next status
                </button>
              )}
          </div>
        </div>
      ))
    )}
  </section>
)}

{/* ADMIN BOOKING ACTIVITY */}
{user.role === "admin" && (
  <section className="panel">
    <div className="panel-heading">
      <div>
        <p className="eyebrow">MARKETPLACE MANAGEMENT</p>
        <h3>All Platform Bookings</h3>
      </div>
      <button className="refresh" onClick={loadDashboard}>
        ↻ Refresh
      </button>
    </div>

    <select
      value={statusFilter}
      onChange={(e) => setStatusFilter(e.target.value)}
      className="filter-select"
    >
      <option value="All">All Bookings</option>
      <option value="Requested">Requested</option>
      <option value="Accepted">Accepted</option>
      <option value="On the way">On the way</option>
      <option value="In Progress">In Progress</option>
      <option value="Completed">Completed</option>
      <option value="Cancelled">Cancelled</option>
    </select>

    {filteredBookings.length === 0 ? (
      <p className="muted">No bookings found.</p>
    ) : (
      filteredBookings.map((booking) => (
        <div className="booking-row" key={booking._id}>
          <div>
            <b>{booking.serviceName}</b>
            <p>{booking.trackingNumber} · {booking.area}</p>
            <small>{new Date(booking.scheduledAt).toLocaleString()}</small>
          </div>
          <span className="status">{booking.status}</span>
        </div>
      ))
    )}
  </section>
)}


        <footer>
          © 2026 Sahulat Platform · Making everyday services easier.
        </footer>
      </section>
    </main>
  );
}
