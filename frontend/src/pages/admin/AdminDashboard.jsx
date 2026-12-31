
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    X,
  FileText,
  ClipboardList,
  Search,
  LogOut,
  ShieldCheck,
  RefreshCw,
  MapPin,
  Calendar,
  User,
  CheckCircle2,
  Clock3,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Loader2,
  PackageSearch,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/useAuth";

import { getReports } from "../../services/reportService";
import { getComplaints } from "../../services/complaintService";
import {
  updateReportStatus,
  updateComplaintStatus,
} from "../../services/adminService";

const STATUS_STYLES = {
  pending: "bg-amber-100 text-amber-700",
  in_progress: "bg-blue-100 text-blue-700",
  resolved: "bg-emerald-100 text-emerald-700",
};

const getRecords = (response, type) => {
  const keys =
    type === "reports"
      ? ["reports", "data"]
      : ["complaints", "data"];

  for (const key of keys) {
    if (Array.isArray(response?.[key])) return response[key];
    if (Array.isArray(response?.[key]?.[type])) {
      return response[key][type];
    }
  }

  if (Array.isArray(response)) return response;

  return [];
};

const getImage = (record) => {
  if (Array.isArray(record.images) && record.images.length > 0) {
    return record.images[0]?.url || "";
  }

  if (typeof record.image === "string") return record.image;

  return (
    record.image?.url ||
    record.image?.secure_url ||
    record.imageUrl ||
    record.imageURL ||
    ""
  );
};

const getTitle = (record) =>
  record.title ||
  record.itemName ||
  record.name ||
  "Untitled item";

const getLocation = (record) => {
  if (typeof record.location === "string") return record.location;

  return (
    record.location?.address ||
    record.location?.name ||
    record.location?.city ||
    record.city ||
    "Location unavailable"
  );
};

const getDate = (record) => {
  const value =
    record.createdAt ||
    record.date ||
    record.created_at;

  if (!value) return "Date unavailable";

  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime())
    ? "Date unavailable"
    : parsed.toLocaleDateString();
};

const getId = (record) => record._id || record.id;

function AdminDashboard() {
  const { user, logout } = useAuth();

  const [activeTab, setActiveTab] = useState("reports");
  const [reports, setReports] = useState([]);
  const [complaints, setComplaints] = useState([]);

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [selectedRecordType, setSelectedRecordType] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);

    try {
      const [reportResponse, complaintResponse] =
        await Promise.all([
          getReports({ page: 1, limit: 10 }),
          getComplaints({ page: 1, limit: 10 }),
        ]);

      setReports(getRecords(reportResponse, "reports"));
      setComplaints(getRecords(complaintResponse, "complaints"));
    } catch (error) {
      console.error("Admin dashboard fetch error:", error);
      toast.error(
        error.response?.data?.message ||
          "Unable to load dashboard records"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  let cancelled = false;

  const loadDashboard = async () => {
    setLoading(true);

    try {
      const [reportResponse, complaintResponse] =
        await Promise.all([
          getReports({ page: 1, limit: 10 }),
          getComplaints({ page: 1, limit: 10 }),
        ]);

      if (cancelled) return;

      setReports(getRecords(reportResponse, "reports"));
      setComplaints(getRecords(complaintResponse, "complaints"));
    } catch (error) {
      if (cancelled) return;

      console.error("Admin dashboard fetch error:", error);
      toast.error(
        error.response?.data?.message ||
          "Unable to load dashboard records"
      );
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  };

  loadDashboard();

  return () => {
    cancelled = true;
  };
}, []);

  const currentRecords =
    activeTab === "reports" ? reports : complaints;

  const filteredRecords = useMemo(() => {
    return currentRecords.filter((record) => {
      const query = search.toLowerCase();

      const matchesSearch = [
        getTitle(record),
        record.description,
        record.category,
        getLocation(record),
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(query)
        );

      const matchesStatus =
        statusFilter === "all" ||
        record.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [currentRecords, search, statusFilter]);

  const stats = useMemo(() => {
    const allRecords = [...reports, ...complaints];

    return {
      reports: reports.length,
      complaints: complaints.length,
      pending: allRecords.filter(
        (record) => record.status === "pending"
      ).length,
      inProgress: allRecords.filter(
        (record) => record.status === "in_progress"
      ).length,
      resolved: allRecords.filter(
        (record) =>
          record.status === "resolved" ||
          record.status === "completed"
      ).length,
    };
  }, [reports, complaints]);

  const handleStatusUpdate = async (newStatus) => {
  if (!selectedRecord || selectedRecord.status !== "in_progress") {
    return;
  }

  const id = getId(selectedRecord);
  const isReport = selectedRecordType === "reports";

  setUpdatingId(id);

  try {
    if (isReport) {
      await updateReportStatus(id, newStatus);
    } else {
      await updateComplaintStatus(id, newStatus);
    }

    toast.success(
      `Status updated to ${newStatus.replace("_", " ")}`
    );

    setSelectedRecord(null);
    setSelectedRecordType(null);
    await fetchData();
  } catch (error) {
    console.error("Status update error:", error);

    toast.error(
      error.response?.data?.message ||
        "Unable to update record status"
    );
  } finally {
    setUpdatingId(null);
  }
};

  const handleLogout = async () => {
    try {
      await logout();
      window.location.href = "/login";
    } catch {
      toast.error("Unable to log out");
    }
  };

  const tabs = [
    {
      id: "reports",
      label: "Found Reports",
      icon: FileText,
      count: reports.length,
    },
    {
      id: "complaints",
      label: "Lost Complaints",
      icon: ClipboardList,
      count: complaints.length,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-slate-950 text-white md:min-h-screen flex flex-col">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-blue-600 flex items-center justify-center">
              <ShieldCheck size={25} />
            </div>

            <div>
              <h1 className="font-bold text-lg tracking-wide">
                TraceBack AI
              </h1>
              <p className="text-xs text-slate-400">
                Administration Panel
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 flex-1">
          <p className="text-xs uppercase tracking-widest text-slate-500 mb-4">
            Management
          </p>

          <nav className="space-y-2">
            <button
              onClick={() => setActiveTab("reports")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                activeTab === "reports"
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <FileText size={19} />
              Found Reports
            </button>

            <button
              onClick={() => setActiveTab("complaints")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                activeTab === "complaints"
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <ClipboardList size={19} />
              Lost Complaints
            </button>
          </nav>
        </div>

        <div className="p-5 border-t border-slate-800">
          <div className="flex items-center gap-3 mb-5">
            <div className="h-10 w-10 rounded-full bg-slate-800 flex items-center justify-center">
              <User size={19} />
            </div>

            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">
                {user?.name || user?.username || "Administrator"}
              </p>
              <p className="text-xs text-slate-400">
                Administrator
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-red-400 hover:bg-red-500/10 transition"
          >
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <p className="text-sm text-slate-500 mb-1">
              Administration / Overview
            </p>

            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Welcome back, {user?.name || "Admin"}
            </h2>

            <p className="text-sm text-slate-500 mt-1">
              Manage and review lost-and-found records.
            </p>
          </div>

          <button
            onClick={fetchData}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </header>

        {/* Statistics */}
        <section className="grid grid-cols-2 xl:grid-cols-5 gap-4 mb-8">
          <StatCard
            title="Found Reports"
            value={stats.reports}
            icon={FileText}
            color="blue"
          />

          <StatCard
            title="Lost Complaints"
            value={stats.complaints}
            icon={ClipboardList}
            color="violet"
          />

          <StatCard
            title="Pending"
            value={stats.pending}
            icon={Clock3}
            color="amber"
          />

          <StatCard
            title="In Progress"
            value={stats.inProgress}
            icon={AlertCircle}
            color="blue"
          />

          <StatCard
            title="Resolved"
            value={stats.resolved}
            icon={CheckCircle2}
            color="emerald"
          />
        </section>

        {/* Records panel */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-100">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  Record Management
                </h3>

                <p className="text-sm text-slate-500 mt-1">
                  Review records and manage their status.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative">
                  <Search
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search records..."
                    className="w-full sm:w-64 pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2.5 border border-slate-200 rounded-xl text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 mt-6 border-b border-slate-100">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const selected = activeTab === tab.id;

                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setSearch("");
                      setStatusFilter("all");
                    }}
                    className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition ${
                      selected
                        ? "border-blue-600 text-blue-600"
                        : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Icon size={17} />
                    {tab.label}
                    <span className="text-xs bg-slate-100 px-2 py-0.5 rounded-full">
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Records */}
          <div className="p-5 sm:p-6">
            {loading ? (
              <div className="py-20 flex flex-col items-center text-slate-500">
                <Loader2
                  size={32}
                  className="animate-spin mb-3 text-blue-600"
                />
                <p className="text-sm">Loading records...</p>
              </div>
            ) : filteredRecords.length === 0 ? (
              <div className="py-20 flex flex-col items-center text-center">
                <div className="h-16 w-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
                  <PackageSearch
                    size={30}
                    className="text-slate-400"
                  />
                </div>

                <h4 className="font-semibold text-slate-800">
                  No records found
                </h4>

                <p className="text-sm text-slate-500 mt-1">
                  Try changing your search or status filter.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRecords.map((record) => {
                  const id = getId(record);
                  const image = getImage(record);
                  const canModify =
                    record.status === "in_progress";
                  const busy = updatingId === id;

                  return (
                    <article
                      key={id}
                      className="border border-slate-200 rounded-2xl p-4 hover:shadow-md transition"
                    >
                      <div className="flex flex-col sm:flex-row gap-4">
                        {/* Image */}
                        <div className="w-full sm:w-32 h-36 sm:h-32 shrink-0 bg-slate-100 rounded-xl overflow-hidden flex items-center justify-center">
                          {image ? (
                            <img
                              src={image}
                              alt={getTitle(record)}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <PackageSearch
                              size={34}
                              className="text-slate-300"
                            />
                          )}
                        </div>

                        {/* Record details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <span className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                              {activeTab === "reports"
                                ? "Found report"
                                : "Lost complaint"}
                            </span>

                            <StatusBadge status={record.status} />
                          </div>

                          <h4 className="text-lg font-bold text-slate-900">
                            {getTitle(record)}
                          </h4>

                          <p className="text-sm text-slate-500 mt-1 line-clamp-2">
                            {record.description ||
                              "No description provided."}
                          </p>

                          <div className="flex flex-wrap gap-x-5 gap-y-2 mt-4 text-xs text-slate-500">
                            <span className="flex items-center gap-1.5">
                              <MapPin size={14} />
                              {getLocation(record)}
                            </span>

                            <span className="flex items-center gap-1.5">
                              <Calendar size={14} />
                              {getDate(record)}
                            </span>

                            {record.category && (
                              <span className="flex items-center gap-1.5">
                                <ClipboardList size={14} />
                                {record.category}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Admin actions */}
                        <div className="sm:w-44 shrink-0 flex flex-col justify-center gap-2">
                          {canModify ? (
                            <>
                              <button
                               onClick={() => {
                                  setSelectedRecord(record);
                                  setSelectedRecordType(activeTab);
                                }}
                               disabled={busy}
                               className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition disabled:opacity-50"
>
  <ShieldCheck size={16} />
  Manage Status
</button>

                              <p className="text-xs text-center text-slate-400">
                                Choose Pending or Resolved
                              </p>
                            </>
                          ) : (
                            <div className="flex items-center justify-center gap-2 text-xs text-slate-400 bg-slate-50 rounded-xl p-3">
                              <ShieldCheck size={15} />
                              Read only
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {!loading && filteredRecords.length > 0 && (
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Showing {filteredRecords.length} of{" "}
                  {currentRecords.length} loaded records
                </span>
                <span className="flex items-center gap-2">
                  <ArrowLeft size={14} />
                  <ArrowRight size={14} />
                </span>
              </div>
            )}
          </div>
        </section>

        <footer className="text-center text-xs text-slate-400 mt-8">
          TraceBack AI · Administration Panel
        </footer>
      </main>

{/* Status Management Modal */}
{selectedRecord && (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
    onClick={() => {
      if (!updatingId) {
        setSelectedRecord(null);
        setSelectedRecordType(null);
      }
    }}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="status-modal-title"
      className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Modal Header */}
      <div className="bg-slate-950 text-white p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-blue-600 flex items-center justify-center">
              <ShieldCheck size={23} />
            </div>

            <div>
              <h3
                id="status-modal-title"
                className="font-bold text-lg"
              >
                Manage Status
              </h3>
              <p className="text-xs text-slate-400">
                Administrator action
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              setSelectedRecord(null);
              setSelectedRecordType(null);
            }}
            disabled={Boolean(updatingId)}
            className="text-slate-400 hover:text-white transition"
            aria-label="Close modal"
          >
            <X size={21} />
          </button>
        </div>
      </div>

      {/* Modal Body */}
      <div className="p-6">
        <p className="text-sm text-slate-500 mb-2">
          Select the new status for:
        </p>

        <h4 className="font-bold text-slate-900 text-lg mb-5">
          {getTitle(selectedRecord)}
        </h4>

        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-6">
          <p className="text-xs text-blue-600 font-semibold uppercase mb-1">
            Current Status
          </p>

          <StatusBadge status={selectedRecord.status} />
        </div>

        <p className="text-sm font-semibold text-slate-700 mb-3">
          Choose an action
        </p>

        <div className="space-y-3">
          {/* Pending */}
          <button
            onClick={() => handleStatusUpdate("pending")}
            disabled={Boolean(updatingId)}
            className="w-full flex items-center gap-3 p-4 border border-amber-200 rounded-xl hover:bg-amber-50 transition text-left disabled:opacity-50"
          >
            <div className="h-10 w-10 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center">
              <Clock3 size={21} />
            </div>

            <div className="flex-1">
              <p className="font-semibold text-slate-800">
                Return to Pending
              </p>
              <p className="text-xs text-slate-500">
                Move this record back to the pending queue.
              </p>
            </div>

            {updatingId === getId(selectedRecord) && (
              <Loader2 size={19} className="animate-spin" />
            )}
          </button>

          {/* Resolved */}
          <button
            onClick={() => handleStatusUpdate("resolved")}
            disabled={Boolean(updatingId)}
            className="w-full flex items-center gap-3 p-4 border border-emerald-200 rounded-xl hover:bg-emerald-50 transition text-left disabled:opacity-50"
          >
            <div className="h-10 w-10 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 size={21} />
            </div>

            <div className="flex-1">
              <p className="font-semibold text-slate-800">
                Mark as Resolved
              </p>
              <p className="text-xs text-slate-500">
                Mark this record as successfully resolved.
              </p>
            </div>
          </button>
        </div>

        {/* Cancel */}
        <button
          onClick={() => {
            setSelectedRecord(null);
            setSelectedRecordType(null);
          }}
          disabled={Boolean(updatingId)}
          className="w-full mt-5 py-3 rounded-xl border border-slate-200 text-slate-600 font-semibold text-sm hover:bg-slate-50 transition disabled:opacity-50"
        >
          Cancel — Keep Current Status
        </button>
      </div>
    </div>
  </div>
)}

    </div>
  );
}

function StatCard({ title, value, icon: Icon, color }) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    violet: "bg-violet-50 text-violet-600",
    amber: "bg-amber-50 text-amber-600",
    emerald: "bg-emerald-50 text-emerald-600",
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div
          className={`h-10 w-10 rounded-xl flex items-center justify-center ${colors[color]}`}
        >
          <Icon size={21} />
        </div>
      </div>

      <p className="text-2xl font-bold text-slate-900">
        {value}
      </p>

      <p className="text-xs text-slate-500 mt-1">
        {title}
      </p>



    </div>
  );
}

function StatusBadge({ status }) {
  const normalized = status || "unknown";

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
        STATUS_STYLES[normalized] ||
        "bg-slate-100 text-slate-600"
      }`}
    >
      {normalized.replaceAll("_", " ")}
    </span>
  );
}

export default AdminDashboard;
