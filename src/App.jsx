import React, { useState, useEffect } from "react";

const KEY = "calldesk-clients-v1";

const statuses = [
  "New",
  "Contacted",
  "Interested",
  "Follow-up",
  "Converted",
  "Not interested",
];

const statusColors = {
  New: "bg-blue-100 text-blue-700",
  Contacted: "bg-purple-100 text-purple-700",
  Interested: "bg-emerald-100 text-emerald-700",
  "Follow-up": "bg-amber-100 text-amber-700",
  Converted: "bg-green-100 text-green-700",
  "Not interested": "bg-red-100 text-red-700",
};

const blank = () => ({
  name: "",
  phone: "",
  email: "",
  company: "",
  status: "New",
  next: "",
  notes: "",
  history: [],
});

const uid = () =>
  globalThis.crypto?.randomUUID?.() ||
  `${Date.now()}-${Math.random()}`;

const today = () => {
  const d = new Date();

  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};

const fmt = (value) => {
  if (!value) return "—";

  const date = new Date(`${value}T00:00:00`);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

const field =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

const btn =
  "rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700";

const secondary =
  "rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100";

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function App() {
  const [clients, setClients] = useState(load);
  const [page, setPage] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [edit, setEdit] = useState(null);
  const [draft, setDraft] = useState(blank);
  const [detail, setDetail] = useState(null);
  const [log, setLog] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(clients));
    } catch {
      setError("Unable to save locally. Export a backup.");
    }
  }, [clients]);

  const active = clients.filter(
    (c) =>
      c.next &&
      !["Converted", "Not interested"].includes(c.status)
  );

  const due = active.filter((c) => c.next <= today());

  const upcoming = active
    .filter((c) => c.next > today())
    .sort((a, b) => a.next.localeCompare(b.next));

  const selected = clients.find((c) => c.id === detail);

  const go = (p) => {
    setPage(p);
    setSearch("");
    setFilter("All");
    setError("");
  };

  const openNew = () => {
    setDraft(blank());
    setEdit("new");
    setDetail(null);
    setError("");
  };

  const openEdit = (c) => {
    setDraft({ ...c });
    setEdit(c.id);
    setDetail(null);
    setError("");
  };

  const openDetail = (c) => {
    setDetail(c.id);
    setLog("");
  };

  const update = (key, value) => {
    setDraft((old) => ({ ...old, [key]: value }));
  };

  const save = (e) => {
    e.preventDefault();

    if (!draft.name.trim() || !draft.phone.trim()) {
      setError("Name and phone are required.");
      return;
    }

    const client = {
      ...draft,
      name: draft.name.trim(),
      phone: draft.phone.trim(),
      id: edit === "new" ? uid() : edit,
    };

    setClients((old) =>
      edit === "new"
        ? [client, ...old]
        : old.map((c) => (c.id === edit ? client : c))
    );

    setEdit(null);
    setError("");
  };

  const remove = (c) => {
    if (window.confirm("Delete this client and call history?")) {
      setClients((old) => old.filter((x) => x.id !== c.id));
      setDetail(null);
    }
  };

  const addLog = (c) => {
    if (!log.trim()) return;

    const entry = {
      id: uid(),
      date: today(),
      note: log.trim(),
    };

    setClients((old) =>
      old.map((x) =>
        x.id === c.id
          ? {
              ...x,
              history: [entry, ...(x.history || [])],
            }
          : x
      )
    );

    setLog("");
  };

  const exportData = () => {
    const blob = new Blob(
      [JSON.stringify(clients, null, 2)],
      { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");

    a.href = url;
    a.download = "calldesk-backup.json";

    document.body.appendChild(a);
    a.click();
    a.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importData = async (e) => {
    const input = e.target;
    const file = input.files?.[0];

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
            !statuses.includes(c.status) ||
            !Array.isArray(c.history)
        )
      ) {
        throw new Error("Invalid backup");
      }

      if (
        window.confirm("Replace current clients with backup?")
      ) {
        setClients(data);
        setError("");
      }
    } catch {
      setError("Invalid backup file.");
    }

    input.value = "";
  };

  const visible = (
    page === "Follow-ups" ? [...due, ...upcoming] : clients
  ).filter(
    (c) =>
      (filter === "All" || c.status === filter) &&
      [c.name, c.phone, c.email, c.company]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase())
  );

  const displayed =
    page === "Dashboard" ? clients.slice(0, 5) : visible;

  const cards = [
    {
      title: "Total Clients",
      value: clients.length,
      color: "bg-blue-100 text-blue-700",
      icon: "👥",
    },
    {
      title: "Due Follow-ups",
      value: due.length,
      color: "bg-amber-100 text-amber-700",
      icon: "⏰",
    },
    {
      title: "Upcoming",
      value: upcoming.length,
      color: "bg-purple-100 text-purple-700",
      icon: "📅",
    },
    {
      title: "Converted",
      value: clients.filter((c) => c.status === "Converted").length,
      color: "bg-green-100 text-green-700",
      icon: "✓",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-100 md:flex">

      {/* Sidebar */}

      <aside className="bg-slate-950 p-5 text-white md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0">

        <div className="mb-8 flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-600 text-2xl font-bold">
            C
          </div>

          <div>
            <h1 className="text-2xl font-bold">CallDesk</h1>
            <p className="text-xs text-slate-400">
              Telecalling CRM
            </p>
          </div>
        </div>

        <nav className="flex flex-wrap gap-2 md:flex-col">
          {["Dashboard", "Clients", "Follow-ups"].map((p) => (
            <button
              key={p}
              onClick={() => go(p)}
              className={`rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                page === p
                  ? "bg-indigo-600 text-white"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              {p}

              {p === "Follow-ups" && due.length > 0
                ? ` (${due.length})`
                : ""}
            </button>
          ))}
        </nav>

      </aside>

      {/* Main Content */}

      <main className="min-w-0 flex-1 p-4 md:p-8 lg:p-10">

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              {page}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Manage clients, calls and follow-ups.
            </p>
          </div>

          <button className={btn} onClick={openNew}>
            + Add Client
          </button>
        </header>

        {error && !edit && (
          <p className="mb-4 text-sm text-red-600">{error}</p>
        )}

        {/* Dashboard */}

        {page === "Dashboard" && (
          <>
            <div className="mb-8 grid grid-cols-2 gap-4 xl:grid-cols-4">
              {cards.map((card) => (
                <div
                  key={card.title}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div
                    className={`mb-4 grid h-11 w-11 place-items-center rounded-xl text-xl ${card.color}`}
                  >
                    {card.icon}
                  </div>

                  <p className="text-sm font-medium text-slate-500">
                    {card.title}
                  </p>

                  <p className="mt-2 text-3xl font-bold text-slate-900">
                    {card.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Due Follow-ups */}

            <section className="mb-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

              <div className="flex items-center justify-between border-b p-5">
                <h3 className="text-lg font-bold text-slate-900">
                  Due Follow-ups
                </h3>

                <button
                  className="text-sm font-semibold text-indigo-600"
                  onClick={() => go("Follow-ups")}
                >
                  View Schedule →
                </button>
              </div>

              {due.length ? (
                due.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => openDetail(c)}
                    className="flex w-full items-center justify-between border-b border-slate-100 p-5 text-left hover:bg-slate-50"
                  >
                    <span className="font-medium text-slate-800">
                      {c.name}
                    </span>

                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                      {fmt(c.next)}
                    </span>
                  </button>
                ))
              ) : (
                <p className="p-6 text-sm text-slate-500">
                  No follow-ups due today.
                </p>
              )}

            </section>

            <h3 className="mb-4 text-xl font-bold text-slate-900">
              Recent Clients
            </h3>
          </>
        )}

        {/* Search and Filter */}

        {page !== "Dashboard" && (
          <div className="mb-5 flex flex-wrap gap-3">
            <input
              className={`${field} max-w-sm`}
              placeholder="Search name, phone, company..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              className={`${field} max-w-48`}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>

              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        )}

        {/* Client Table */}

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">

          <table className="w-full text-left text-sm">

            <thead className="bg-slate-50 text-slate-600">
              <tr>
                {[
                  "Client",
                  "Phone",
                  "Status",
                  "Next Follow-up",
                  "Action",
                ].map((h) => (
                  <th
                    key={h}
                    className="whitespace-nowrap px-5 py-4 font-semibold"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {displayed.map((c) => (
                <tr
                  key={c.id}
                  className="border-t border-slate-100 transition hover:bg-slate-50"
                >
                  <td className="px-5 py-4">
                    <div className="font-semibold text-slate-900">
                      {c.name}
                    </div>

                    <div className="text-xs text-slate-500">
                      {c.company}
                    </div>
                  </td>

                  <td className="px-5 py-4 text-slate-700">
                    {c.phone}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                        statusColors[c.status] ||
                        "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-5 py-4">
                    {fmt(c.next)}
                  </td>

                  <td className="px-5 py-4">
                    <button
                      className="font-semibold text-indigo-600 hover:text-indigo-800"
                      onClick={() => openDetail(c)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>

          </table>

          {!displayed.length && (
            <p className="p-8 text-center text-slate-500">
              No clients found. Add a client to get started.
            </p>
          )}

        </div>

        {/* Backup */}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button className={secondary} onClick={exportData}>
            Export Backup
          </button>

          <label className={`${secondary} cursor-pointer`}>
            Import Backup

            <input
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={importData}
            />
          </label>

          <span className="text-xs text-slate-500">
            Data is saved in this browser only.
          </span>
        </div>

      </main>

      {/* Add / Edit Client Modal */}

      {edit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setEdit(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={save}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <h3 className="mb-5 text-2xl font-bold text-slate-900">
              {edit === "new" ? "Add Client" : "Edit Client"}
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">

              {[
                ["name", "Client Name"],
                ["phone", "Phone Number"],
                ["email", "Email"],
                ["company", "Company"],
              ].map(([key, label]) => (
                <label
                  key={key}
                  className="text-sm font-medium text-slate-700"
                >
                  {label}

                  <input
                    className={`${field} mt-1`}
                    type={
                      key === "email"
                        ? "email"
                        : key === "phone"
                        ? "tel"
                        : "text"
                    }
                    required={key === "name" || key === "phone"}
                    value={draft[key] || ""}
                    onChange={(e) => update(key, e.target.value)}
                  />
                </label>
              ))}

              <label className="text-sm font-medium text-slate-700">
                Status

                <select
                  className={`${field} mt-1`}
                  value={draft.status}
                  onChange={(e) => update("status", e.target.value)}
                >
                  {statuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>

              <label className="text-sm font-medium text-slate-700">
                Next Follow-up

                <input
                  type="date"
                  className={`${field} mt-1`}
                  value={draft.next || ""}
                  onChange={(e) => update("next", e.target.value)}
                />
              </label>

            </div>

            <label className="mt-4 block text-sm font-medium text-slate-700">
              Notes

              <textarea
                className={`${field} mt-1`}
                rows={4}
                value={draft.notes || ""}
                onChange={(e) => update("notes", e.target.value)}
              />
            </label>

            {error && (
              <p className="mt-2 text-sm text-red-600">
                {error}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                className={secondary}
                onClick={() => setEdit(null)}
              >
                Cancel
              </button>

              <button type="submit" className={btn}>
                Save Client
              </button>
            </div>

          </form>
        </div>
      )}

      {/* Client Details Modal */}

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          onClick={() => setDetail(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >

            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-bold text-slate-900">
                {selected.name}
              </h3>

              <button
                onClick={() => setDetail(null)}
                className="rounded-lg px-3 py-1 text-slate-500 hover:bg-slate-100"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-2 text-sm text-slate-600">
              <p>Company: {selected.company || "—"}</p>
              <p>Phone: {selected.phone}</p>
              <p>Email: {selected.email || "—"}</p>
              <p>Status: {selected.status}</p>
              <p>Next Follow-up: {fmt(selected.next)}</p>

              <p className="whitespace-pre-wrap">
                Notes: {selected.notes || "—"}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={`tel:${selected.phone}`}
                className="rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
              >
                Call Client
              </a>

              <button
                className={btn}
                onClick={() => openEdit(selected)}
              >
                Edit / Reschedule
              </button>

              <button
                className={`${secondary} text-red-600`}
                onClick={() => remove(selected)}
              >
                Delete
              </button>
            </div>

            <h4 className="mb-3 mt-6 text-lg font-bold text-slate-900">
              Call History
            </h4>

            <textarea
              className={field}
              rows={3}
              placeholder="Write call outcome or follow-up notes..."
              value={log}
              onChange={(e) => setLog(e.target.value)}
            />

            <button
              className={`${btn} mt-3`}
              onClick={() => addLog(selected)}
            >
              Add Call Note
            </button>

            <div className="mt-4 space-y-3">
              {(selected.history || []).map((h) => (
                <div
                  key={h.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <span className="text-xs font-medium text-slate-500">
                    {fmt(h.date)}
                  </span>

                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">
                    {h.note}
                  </p>
                </div>
              ))}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default App;