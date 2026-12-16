import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState
} from "react";
import "./App.css";

const API = process.env.REACT_APP_API_URL ||
    (process.env.NODE_ENV === "development" ? "http://localhost:5000/api" : "/api");

const categories = [
    "Food",
    "Shopping",
    "Travel",
    "Bills",
    "Entertainment",
    "Health",
    "Education",
    "Salary",
    "Freelance",
    "Other"
];

const pageTitles = {
    dashboard: "Dashboard",
    transactions: "Transactions",
    reports: "Reports",
    settings: "Settings"
};

const navItems = [
    { id: "dashboard", label: "Dashboard", icon: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z" },
    { id: "transactions", label: "Transactions", icon: "M3 7h18l-4 -4M21 17H3l4 4" },
    { id: "reports", label: "Reports", icon: "M10 3a9 9 0 1 0 11 11H10z M14 2v8h8a9 9 0 0 0 -8 -8Z" },
    { id: "settings", label: "Settings", icon: "M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z" }
];

// ---------- helpers ----------

const fmt = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

const formatDate = (value) =>
    new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });

const todayString = () => {
    const d = new Date();
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d - offset).toISOString().slice(0, 10);
};

const readJSON = (key) => {
    try {
        return JSON.parse(localStorage.getItem(key));
    } catch {
        return null;
    }
};

const saveSession = (token, user) => {
    localStorage.setItem("expense_token", token);
    localStorage.setItem("expense_user", JSON.stringify(user));
};

const parseResponse = async (response) => {
    try {
        return await response.json();
    } catch {
        return {};
    }
};


// =====================================================
// AUTH SCREEN
// =====================================================

function Waves() {
    return <svg className="waves" viewBox="0 0 440 180" preserveAspectRatio="none" aria-hidden="true">
        {Array.from({length:34},(_,i) => <path key={i} fill="none" stroke="white" opacity=".26" strokeWidth=".9"
          d={`M-5 ${165+i*3} C170 ${190-i*2} 225 ${200-i*6} 325 ${55+i*4} S460 ${155-i*6} 500 ${35+i*2}`}/>)}
    </svg>;
}

function Coil() {
    return <svg className="coil" viewBox="0 0 240 240" aria-hidden="true">
        {Array.from({length:72}, (_,n) =>
            <ellipse key={n} cx="120" cy="83" rx="85" ry="38" fill="none" stroke="currentColor"
             strokeWidth="1.1" transform={`rotate(${n*5} 120 120) rotate(38 120 83)`}/>)}
    </svg>;
}

function WalletArt() {
    return <div className="wallet-art" aria-hidden="true">
        <div className="orbit"/><div className="orbit inner"/>
        <div className="plastic back"><Waves/><b>₹</b></div>
        <div className="plastic front"><Coil/><span>Expense Tracker</span>
        <div className="chip"/><strong>••••　••••　••••　2048</strong><i/></div>
        <div className="coin">₹</div><div className="coin small">₹</div>
    </div>;
}

function Overview({balance, income, expense, rate}) {
    const [masked, mask] = useState(false);
    const amount = value => masked ? "•••••" : fmt(value);
    return <div className="overview">
        <section className="funds stat-card">
            <Coil/>
            <button type="button" aria-pressed={masked} onClick={() => mask(!masked)}>
                Current balance
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                    <path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>
                    {masked && <path d="M3 3L21 21"/>}
                </svg>
            </button>
            <strong>{amount(balance)}</strong>
            <span>{income > 0 ? (masked ? "•••" : rate+"%") + " savings rate" : "All time"}</span>
        </section>
        <div className="flow">
            <div><span><i>↙</i> Income</span><strong>{amount(income)}</strong></div>
            <div><span><i>↗</i> Expenses</span><strong>{amount(expense)}</strong></div>
        </div>
    </div>;
}

function AuthScreen({ onLogin }) {
    const [visible, setVisible] = useState(false);
    const [mode, setMode] = useState("login");
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const post = async (endpoint, body) => {
        const response = await fetch(`${API}${endpoint}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body)
        });
        const data = await parseResponse(response);
        if (!response.ok) {
            throw new Error(data.message || "Something went wrong");
        }
        return data;
    };

    const submit = async (e) => {
        e.preventDefault();
        setError("");

        if (mode === "register" && !name.trim()) {
            setError("Enter your name to create an account.");
            return;
        }
        if (!email.trim() || !password) {
            setError("Enter your email and password.");
            return;
        }
        if (mode === "register" && password.length < 6) {
            setError("Use a password with at least 6 characters.");
            return;
        }

        setLoading(true);

        try {
            const cleanEmail = email.trim();

            const registering = mode === "register";
            const data = await post(registering ? "/auth/register" : "/auth/login", {
                ...(registering ? { name: name.trim() } : {}),
                email: cleanEmail,
                password
            });
            if (!data.token || !data.user?.id) throw new Error("Please sign in again.");

            saveSession(data.token, data.user);
            onLogin(data.user);
        } catch (err) {
            setError(err.message || "Unable to reach the server.");
        } finally {
            setLoading(false);
        }
    };

    const switchMode = () => {
        setMode(mode === "login" ? "register" : "login");
        setError("");
    };

    return (
        <div className="auth-page">
            <div className="auth-left">
                <div className="auth-brand">
                    <div className="brand-icon"><svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="M2 20L9 6h5L7 20zm8 0 7-14h5l-7 14zm8 0 4-8 3 8z" fill="currentColor"/></svg></div>
                    <div>
                        <h2>Expense</h2>
                        <span>Tracker</span>
                    </div>
                </div>

                <div className="auth-hero">
                    <h1>Your money.<br /><span>In focus.</span></h1>
                    <p>Track spending, plan your monthly budget and see how much you save.</p>
                    <WalletArt/>
                </div>
            </div>

            <div className="auth-right">
                <div className="auth-card">
                    <div className="auth-mobile-brand">
                        <div className="brand-icon"><svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="M2 20L9 6h5L7 20zm8 0 7-14h5l-7 14zm8 0 4-8 3 8z" fill="currentColor"/></svg></div>
                        <div>
                            <h2>Expense</h2>
                            <span>Tracker</span>
                        </div>
                    </div>

                    <div className="auth-heading">
                        <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
                        <p>
                            {mode === "login"
                                ? "Sign in to see your dashboard."
                                : "It takes less than a minute."}
                        </p>
                    </div>

                    <form onSubmit={submit} noValidate>
                        {mode === "register" && (
                            <div className="input-group">
                                <label htmlFor="name">Full name</label>
                                <input
                                    id="name"
                                    type="text"
                                    autoComplete="name"
                                    placeholder="Your full name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                />
                            </div>
                        )}

                        <div className="input-group">
                            <label htmlFor="email">Email address</label>
                            <input
                                id="email"
                                type="email"
                                autoComplete="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>

                        <div className="input-group">
                            <div className="password-row">
                                <label htmlFor="password">Password</label>
                                <button type="button" onClick={() => setVisible(v => !v)}>{visible ? "Hide" : "Show"}</button>
                            </div>
                            <input
                                id="password"
                                type={visible ? "text" : "password"}
                                autoComplete={
                                    mode === "login" ? "current-password" : "new-password"
                                }
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>

                        {error && (
                            <div className="auth-error" role="alert">
                                {error}
                            </div>
                        )}

                        <button className="auth-submit" disabled={loading}>
                            {loading
                                ? "Please wait…"
                                : mode === "login"
                                    ? "Sign in"
                                    : "Create account"}
                        </button>
                    </form>

                    <div className="auth-switch">
                        {mode === "login"
                            ? "Don't have an account?"
                            : "Already have an account?"}
                        <button type="button" onClick={() => { setVisible(false); switchMode(); }}>
                            {mode === "login" ? "Create one" : "Sign in"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}


// =====================================================
// SMALL COMPONENTS
// =====================================================

function StatCard({ variant, label, value, hint, icon }) {
    return (
        <div className={`stat-card ${variant}-card`}>
            <div className="stat-card-top">
                <span>{label}</span>
                <div className={`stat-icon ${variant}`}>{icon}</div>
            </div>
            {variant === "balance" && <Waves/>}<h2>{value}</h2>
            <small>{hint}</small>
        </div>
    );
}

function CategoryGlyph({category}) {
    const paths = {
        Food: "M4 3v6q3 4 6 0V3M7 3v18M19 21V3q-5 3-5 11h5",
        Shopping: "M4 8h16l1 13H3z M9 10V6a3 3 0 0 1 6 0v4",
        Travel: "M3 16v-5l3-6h12l3 6v5H3zM3 11h18M6 14h1m10 0h1M5 16v3m14-3v3",
        Bills: "M5 3h14v18l-4-2-3 2-3-2-4 2zM9 8h6m-6 5h4",
        Salary: "M3 7h18v13H3zM8 7V4h8v3M3 12h18m-10-1v3h2v-3",
        Entertainment: "M4 4h16v16H4zM10 9l5 3-5 3z",
        Health: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z",
        Education: "M2 9l10-5 10 5-10 5zM6 11v6q6 4 12 0v-6",
        Freelance: "M4 5h16v12H4zM2 20h20"
    };
    return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
        <path d={paths[category] || "M4 4h16v16H4z M8 12h8"}/>
    </svg>;
}

function TransactionTable({ items, onEdit, onDelete, className = "" }) {
    return (
        <div className={`transaction-table ${className}`}>
            <div className="table-header">
                <span>Transaction</span>
                <span>Category</span>
                <span>Date</span>
                <span>Amount</span>
                <span>Actions</span>
            </div>

            {items.map((t) => {
                const isIncome = t.type === "income";
                return (
                    <div className="table-row" key={t._id}>
                        <div className="transaction-name">
                            <div className={`transaction-icon ${isIncome ? "income" : "expense"}`}>
                                <CategoryGlyph category={t.category}/>
                            </div>
                            <div>
                                <strong>{t.title}</strong>
                                <small>{isIncome ? "Income" : "Expense"}</small>
                            </div>
                        </div>

                        <span className="category-badge">{t.category}</span>

                        <span className="date-text">{formatDate(t.date)}</span>

                        <strong className={`amount ${isIncome ? "income-amount" : "expense-amount"}`}>
                            {isIncome ? "+" : "-"}
                            {fmt(t.amount)}
                        </strong>

                        <div className="row-actions">
                            <button
                                className="icon-button"
                                title="Edit"
                                aria-label={`Edit ${t.title}`}
                                onClick={() => onEdit(t)}
                            >
                                ✎
                            </button>
                            <button
                                className="icon-button delete"
                                title="Delete"
                                aria-label={`Delete ${t.title}`}
                                onClick={() => onDelete(t._id)}
                            >
                                ×
                            </button>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

function EmptyState({ title, text, action, onAction }) {
    return (
        <div className="empty-state">
            <div className="empty-state-icon">₹</div>
            <h3>{title}</h3>
            <p>{text}</p>
            {action && (
                <button className="primary-button" onClick={onAction}>
                    {action}
                </button>
            )}
        </div>
    );
}


// =====================================================
// MAIN APP
// =====================================================

function SpendingTrend({ transactions }) {
    const [days, setDays] = useState(7);
    const now = new Date();
    const series = Array.from({ length: days }, (_, i) => {
        const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1 + i);
        return { date, value: 0 };
    });
    const byDay = new Map(series.map(d => [d.date.toDateString(), d]));
    transactions.forEach(t => {
        const day = byDay.get(new Date(t.date).toDateString());
        if (day && t.type === "expense") day.value += Number(t.amount);
    });
    const [selected, select] = useState(null);
    const max = Math.max(1, ...series.map(d => d.value));
    const point = series[selected];
    const ceiling = Math.ceil(max / (max < 100 ? 4 : max < 1000 ? 100 : 400)) * (max < 100 ? 4 : max < 1000 ? 100 : 400);
    const step = 600 / (days - 1);
    const y = i => 160 - series[i].value * 160 / ceiling;
    const curve = series.map((d,i) => i === 0 ? `M0 ${y(0)}` :
        `C${(i-.5)*step} ${y(i-1)} ${(i-.5)*step} ${y(i)} ${i*step} ${y(i)}`).join(" ");
    return <section className="analytics-card trend">
        <div className="trend-head">
            <div><h3>Daily spending</h3>
                <small>{point ? formatDate(point.date) : "Last " + days + " days"}</small>
                <strong>{fmt(point ? point.value : series.reduce((sum, d) => sum + d.value, 0))}</strong>
            </div>
            <div>{[7,30].map(n => <button key={n} aria-pressed={days === n}
                onClick={() => { setDays(n); select(null); }}>{n}D</button>)}</div>
        </div>
        <div className="graph">
            <div className="ticks">{[1,.75,.5,.25,0].map(x => <span key={x}>{fmt(Math.round(x * ceiling))}</span>)}</div>
            <div className="plot">
                <svg viewBox="0 0 600 160" preserveAspectRatio="none" aria-hidden="true">
                    <defs><linearGradient id="daily" x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".35"/><stop offset="1" stopColor="currentColor" stopOpacity=".01"/></linearGradient></defs>
                    <path d={curve + " L600 160 H0Z"} fill="url(#daily)"/>
                    <path d={curve} fill="none" stroke="var(--brand)" strokeWidth="3" vectorEffect="non-scaling-stroke"/>
                </svg>
                <div className="daily-bars" onMouseLeave={() => select(null)}>
                {series.map(({date,value},i) => <button key={date.getTime()}
                    style={{left: 100*i/(days-1)+"%",width: 100/(days-1)+"%"}}
                    aria-label={formatDate(date)+" "+fmt(value)}
                    onFocus={() => select(i)} onBlur={() => select(null)}
                    onMouseEnter={() => select(i)} onClick={() => select(i)}>
                    {(days===7 || i===selected) && <i style={{bottom: 100*value/ceiling+"%"}}/>}
                    {i===selected && <b className={i<days*.25?"first":i>days*.75?"last":""}>{fmt(value)}</b>}
                </button>)}
                </div>
            </div>
        </div>
        <footer>{series.filter((_, i) => days === 7 || [0,7,14,21,29].includes(i)).map(({date}) =>
            <span key={date.getTime()}>{date.toLocaleDateString("en-IN", days === 7 ? {weekday:"short"} : {day:"numeric",month:"short"})}</span>)}</footer>
    </section>;
}

function App() {
    const [user, setUser] = useState(() => readJSON("expense_user"));
    const [transactions, setTransactions] = useState([]);
    const [loadingData, setLoadingData] = useState(false);

    const [activePage, setActivePage] = useState("dashboard");
    const [darkMode, setDarkMode] = useState(
        () => localStorage.getItem("expense_dark") !== "0"
    );

    const [showModal, setShowModal] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState(null);

    const [toast, setToast] = useState("");
    const toastTimer = useRef(null);

    const [search, setSearch] = useState("");
    const [filterCategory, setFilterCategory] = useState("All");

    const [budget, setBudget] = useState(
        () => Number(localStorage.getItem("expense_budget")) || 10000
    );
    const [budgetDraft, setBudgetDraft] = useState(String(budget));

    // ---------- toast ----------

    const showToast = useCallback((message) => {
        setToast(message);
        clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(""), 2500);
    }, []);

    useEffect(() => () => clearTimeout(toastTimer.current), []);

    // ---------- theme ----------

    useEffect(() => {
        localStorage.setItem("expense_dark", darkMode ? "1" : "0");
    }, [darkMode]);

    // ---------- auth ----------

    const logout = useCallback(() => {
        localStorage.removeItem("expense_token");
        localStorage.removeItem("expense_user");
        setUser(null);
        setTransactions([]);
        setActivePage("dashboard");
    }, []);

    const request = useCallback(
        async (path, options = {}) => {
            const token = localStorage.getItem("expense_token");

            const response = await fetch(`${API}${path}`, {
                ...options,
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                    ...options.headers
                }
            });

            if (response.status === 401) {
                logout();
                throw new Error("Your session expired. Please sign in again.");
            }

            const data = await parseResponse(response);

            if (!response.ok) {
                throw new Error(data.message || "Something went wrong");
            }

            return data;
        },
        [logout]
    );

    // ---------- data ----------

    const fetchTransactions = useCallback(async () => {
        if (!user?.id) return;

        setLoadingData(true);
        try {
            const data = await request("/transactions");
            setTransactions(data.transactions || []);
        } catch (error) {
            showToast(error.message || "Could not load transactions.");
        } finally {
            setLoadingData(false);
        }
    }, [user?.id, request, showToast]);

    useEffect(() => {
        fetchTransactions();
    }, [fetchTransactions]);

    // ---------- calculations ----------

    const { totalIncome, totalExpense, monthExpense } = useMemo(() => {
        const now = new Date();
        let income = 0;
        let expense = 0;
        let month = 0;

        transactions.forEach((t) => {
            const amount = Number(t.amount) || 0;
            if (t.type === "income") {
                income += amount;
            } else {
                expense += amount;
                const d = new Date(t.date);
                if (
                    d.getMonth() === now.getMonth() &&
                    d.getFullYear() === now.getFullYear()
                ) {
                    month += amount;
                }
            }
        });

        return { totalIncome: income, totalExpense: expense, monthExpense: month };
    }, [transactions]);

    const balance = totalIncome - totalExpense;

    const savingsRate =
        totalIncome > 0 ? Math.round((balance / totalIncome) * 100) : 0;

    const budgetUsed =
        budget > 0 ? Math.min((monthExpense / budget) * 100, 100) : 0;

    const budgetState =
        monthExpense > budget ? "over" : budgetUsed >= 80 ? "warn" : "ok";

    const filteredTransactions = useMemo(() => {
        const q = search.trim().toLowerCase();
        return transactions.filter((t) => {
            const matchesSearch =
                !q ||
                t.title?.toLowerCase().includes(q) ||
                t.category?.toLowerCase().includes(q);
            const matchesCategory =
                filterCategory === "All" || t.category === filterCategory;
            return matchesSearch && matchesCategory;
        });
    }, [transactions, search, filterCategory]);

    const categoryData = useMemo(() => {
        const data = {};
        transactions
            .filter((t) => t.type === "expense")
            .forEach((t) => {
                const c = t.category || "Other";
                data[c] = (data[c] || 0) + Number(t.amount);
            });
        return Object.entries(data).sort((a, b) => b[1] - a[1]);
    }, [transactions]);

    const monthlyData = useMemo(() => {
        const months = {};

        transactions.forEach((t) => {
            const d = new Date(t.date);
            if (Number.isNaN(d.getTime())) return;

            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

            if (!months[key]) {
                months[key] = {
                    label: d.toLocaleString("en-IN", { month: "short" }),
                    income: 0,
                    expense: 0
                };
            }

            if (t.type === "income") months[key].income += Number(t.amount);
            else months[key].expense += Number(t.amount);
        });

        return Object.keys(months)
            .sort()
            .slice(-6)
            .map((key) => months[key]);
    }, [transactions]);

    const chartMax = Math.max(
        1,
        ...monthlyData.flatMap((m) => [m.income, m.expense])
    );

    // ---------- actions ----------

    const addTransaction = async (transactionData) => {
        try {
            const data = await request("/transactions/add", {
                method: "POST",
                body: JSON.stringify(transactionData)
            });

            setTransactions((prev) => [data.transaction, ...prev]);
            setShowModal(false);
            showToast("Transaction added");
        } catch (error) {
            showToast(error.message);
        }
    };

    const updateTransaction = async (id, transactionData) => {
        try {
            const data = await request(`/transactions/${id}`, {
                method: "PUT",
                body: JSON.stringify(transactionData)
            });

            setTransactions((prev) =>
                prev.map((t) => (t._id === id ? data.transaction : t))
            );
            setShowModal(false);
            setEditingTransaction(null);
            showToast("Transaction updated");
        } catch (error) {
            showToast(error.message);
        }
    };

    const deleteTransaction = async (id) => {
        if (!window.confirm("Delete this transaction? This can't be undone.")) {
            return;
        }

        try {
            await request(`/transactions/${id}`, { method: "DELETE" });
            setTransactions((prev) => prev.filter((t) => t._id !== id));
            showToast("Transaction deleted");
        } catch (error) {
            showToast(error.message);
        }
    };

    const saveBudget = () => {
        const value = Number(budgetDraft);

        if (!Number.isFinite(value) || value <= 0) {
            showToast("Enter a budget greater than zero");
            return;
        }

        setBudget(value);
        setBudgetDraft(String(value));
        localStorage.setItem("expense_budget", String(value));
        showToast("Monthly budget saved");
    };

    const openAddModal = () => {
        setEditingTransaction(null);
        setShowModal(true);
    };

    const openEditModal = (transaction) => {
        setEditingTransaction(transaction);
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingTransaction(null);
    };

    const handleSearch = (value) => {
        setSearch(value);
        if (value && activePage !== "transactions") {
            setActivePage("transactions");
        }
    };

    // ---------- logged out ----------

    if (!user) {
        return <AuthScreen onLogin={setUser} />;
    }

    const firstName = user.name?.split(" ")[0] || "there";
    const avatar = user.name?.charAt(0)?.toUpperCase() || "?";

    const budgetMessage =
        monthExpense > budget
            ? `You're ${fmt(monthExpense - budget)} over this month's budget.`
            : `${fmt(budget - monthExpense)} left to spend this month.`;

    return (
        <div className={darkMode ? "app dark-mode" : "app"}>

            {/* SIDEBAR */}

            <aside className="sidebar">
                <div className="sidebar-brand">
                    <div className="brand-icon"><svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="M2 20L9 6h5L7 20zm8 0 7-14h5l-7 14zm8 0 4-8 3 8z" fill="currentColor"/></svg></div>
                    <div>
                        <h2>Expense</h2>
                        <span>Tracker</span>
                    </div>
                </div>

                <nav className="sidebar-nav">
                    <div className="nav-section-title">Menu</div>

                    {navItems.map((item) => (
                        <button
                            key={item.id}
                            className={activePage === item.id ? "nav-item active" : "nav-item"}
                            onClick={() => setActivePage(item.id)}
                            aria-label={item.label} title={item.label}
                        >
                            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true"><path d={item.icon}/></svg>
                            <span className="nav-label">{item.label}</span>
                        </button>
                    ))}
                </nav>

                <div className="sidebar-bottom">
                    <button
                        className="theme-toggle" aria-label="Toggle theme"
                        onClick={() => setDarkMode((prev) => !prev)}
                    >
                        <span>{darkMode ? "☀" : "☾"}</span>
                        <span className="nav-label">
                            {darkMode ? "Light mode" : "Dark mode"}
                        </span>
                    </button>

                    <button className="logout-button" aria-label="Log out" onClick={logout}>
                        <span>↪</span>
                        <span className="nav-label">Log out</span>
                    </button>

                    <div className="sidebar-user">
                        <div className="user-avatar">{avatar}</div>
                        <div className="user-info">
                            <strong>{user.name}</strong>
                            <span>{user.email}</span>
                        </div>
                    </div>
                </div>
            </aside>

            {/* MAIN */}

            <main className="main-content">
                <header className="topbar">
                    <div>
                        <h1>{pageTitles[activePage]}</h1>
                        <p>Welcome back, {firstName}</p>
                    </div>

                    <div className="topbar-actions">
                        <div className="search-box">
                            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
                            <input
                                type="text"
                                placeholder="Search…" aria-label="Search transactions"
                                value={search}
                                onChange={(e) => handleSearch(e.target.value)}
                            />
                        </div>

                        <button className="top-add-button" onClick={openAddModal}>
                            + Add transaction
                        </button>
                    </div>
                </header>

                {/* DASHBOARD */}

                {activePage === "dashboard" && (
                    <div className="dashboard-page">
                        <div className="summary-grid">
                            <Overview balance={balance} income={totalIncome} expense={totalExpense} rate={savingsRate}/>
                            <SpendingTrend transactions={transactions} />
                        </div>
                        <div className="activity-grid">
                            <div className="budget-card">
                                <div className="section-header">
                                    <div>
                                        <h3>Monthly budget</h3>
                                        <p>Spending for {new Date().toLocaleString("en-IN", { month: "long" })}</p>
                                    </div>
                                    <button
                                        className="small-action"
                                        onClick={() => setActivePage("settings")}
                                    >
                                        Edit
                                    </button>
                                </div>

                                <div className="budget-amount">
                                    <div>
                                        <span>Spent</span>
                                        <strong>{fmt(monthExpense)}</strong>
                                    </div>
                                    <div className="budget-limit">
                                        <span>Budget</span>
                                        <strong>{fmt(budget)}</strong>
                                    </div>
                                </div>

                                <div className={"ring " + budgetState} style={{"--percent":budgetUsed+"%"}}>
                                    <div><strong>{Math.round(monthExpense / budget * 100)}%</strong><span>used</span></div>
                                </div>
                                <p className={`budget-message ${budgetState}`}>{budgetMessage}</p>
                            </div>


                        <div className="recent-section">
                            <div className="section-header">
                                <div>
                                    <h3>Recent transactions</h3>
                                    <p>Your latest activity</p>
                                </div>
                                <button className="view-all" onClick={() => setActivePage("transactions")}>
                                    View all →
                                </button>
                            </div>

                            {loadingData && transactions.length === 0 ? (
                                <div className="loading-state">Loading your transactions…</div>
                            ) : transactions.length === 0 ? (
                                <EmptyState
                                    title="No transactions yet"
                                    text="Add your first income or expense to start tracking."
                                    action="+ Add transaction"
                                    onAction={openAddModal}
                                />
                            ) : (
                                <TransactionTable
                                    items={transactions.slice(0, 5)}
                                    onEdit={openEditModal}
                                    onDelete={deleteTransaction}
                                />
                            )}
                        </div>
                        </div>
                        <div className="analytics-grid">
                            <div className="analytics-card">
                                <div className="section-header">
                                    <div>
                                        <h3>Expenses by category</h3>
                                        <p>Where your money is going</p>
                                    </div>
                                    <button className="view-all" onClick={() => setActivePage("reports")}>
                                        View report →
                                    </button>
                                </div>

                                {categoryData.length === 0 ? (
                                    <div className="empty-chart">
                                        <div className="empty-icon">◔</div>
                                        <p>No expenses recorded yet.</p>
                                        <button onClick={openAddModal}>Add your first expense</button>
                                    </div>
                                ) : (
                                    <div className="category-list">
                                        {categoryData.slice(0, 6).map(([category, amount], index) => {
                                            const pct = totalExpense > 0 ? (amount / totalExpense) * 100 : 0;
                                            return (
                                                <div className="category-row" key={category}>
                                                    <div className="category-info">
                                                        <div className={`category-dot dot-${index}`} />
                                                        <span>{category}</span>
                                                    </div>
                                                    <div className="category-progress">
                                                        <div className="category-track">
                                                            <div
                                                                className={`category-fill fill-${index}`}
                                                                style={{ width: `${pct}%` }}
                                                            />
                                                        </div>
                                                    </div>
                                                    <div className="category-value">
                                                        <strong>{fmt(amount)}</strong>
                                                        <span>{Math.round(pct)}%</span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            <div className="analytics-card">
                                <div className="section-header">
                                    <div>
                                        <h3>Income vs expenses</h3>
                                        <p>How the two compare</p>
                                    </div>
                                    <span className="period-label">All time</span>
                                </div>

                                <div className="comparison-chart">
                                    <div className="comparison-item">
                                        <div className="comparison-label">
                                            <span className="income-dot" />
                                            <span>Income</span>
                                        </div>
                                        <strong>{fmt(totalIncome)}</strong>
                                    </div>
                                    <div className="comparison-bar">
                                        <div
                                            className="income-bar"
                                            style={{
                                                width: totalIncome + totalExpense > 0
                                                    ? `${(totalIncome / (totalIncome + totalExpense)) * 100}%`
                                                    : "0%"
                                            }}
                                        />
                                    </div>

                                    <div className="comparison-item">
                                        <div className="comparison-label">
                                            <span className="expense-dot" />
                                            <span>Expenses</span>
                                        </div>
                                        <strong>{fmt(totalExpense)}</strong>
                                    </div>
                                    <div className="comparison-bar">
                                        <div
                                            className="expense-bar"
                                            style={{
                                                width: totalIncome + totalExpense > 0
                                                    ? `${(totalExpense / (totalIncome + totalExpense)) * 100}%`
                                                    : "0%"
                                            }}
                                        />
                                    </div>

                                    <div className="net-result">
                                        <span>Net balance</span>
                                        <strong className={balance >= 0 ? "positive" : "negative"}>
                                            {fmt(balance)}
                                        </strong>
                                    </div>
                                </div>
                            </div>
                        </div>


                    </div>
                )}

                {/* TRANSACTIONS */}

                {activePage === "transactions" && (
                    <div className="page-section">
                        <div className="page-toolbar">
                            <div>
                                <h2>All transactions</h2>
                                <p>Your complete transaction history</p>
                            </div>
                            <button className="primary-button" onClick={openAddModal}>
                                + Add transaction
                            </button>
                        </div>

                        <div className="filters">
                            <div className="filter-search">
                                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
                                <input
                                    type="text"
                                    placeholder="Search by title or category…"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>

                            <select
                                value={filterCategory}
                                onChange={(e) => setFilterCategory(e.target.value)}
                            >
                                <option value="All">All categories</option>
                                {categories.map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                        </div>

                        {loadingData && transactions.length === 0 ? (
                            <div className="loading-state">Loading your transactions…</div>
                        ) : filteredTransactions.length === 0 ? (
                            <div className="transaction-table">
                                <EmptyState
                                    title="No transactions found"
                                    text="Try a different search or category."
                                />
                            </div>
                        ) : (
                            <TransactionTable
                                className="full-table"
                                items={filteredTransactions}
                                onEdit={openEditModal}
                                onDelete={deleteTransaction}
                            />
                        )}
                    </div>
                )}

                {/* REPORTS */}

                {activePage === "reports" && (
                    <div className="page-section">
                        <div className="page-toolbar">
                            <div>
                                <h2>Financial reports</h2>
                                <p>Understand your spending and income patterns</p>
                            </div>
                        </div>

                        <div className="stats-grid report-stats">
                            <StatCard variant="income" label="Total income" icon="↗"
                                value={fmt(totalIncome)} hint="All recorded income" />
                            <StatCard variant="expense" label="Total expenses" icon="↘"
                                value={fmt(totalExpense)} hint="All recorded expenses" />
                            <StatCard variant="balance" label="Net balance" icon="₹"
                                value={fmt(balance)} hint="Income minus expenses" />
                            <StatCard variant="savings" label="Savings rate" icon="%"
                                value={`${savingsRate}%`} hint="Share of income saved" />
                        </div>

                        <div className="analytics-card report-chart-card">
                            <div className="section-header">
                                <div>
                                    <h3>Income vs expenses by month</h3>
                                    <p>Your most recent months of activity</p>
                                </div>
                                <span className="period-label">Last 6 months</span>
                            </div>

                            {monthlyData.length === 0 ? (
                                <div className="empty-chart">
                                    <div className="empty-icon">◔</div>
                                    <p>No monthly data yet.</p>
                                </div>
                            ) : (
                                <div className="bar-chart">
                                    {monthlyData.map((m) => (
                                        <div className="chart-column" key={m.label + m.income + m.expense}>
                                            <div className="bars">
                                                <div
                                                    className="bar income"
                                                    title={`Income ${fmt(m.income)}`}
                                                    style={{ height: `${Math.max((m.income / chartMax) * 100, 3)}%` }}
                                                />
                                                <div
                                                    className="bar expense"
                                                    title={`Expenses ${fmt(m.expense)}`}
                                                    style={{ height: `${Math.max((m.expense / chartMax) * 100, 3)}%` }}
                                                />
                                            </div>
                                            <span>{m.label}</span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="chart-legend">
                                <span><i className="legend-dot income-dot" />Income</span>
                                <span><i className="legend-dot expense-dot" />Expenses</span>
                            </div>
                        </div>

                        <div className="analytics-card">
                            <div className="section-header">
                                <div>
                                    <h3>Spending by category</h3>
                                    <p>How your expenses are distributed</p>
                                </div>
                            </div>

                            {categoryData.length === 0 ? (
                                <div className="empty-chart">
                                    <div className="empty-icon">₹</div>
                                    <p>Add expenses to see category analytics.</p>
                                </div>
                            ) : (
                                <div className="category-report-grid">
                                    {categoryData.map(([category, amount], index) => {
                                        const pct = totalExpense > 0 ? (amount / totalExpense) * 100 : 0;
                                        return (
                                            <div className="report-category-card" key={category}>
                                                <div className="report-category-top">
                                                    <div className={`category-dot dot-${index}`} />
                                                    <strong>{category}</strong>
                                                    <span>{Math.round(pct)}%</span>
                                                </div>
                                                <h3>{fmt(amount)}</h3>
                                                <div className="category-track">
                                                    <div
                                                        className={`category-fill fill-${index}`}
                                                        style={{ width: `${pct}%` }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* SETTINGS */}

                {activePage === "settings" && (
                    <div className="page-section">
                        <div className="page-toolbar">
                            <div>
                                <h2>Settings</h2>
                                <p>Manage your account and preferences</p>
                            </div>
                        </div>

                        <div className="settings-grid">
                            <div className="settings-card">
                                <div className="settings-card-header">
                                    <div className="settings-icon">👤</div>
                                    <div>
                                        <h3>Profile</h3>
                                        <p>Your account information</p>
                                    </div>
                                </div>

                                <div className="profile-preview">
                                    <div className="large-avatar">{avatar}</div>
                                    <div>
                                        <strong>{user.name}</strong>
                                        <span>{user.email}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="settings-card">
                                <div className="settings-card-header">
                                    <div className="settings-icon">◐</div>
                                    <div>
                                        <h3>Appearance</h3>
                                        <p>Choose how the app looks</p>
                                    </div>
                                </div>

                                <div className="setting-row">
                                    <div>
                                        <strong>Dark mode</strong>
                                        <span>Use a darker interface</span>
                                    </div>
                                    <button
                                        className={darkMode ? "toggle active" : "toggle"}
                                        onClick={() => setDarkMode((prev) => !prev)}
                                        role="switch"
                                        aria-checked={darkMode}
                                        aria-label="Dark mode"
                                    >
                                        <span />
                                    </button>
                                </div>
                            </div>

                            <div className="settings-card">
                                <div className="settings-card-header">
                                    <div className="settings-icon">🎯</div>
                                    <div>
                                        <h3>Monthly budget</h3>
                                        <p>Set your monthly spending limit</p>
                                    </div>
                                </div>

                                <div className="budget-setting">
                                    <label htmlFor="budget">Budget amount</label>
                                    <div className="budget-input">
                                        <span>₹</span>
                                        <input
                                            id="budget"
                                            type="number"
                                            min="1"
                                            value={budgetDraft}
                                            onChange={(e) => setBudgetDraft(e.target.value)}
                                            onKeyDown={(e) => e.key === "Enter" && saveBudget()}
                                        />
                                    </div>
                                    <button className="primary-button" onClick={saveBudget}>
                                        Save budget
                                    </button>
                                </div>
                            </div>

                            <div className="settings-card danger-card">
                                <div className="settings-card-header">
                                    <div className="settings-icon">⚠</div>
                                    <div>
                                        <h3>Account</h3>
                                        <p>Manage your session</p>
                                    </div>
                                </div>

                                <button className="logout-large" onClick={logout}>
                                    Log out of account
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </main>

            {showModal && (
                <TransactionModal
                    transaction={editingTransaction}
                    onClose={closeModal}
                    onSave={
                        editingTransaction
                            ? (data) => updateTransaction(editingTransaction._id, data)
                            : addTransaction
                    }
                />
            )}

            {toast && (
                <div className="toast" role="status">
                    <span className="toast-icon">✓</span>
                    <span>{toast}</span>
                </div>
            )}
        </div>
    );
}


// =====================================================
// TRANSACTION MODAL
// =====================================================

function TransactionModal({ transaction, onClose, onSave }) {
    const [title, setTitle] = useState(transaction?.title || "");
    const [amount, setAmount] = useState(transaction?.amount ?? "");
    const [type, setType] = useState(transaction?.type || "expense");
    const [category, setCategory] = useState(transaction?.category || "Food");
    const [date, setDate] = useState(
        transaction?.date ? String(transaction.date).slice(0, 10) : todayString()
    );
    const [error, setError] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    const submit = async (e) => {
        e.preventDefault();

        if (!title.trim()) {
            setError("Enter a title for this transaction.");
            return;
        }
        if (!amount || Number(amount) <= 0) {
            setError("Enter an amount greater than zero.");
            return;
        }
        if (!date) {
            setError("Choose a date.");
            return;
        }

        setError("");
        setSaving(true);
        await onSave({
            title: title.trim(),
            amount: Number(amount),
            type,
            category,
            date
        });
        setSaving(false);
    };

    return (
        <div
            className="modal-overlay"
            onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
            <div className="modal" role="dialog" aria-modal="true">
                <div className="modal-header">
                    <div>
                        <span>Money management</span>
                        <h2>{transaction ? "Edit transaction" : "Add transaction"}</h2>
                    </div>
                    <button className="close-button" onClick={onClose} aria-label="Close">
                        ×
                    </button>
                </div>

                <form className="transaction-form" onSubmit={submit} noValidate>
                    <div className="type-selector">
                        <button
                            type="button"
                            className={type === "expense" ? "selected expense" : ""}
                            onClick={() => setType("expense")}
                        >
                            ↓ Expense
                        </button>
                        <button
                            type="button"
                            className={type === "income" ? "selected income" : ""}
                            onClick={() => setType("income")}
                        >
                            ↑ Income
                        </button>
                    </div>

                    <div className="form-grid">
                        <div className="input-group">
                            <label htmlFor="t-title">Title</label>
                            <input
                                id="t-title"
                                type="text"
                                autoFocus
                                placeholder="e.g. Grocery shopping"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                            />
                        </div>

                        <div className="input-group">
                            <label htmlFor="t-amount">Amount (₹)</label>
                            <input
                                id="t-amount"
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                            />
                        </div>

                        <div className="input-group">
                            <label htmlFor="t-category">Category</label>
                            <select
                                id="t-category"
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                            >
                                {categories.map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                        </div>

                        <div className="input-group">
                            <label htmlFor="t-date">Date</label>
                            <input
                                id="t-date"
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                            />
                        </div>
                    </div>

                    {error && <div className="auth-error" role="alert">{error}</div>}

                    <div className="modal-actions">
                        <button type="button" className="cancel-button" onClick={onClose}>
                            Cancel
                        </button>
                        <button type="submit" className="primary-button" disabled={saving}>
                            {saving
                                ? "Saving…"
                                : transaction
                                    ? "Update transaction"
                                    : "Add transaction"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default App;
