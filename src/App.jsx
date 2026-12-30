import React, { useState, useEffect, useMemo } from "react";
import {
  LayoutDashboard, Users, CalendarDays, Phone,
  Plus, Search, Sun, Moon, Menu, X, Pencil,
  Trash2, Download, Upload, TrendingUp, Target,
  Clock, CheckCircle, PhoneCall, Building2,
  Mail, FileText, ArrowRight, Filter, Star,
  BarChart3, MoreHorizontal, Bell, CalendarCheck,
  UserPlus, PhoneIncoming, PhoneMissed
} from "lucide-react";

const STORAGE_KEY = "calldesk-pro-v2";

const STATUSES = [
  "New",
  "Contacted",
  "Interested",
  "Follow-up",
  "Converted",
  "Not interested",
];

const PRIORITIES = ["Low", "Medium", "High"];

const OUTCOMES = [
  "Connected",
  "No answer",
  "Busy",
  "Interested",
  "Callback requested",
  "Converted",
  "Not interested",
];

const COLORS = {
  New: "bg-blue-100 text-blue-700",
  Contacted: "bg-purple-100 text-purple-700",
  Interested: "bg-emerald-100 text-emerald-700",
  "Follow-up": "bg-amber-100 text-amber-700",
  Converted: "bg-green-100 text-green-700",
  "Not interested": "bg-red-100 text-red-700",
};

const uid = () =>
  globalThis.crypto?.randomUUID?.() ||
  `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const today = () => {
  const d = new Date();

  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(`${value.slice(0, 10)}T00:00:00`);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

const emptyClient = () => ({
  name: "",
  phone: "",
  email: "",
  company: "",
  status: "New",
  priority: "Medium",
  next: "",
  time: "",
  notes: "",
  history: [],
});

function loadClients() {
  try {
    const saved =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem("calldesk-clients-v1");

    const data = JSON.parse(saved || "[]");

    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function exportFile(content, name, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white";

const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 active:scale-95";

const secondary =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700";

const panel =
  "rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900";

function Badge({ status }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
        COLORS[status] || "bg-slate-100 text-slate-700"
      }`}
    >
      {status}
    </span>
  );
}

function PriorityBadge({ priority }) {
  const colors = {
    High: "bg-red-100 text-red-700",
    Medium: "bg-amber-100 text-amber-700",
    Low: "bg-slate-100 text-slate-600",
  };

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${
        colors[priority] || colors.Medium
      }`}
    >
      {priority || "Medium"}
    </span>
  );
}

function Modal({ title, subtitle, onClose, children }) {
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKey);
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = old;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-6 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold">{title}</h2>
            {subtitle && (
              <p className="mt-1 text-sm text-slate-500">
                {subtitle}
              </p>
            )}
          </div>

          <button
            onClick={onClose}
            className={secondary}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

function App() {
  const [clients, setClients] = useState(loadClients);
  const [page, setPage] = useState("Dashboard");
  const [sidebar, setSidebar] = useState(false);
  const [dark, setDark] = useState(
    () => localStorage.getItem("calldesk-theme") === "dark"
  );

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [followFilter, setFollowFilter] = useState("All");

  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState(emptyClient);
  const [selectedId, setSelectedId] = useState(null);

  const [callNote, setCallNote] = useState("");
  const [outcome, setOutcome] = useState("Connected");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(clients));
    } catch {
      setNotice("Storage failed. Please export a backup.");
    }
  }, [clients]);

  useEffect(() => {
    localStorage.setItem("calldesk-theme", dark ? "dark" : "light");
  }, [dark]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const selected = clients.find((c) => c.id === selectedId);

  const active = clients.filter(
    (c) =>
      c.next &&
      !["Converted", "Not interested"].includes(c.status)
  );

  const due = active
    .filter((c) => c.next <= today())
    .sort((a, b) => a.next.localeCompare(b.next));

  const upcoming = active
    .filter((c) => c.next > today())
    .sort((a, b) => a.next.localeCompare(b.next));

  const converted = clients.filter(
    (c) => c.status === "Converted"
  ).length;

  const interested = clients.filter(
    (c) => c.status === "Interested"
  ).length;

  const totalCalls = clients.reduce(
    (sum, c) => sum + (c.history?.length || 0),
    0
  );

  const conversion = clients.length
    ? Math.round((converted / clients.length) * 100)
    : 0;

  const filtered = useMemo(() => {
    let list = page === "Follow-ups" ? active : clients;

    if (page === "Follow-ups") {
      list = [...list].sort((a, b) =>
        a.next.localeCompare(b.next)
      );

      if (followFilter === "Due") {
        list = list.filter((c) => c.next <= today());
      }

      if (followFilter === "Upcoming") {
        list = list.filter((c) => c.next > today());
      }
    }

    return list.filter((c) => {
      const matchSearch = [
        c.name,
        c.phone,
        c.email,
        c.company,
        c.notes,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase().trim());

      return (
        matchSearch &&
        (filter === "All" || c.status === filter) &&
        (priorityFilter === "All" ||
          (c.priority || "Medium") === priorityFilter)
      );
    });
  }, [clients, page, search, filter, priorityFilter, followFilter]);

  const navigate = (name) => {
    setPage(name);
    setSidebar(false);
    setSearch("");
    setFilter("All");
    setPriorityFilter("All");
    setFollowFilter("All");
  };

  const addClient = () => {
    setDraft(emptyClient());
    setEditing("new");
    setSelectedId(null);
    setSidebar(false);
  };

  const editClient = (client) => {
    setDraft({ ...emptyClient(), ...client });
    setEditing(client.id);
    setSelectedId(null);
  };

  const update = (key, value) => {
    setDraft((old) => ({ ...old, [key]: value }));
  };

  const saveClient = (e) => {
    e.preventDefault();

    if (!draft.name.trim() || !draft.phone.trim()) {
      setNotice("Name and phone number are required.");
      return;
    }

    const client = {
      ...draft,
      name: draft.name.trim(),
      phone: draft.phone.trim(),
      id: editing === "new" ? uid() : editing,
    };

    setClients((old) =>
      editing === "new"
        ? [client, ...old]
        : old.map((c) => (c.id === editing ? client : c))
    );

    setEditing(null);
    setNotice("Client saved successfully.");
  };

  const deleteClient = (client) => {
    if (!window.confirm(`Delete ${client.name} and all call history?`))
      return;

    setClients((old) => old.filter((c) => c.id !== client.id));
    setSelectedId(null);
    setNotice("Client deleted.");
  };

  const saveCall = () => {
    if (!callNote.trim() || !selected) return;

    const entry = {
      id: uid(),
      date: today(),
      timestamp: new Date().toISOString(),
      outcome,
      note: callNote.trim(),
    };

    setClients((old) =>
      old.map((c) =>
        c.id === selected.id
          ? {
              ...c,
              history: [entry, ...(c.history || [])],
            }
          : c
      )
    );

    setCallNote("");
    setOutcome("Connected");
    setNotice("Call logged successfully.");
  };

  const openClient = (client) => {
    setSelectedId(client.id);
    setCallNote("");
    setOutcome("Connected");
  };

  const exportBackup = () => {
    exportFile(
      JSON.stringify(clients, null, 2),
      `calldesk-backup-${today()}.json`,
      "application/json"
    );
  };

  const exportCSV = () => {
    const escape = (value) => {
      let s = String(value ?? "");

      // Prevent spreadsheet formulas in exported cells.
      if (/^[\s]*[=+\-@]/.test(s)) s = "'" + s;

      return `"${s.replace(/"/g, '""')}"`;
    };

    const rows = [
      [
        "Name", "Phone", "Email", "Company", "Status",
        "Priority", "Follow-up Date", "Time", "Notes", "Calls",
      ],
      ...clients.map((c) => [
        c.name, c.phone, c.email, c.company, c.status,
        c.priority, c.next, c.time, c.notes,
        c.history?.length || 0,
      ]),
    ];

    exportFile(
      "\uFEFF" + rows.map((r) => r.map(escape).join(",")).join("\n"),
      `calldesk-clients-${today()}.csv`,
      "text/csv;charset=utf-8"
    );
  };

  const importBackup = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";

    if (!file) return;

    try {
      const data = JSON.parse(await file.text());

      if (
        !Array.isArray(data) ||
        data.some(
          (c) =>
            !c ||
            typeof c.id !== "string" ||
            typeof c.name !== "string" ||
            typeof c.phone !== "string" ||
            !STATUSES.includes(c.status) ||
            !Array.isArray(c.history)
        ) ||
        new Set(data.map((c) => c.id)).size !== data.length
      ) {
        throw new Error("Invalid backup");
      }

      if (window.confirm("Replace all current clients with this backup?")) {
        setClients(data.map((c) => ({ ...emptyClient(), ...c })));
        setNotice("Backup restored successfully.");
      }
    } catch {
      setNotice("Invalid backup file.");
    }
  };

  const nav = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Clients", icon: Users },
    { name: "Follow-ups", icon: CalendarDays },
    { name: "Analytics", icon: BarChart3 },
  ];

  const stats = [
    {
      title: "Total Clients",
      value: clients.length,
      icon: Users,
      color: "bg-blue-100 text-blue-600",
      caption: "All client records",
    },
    {
      title: "Due Follow-ups",
      value: due.length,
      icon: Clock,
      color: "bg-amber-100 text-amber-600",
      caption: "Today and overdue",
    },
    {
      title: "Interested",
      value: interested,
      icon: Target,
      color: "bg-purple-100 text-purple-600",
      caption: "Potential customers",
    },
    {
      title: "Converted",
      value: converted,
      icon: CheckCircle,
      color: "bg-emerald-100 text-emerald-600",
      caption: `${conversion}% conversion rate`,
    },
  ];

  const tableClients =
    page === "Dashboard" ? clients.slice(0, 6) : filtered;

  return (
    <div className={dark ? "dark" : ""}>
      <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">

        {/* Mobile overlay */}
        {sidebar && (
          <div
            className="fixed inset-0 z-30 bg-black/50 lg:hidden"
            onClick={() => setSidebar(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-950 p-5 text-white transition-transform lg:translate-x-0 ${
            sidebar ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="mb-10 flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-600">
              <PhoneCall size={25} />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight">
                CallDesk Pro
              </h1>
              <p className="text-xs text-slate-400">
                Telecalling CRM
              </p>
            </div>

            <button
              className="ml-auto lg:hidden"
              onClick={() => setSidebar(false)}
            >
              <X size={20} />
            </button>
          </div>

          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
            Workspace
          </p>

          <nav className="space-y-2">
            {nav.map(({ name, icon: Icon }) => (
              <button
                key={name}
                onClick={() => navigate(name)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                  page === name
                    ? "bg-indigo-600 text-white shadow-lg"
                    : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                <Icon size={20} />
                {name}

                {name === "Follow-ups" && due.length > 0 && (
                  <span className="ml-auto rounded-full bg-amber-500 px-2 py-0.5 text-xs text-white">
                    {due.length}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="mt-auto rounded-2xl border border-slate-800 bg-slate-900 p-4">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-indigo-600">
                <Users size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold">CRM Workspace</p>
                <p className="text-xs text-slate-400">Local account</p>
              </div>
            </div>
          </div>
        </aside>

        {/* Main */}
        <main className="min-w-0 lg:ml-64">
          <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 md:px-8">
            <div className="flex items-center gap-3">
              <button
                className={`${secondary} lg:hidden`}
                onClick={() => setSidebar(true)}
              >
                <Menu size={20} />
              </button>

              <div>
                <h2 className="text-xl font-bold">{page}</h2>
                <p className="hidden text-xs text-slate-500 sm:block">
                  {formatDate(today())}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                className={secondary}
                onClick={() => setDark(!dark)}
                aria-label="Toggle theme"
              >
                {dark ? <Sun size={18} /> : <Moon size={18} />}
              </button>

              <button
                className={secondary}
                onClick={() => navigate("Follow-ups")}
                aria-label="Follow-up notifications"
              >
                <Bell size={18} />
                {due.length > 0 && (
                  <span className="text-xs text-red-500">{due.length}</span>
                )}
              </button>

              <button className={primary} onClick={addClient}>
                <Plus size={18} />
                <span className="hidden sm:inline">Add Client</span>
              </button>
            </div>
          </header>

          <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">

            {/* Dashboard */}
            {page === "Dashboard" && (
              <>
                <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600 p-6 text-white md:p-8">
                  <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/10" />
                  <div className="absolute -bottom-20 right-20 h-40 w-40 rounded-full bg-white/10" />

                  <div className="relative">
                    <p className="mb-2 text-sm font-medium text-indigo-200">
                      Telecalling Workspace
                    </p>
                    <h2 className="text-3xl font-bold md:text-4xl">
                      Welcome to CallDesk Pro
                    </h2>
                    <p className="mt-2 max-w-xl text-sm text-indigo-100">
                      Manage leads, track calls and never miss a follow-up.
                    </p>

                    <button
                      onClick={addClient}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
                    >
                      <UserPlus size={18} />
                      Add New Lead
                    </button>
                  </div>
                </section>

                <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                  {stats.map(({ title, value, icon: Icon, color, caption }) => (
                    <div key={title} className={`${panel} p-4 md:p-5`}>
                      <div className={`mb-4 grid h-11 w-11 place-items-center rounded-xl ${color}`}>
                        <Icon size={22} />
                      </div>

                      <p className="text-sm text-slate-500">{title}</p>
                      <p className="mt-1 text-3xl font-bold">{value}</p>
                      <p className="mt-1 text-xs text-slate-500">{caption}</p>
                    </div>
                  ))}
                </div>

                <div className={`${panel} p-5`}>
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-lg font-bold">
                      <Clock size={20} className="text-amber-500" />
                      Due Follow-ups
                    </h3>

                    <button
                      className="flex items-center gap-1 text-sm font-semibold text-indigo-600"
                      onClick={() => navigate("Follow-ups")}
                    >
                      View all <ArrowRight size={16} />
                    </button>
                  </div>

                  {due.length === 0 ? (
                    <div className="rounded-xl bg-emerald-50 p-5 text-sm text-emerald-700">
                      <CheckCircle size={20} className="mb-2" />
                      All caught up! No follow-ups due.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {due.slice(0, 5).map((c) => (
                        <button
                          key={c.id}
                          onClick={() => openClient(c)}
                          className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 text-left hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                        >
                          <div>
                            <p className="font-semibold">{c.name}</p>
                            <p className="text-xs text-slate-500">
                              {c.company || c.phone}
                            </p>
                          </div>

                          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                            {c.next === today() ? "Today" : "Overdue"}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Analytics */}
            {page === "Analytics" && (
              <>
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                  {[
                    ["Total Leads", clients.length, Users],
                    ["Calls Logged", totalCalls, PhoneCall],
                    ["Conversion Rate", `${conversion}%`, TrendingUp],
                    ["Upcoming", upcoming.length, CalendarDays],
                  ].map(([label, value, Icon]) => (
                    <div key={label} className={`${panel} p-5`}>
                      <Icon className="mb-3 text-indigo-600" size={24} />
                      <p className="text-sm text-slate-500">{label}</p>
                      <p className="mt-2 text-3xl font-bold">{value}</p>
                    </div>
                  ))}
                </div>

                <div className={`${panel} p-6`}>
                  <h3 className="mb-6 text-xl font-bold">Sales Pipeline</h3>

                  <div className="space-y-5">
                    {STATUSES.map((status) => {
                      const count = clients.filter(
                        (c) => c.status === status
                      ).length;

                      const percent = clients.length
                        ? Math.round((count / clients.length) * 100)
                        : 0;

                      return (
                        <div key={status}>
                          <div className="mb-2 flex justify-between text-sm">
                            <Badge status={status} />
                            <span className="font-semibold">
                              {count} ({percent}%)
                            </span>
                          </div>

                          <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className={`${panel} p-6`}>
                  <h3 className="mb-4 text-xl font-bold">Call Outcomes</h3>

                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    {OUTCOMES.map((o) => {
                      const count = clients.reduce(
                        (sum, c) =>
                          sum +
                          (c.history || []).filter(
                            (h) => h.outcome === o
                          ).length,
                        0
                      );

                      return (
                        <div
                          key={o}
                          className="rounded-xl bg-slate-100 p-4 dark:bg-slate-800"
                        >
                          <p className="text-xs text-slate-500">{o}</p>
                          <p className="mt-1 text-2xl font-bold">{count}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* Client and follow-up management */}
            {page !== "Analytics" && (
              <>
                {page !== "Dashboard" && (
                  <div className={`${panel} space-y-4 p-4`}>
                    <div className="flex flex-wrap gap-3">
                      <div className="relative min-w-48 flex-1">
                        <Search
                          size={18}
                          className="absolute left-3 top-3.5 text-slate-400"
                        />

                        <input
                          className={`${inputClass} pl-10`}
                          placeholder="Search clients..."
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                        />
                      </div>

                      <select
                        className={`${inputClass} sm:w-auto`}
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                      >
                        <option value="All">All Statuses</option>
                        {STATUSES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>

                      <select
                        className={`${inputClass} sm:w-auto`}
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value)}
                      >
                        <option value="All">All Priorities</option>
                        {PRIORITIES.map((p) => (
                          <option key={p}>{p}</option>
                        ))}
                      </select>
                    </div>

                    {page === "Follow-ups" && (
                      <div className="flex flex-wrap gap-2">
                        {["All", "Due", "Upcoming"].map((f) => (
                          <button
                            key={f}
                            onClick={() => setFollowFilter(f)}
                            className={
                              followFilter === f ? primary : secondary
                            }
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <section className={`${panel} overflow-hidden`}>
                  <div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-800">
                    <h3 className="text-lg font-bold">
                      {page === "Dashboard"
                        ? "Recent Clients"
                        : page === "Follow-ups"
                        ? "Follow-up Schedule"
                        : "Client Directory"}
                    </h3>

                    <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                      {tableClients.length} records
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800">
                        <tr>
                          {[
                            "Client", "Phone", "Status", "Priority",
                            "Follow-up", "Action",
                          ].map((h) => (
                            <th key={h} className="whitespace-nowrap px-5 py-4">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody>
                        {tableClients.map((c) => (
                          <tr
                            key={c.id}
                            className="border-t border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                          >
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-indigo-100 font-bold text-indigo-700">
                                  {c.name.charAt(0).toUpperCase()}
                                </div>

                                <div>
                                  <p className="font-semibold">{c.name}</p>
                                  <p className="text-xs text-slate-500">
                                    {c.company || "Individual"}
                                  </p>
                                </div>
                              </div>
                            </td>

                            <td className="whitespace-nowrap px-5 py-4">
                              {c.phone}
                            </td>

                            <td className="px-5 py-4">
                              <Badge status={c.status} />
                            </td>

                            <td className="px-5 py-4">
                              <PriorityBadge priority={c.priority} />
                            </td>

                            <td className="whitespace-nowrap px-5 py-4">
                              {formatDate(c.next)}
                              {c.time && (
                                <p className="text-xs text-slate-500">
                                  {c.time}
                                </p>
                              )}
                            </td>

                            <td className="px-5 py-4">
                              <button
                                onClick={() => openClient(c)}
                                className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {tableClients.length === 0 && (
                    <div className="p-10 text-center">
                      <Users className="mx-auto mb-3 text-slate-400" size={36} />
                      <h4 className="font-semibold">No records found</h4>
                      <p className="mt-1 text-sm text-slate-500">
                        Add a client or change your filters.
                      </p>
                      <button className={`${primary} mt-4`} onClick={addClient}>
                        <Plus size={16} /> Add Client
                      </button>
                    </div>
                  )}
                </section>
              </>
            )}

            {/* Backup tools */}
            <div className={`${panel} p-5`}>
              <h3 className="mb-3 font-bold">Data & Backup</h3>

              <div className="flex flex-wrap gap-2">
                <button className={secondary} onClick={exportCSV}>
                  <Download size={16} /> Export CSV
                </button>

                <button className={secondary} onClick={exportBackup}>
                  <Download size={16} /> Backup JSON
                </button>

                <label className={`${secondary} cursor-pointer`}>
                  <Upload size={16} /> Restore Backup
                  <input
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={importBackup}
                  />
                </label>
              </div>

              <p className="mt-3 text-xs text-slate-500">
                Data is stored locally in this browser.
              </p>
            </div>
          </div>
        </main>

        {/* Add / Edit Client */}
        {editing && (
          <Modal
            title={editing === "new" ? "Add New Client" : "Edit Client"}
            subtitle="Enter client information and follow-up details."
            onClose={() => setEditing(null)}
          >
            <form onSubmit={saveClient}>
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  ["name", "Client Name", "text"],
                  ["phone", "Phone Number", "tel"],
                  ["email", "Email Address", "email"],
                  ["company", "Company Name", "text"],
                ].map(([key, label, type]) => (
                  <label key={key} className="space-y-1 text-sm font-medium">
                    <span>
                      {label}
                      {["name", "phone"].includes(key) && " *"}
                    </span>

                    <input
                      className={inputClass}
                      type={type}
                      required={["name", "phone"].includes(key)}
                      value={draft[key] || ""}
                      onChange={(e) => update(key, e.target.value)}
                      placeholder={label}
                    />
                  </label>
                ))}

                <label className="space-y-1 text-sm font-medium">
                  <span>Status</span>
                  <select
                    className={inputClass}
                    value={draft.status}
                    onChange={(e) => update("status", e.target.value)}
                  >
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </label>

                <label className="space-y-1 text-sm font-medium">
                  <span>Priority</span>
                  <select
                    className={inputClass}
                    value={draft.priority}
                    onChange={(e) => update("priority", e.target.value)}
                  >
                    {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
                  </select>
                </label>

                <label className="space-y-1 text-sm font-medium">
                  <span>Next Follow-up Date</span>
                  <input
                    type="date"
                    className={inputClass}
                    value={draft.next || ""}
                    onChange={(e) => update("next", e.target.value)}
                  />
                </label>

                <label className="space-y-1 text-sm font-medium">
                  <span>Follow-up Time</span>
                  <input
                    type="time"
                    className={inputClass}
                    value={draft.time || ""}
                    onChange={(e) => update("time", e.target.value)}
                  />
                </label>
              </div>

              <label className="mt-4 block space-y-1 text-sm font-medium">
                <span>Client Notes</span>
                <textarea
                  className={inputClass}
                  rows={4}
                  placeholder="Requirements, budget, discussion..."
                  value={draft.notes || ""}
                  onChange={(e) => update("notes", e.target.value)}
                />
              </label>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  className={secondary}
                  onClick={() => setEditing(null)}
                >
                  Cancel
                </button>

                <button type="submit" className={primary}>
                  <CheckCircle size={17} /> Save Client
                </button>
              </div>
            </form>
          </Modal>
        )}

        {/* Client Details */}
        {selected && (
          <Modal
            title={selected.name}
            subtitle={selected.company || "Client Profile"}
            onClose={() => setSelectedId(null)}
          >
            <div className="mb-5 flex flex-wrap gap-2">
              <Badge status={selected.status} />
              <PriorityBadge priority={selected.priority} />
            </div>

            <div className="grid gap-3 rounded-2xl bg-slate-100 p-4 dark:bg-slate-800 sm:grid-cols-2">
              {[
                [Phone, "Phone", selected.phone],
                [Mail, "Email", selected.email],
                [Building2, "Company", selected.company],
                [CalendarDays, "Follow-up", formatDate(selected.next)],
              ].map(([Icon, label, value]) => (
                <div key={label} className="flex items-start gap-2">
                  <Icon size={17} className="mt-1 text-indigo-500" />
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className="break-words text-sm font-medium">
                      {value || "—"}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {selected.notes && (
              <div className="mt-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <p className="mb-1 text-sm font-semibold">Client Notes</p>
                <p className="whitespace-pre-wrap text-sm text-slate-500">
                  {selected.notes}
                </p>
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={`tel:${selected.phone.replace(/[^\d+*#]/g, "")}`}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <PhoneCall size={17} /> Call Client
              </a>

              <button
                className={primary}
                onClick={() => editClient(selected)}
              >
                <Pencil size={16} /> Edit / Reschedule
              </button>

              <button
                className={`${secondary} text-red-600`}
                onClick={() => deleteClient(selected)}
              >
                <Trash2 size={16} /> Delete
              </button>
            </div>

            {/* Call logging */}
            <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-700">
              <h3 className="mb-3 flex items-center gap-2 text-lg font-bold">
                <PhoneIncoming size={20} /> Log Call
              </h3>

              <select
                className={`${inputClass} mb-3`}
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
              >
                {OUTCOMES.map((o) => <option key={o}>{o}</option>)}
              </select>

              <textarea
                className={inputClass}
                rows={3}
                placeholder="What happened during the call?"
                value={callNote}
                onChange={(e) => setCallNote(e.target.value)}
              />

              <button
                className={`${primary} mt-3`}
                disabled={!callNote.trim()}
                onClick={saveCall}
              >
                <Plus size={16} /> Save Call Note
              </button>
            </div>

            {/* Timeline */}
            <div className="mt-6">
              <h3 className="mb-4 text-lg font-bold">
                Call History ({selected.history?.length || 0})
              </h3>

              {!selected.history?.length && (
                <p className="text-sm text-slate-500">
                  No calls recorded yet.
                </p>
              )}

              <div className="space-y-3">
                {(selected.history || []).map((h, i) => (
                  <div
                    key={h.id || i}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-500">
                        {formatDate(h.date)}
                      </span>

                      {h.outcome && (
                        <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs text-indigo-700">
                          {h.outcome}
                        </span>
                      )}
                    </div>

                    <p className="mt-2 whitespace-pre-wrap text-sm">
                      {h.note}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </Modal>
        )}

        {/* Toast */}
        {notice && (
          <div
            role="status"
            className="fixed bottom-5 right-5 z-[60] max-w-sm rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-xl"
          >
            {notice}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;