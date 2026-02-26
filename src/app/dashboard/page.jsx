"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { signOut } from "next-auth/react";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import AdminPanelSettingsRoundedIcon from "@mui/icons-material/AdminPanelSettingsRounded";
import InsightsRoundedIcon from "@mui/icons-material/InsightsRounded";
import PendingActionsRoundedIcon from "@mui/icons-material/PendingActionsRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CancelRoundedIcon from "@mui/icons-material/CancelRounded";
import EventAvailableRoundedIcon from "@mui/icons-material/EventAvailableRounded";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useToast } from "@/components/providers/ToastProvider";
import {
  getAreasByUpazila,
  getDistrictsByDivision,
  getDivisions,
  getUpazilasByDistrict,
} from "@/data/locations";

const STATUS_OPTIONS = [
  { value: "", label: "All status" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

const ADMIN_STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "N/A";
  return date.toLocaleString();
}

function isExpired(endTime) {
  const end = new Date(endTime);
  return end.getTime() <= Date.now();
}

function statusColor(status) {
  if (status === "approved") return "success";
  if (status === "rejected") return "error";
  return "warning";
}

function buildMineEventsUrl(statusFilter) {
  const params = new URLSearchParams({
    mine: "true",
    sort: "latest",
    page: "1",
    limit: "100",
  });

  if (statusFilter) {
    params.set("status", statusFilter);
  }

  return `/api/events?${params.toString()}`;
}

function buildAdminEventsUrl({
  statusFilter,
  division,
  district,
  upazila,
  area,
  dateFrom,
  dateTo,
}) {
  const params = new URLSearchParams({
    status: statusFilter || "pending",
    page: "1",
    limit: "20",
  });

  if (division) params.set("division", division);
  if (district) params.set("district", district);
  if (upazila) params.set("upazila", upazila);
  if (area) params.set("area", area);
  if (dateFrom) params.set("dateFrom", dateFrom);
  if (dateTo) params.set("dateTo", dateTo);

  return `/api/admin/events?${params.toString()}`;
}

const PANEL_CARD_SX = {
  borderRadius: 2,
  border: "1px solid rgba(15, 23, 42, 0.08)",
  boxShadow: "0 12px 26px rgba(15, 23, 42, 0.08)",
  background: "linear-gradient(180deg, #ffffff 0%, #f8fbff 100%)",
};

const FIELD_SX = {
  "& .MuiOutlinedInput-root": {
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.9)",
  },
};

function compactLabel(input, max = 12) {
  const text = String(input || "Unknown");
  if (text.length <= max) return text;
  return `${text.slice(0, max - 3)}...`;
}

function HorizontalBarList({ title, items = [], labelKey, gradientId, fromColor, toColor }) {
  const data = (items || []).slice(0, 6).map((item) => ({
    label: compactLabel(item[labelKey], 14),
    fullLabel: item[labelKey] || "Unknown",
    count: item.count || 0,
  }));

  return (
    <Card sx={PANEL_CARD_SX}>
      <CardContent sx={{ p: 2 }}>
        <Stack spacing={1.2}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            {title}
          </Typography>
          {data.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No data found.
            </Typography>
          ) : (
            <Box sx={{ width: "100%", height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} layout="vertical" margin={{ top: 8, right: 12, left: 8, bottom: 8 }}>
                  <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor={fromColor} />
                      <stop offset="100%" stopColor={toColor} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="rgba(15,23,42,0.08)" />
                  <XAxis type="number" allowDecimals={false} tick={{ fill: "#64748b", fontSize: 12 }} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={84}
                    tick={{ fill: "#0f172a", fontSize: 12 }}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(15, 23, 42, 0.06)" }}
                    contentStyle={{
                      borderRadius: 10,
                      border: "1px solid rgba(15,23,42,0.12)",
                      boxShadow: "0 8px 24px rgba(15,23,42,0.18)",
                    }}
                    formatter={(value, _name, info) => [value, info?.payload?.fullLabel || "Count"]}
                    labelFormatter={() => ""}
                  />
                  <Bar dataKey="count" fill={`url(#${gradientId})`} radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}

function TrendBars({ items = [] }) {
  const data = (items || []).slice(-14).map((item) => ({
    shortDate: item.date?.slice(5) || "-",
    date: item.date || "-",
    count: item.count || 0,
  }));

  return (
    <Card sx={PANEL_CARD_SX}>
      <CardContent sx={{ p: 2 }}>
        <Stack spacing={1.2}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            Daily Posting Trend
          </Typography>
          {data.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No trend data available.
            </Typography>
          ) : (
            <Box sx={{ width: "100%", height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                  <defs>
                    <linearGradient id="trendArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#14b8a6" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="rgba(15,23,42,0.08)" />
                  <XAxis dataKey="shortDate" tick={{ fill: "#64748b", fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fill: "#64748b", fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 10,
                      border: "1px solid rgba(15,23,42,0.12)",
                      boxShadow: "0 8px 24px rgba(15,23,42,0.18)",
                    }}
                    labelFormatter={(value, payload) => payload?.[0]?.payload?.date || value}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#0f766e"
                    strokeWidth={2.4}
                    fill="url(#trendArea)"
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </Box>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}

function FlaggedEventsChart({ items = [] }) {
  const data = (items || []).slice(0, 6).map((item) => ({
    label: compactLabel(item.title || "Untitled", 14),
    fullLabel: item.title || "Untitled Event",
    fakeReports: item.fakeReports || 0,
  }));

  return (
    <Card sx={PANEL_CARD_SX}>
      <CardContent sx={{ p: 2 }}>
        <Stack spacing={1.2}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            Most Flagged Events
          </Typography>
          {data.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No flagged events found.
            </Typography>
          ) : (
            <Box sx={{ width: "100%", height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                  <defs>
                    <linearGradient id="flaggedBar" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#ef4444" />
                      <stop offset="100%" stopColor="#b91c1c" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="rgba(15,23,42,0.08)" />
                  <XAxis dataKey="label" tick={{ fill: "#64748b", fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fill: "#64748b", fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 10,
                      border: "1px solid rgba(15,23,42,0.12)",
                      boxShadow: "0 8px 24px rgba(15,23,42,0.18)",
                    }}
                    formatter={(value, _name, info) => [value, info?.payload?.fullLabel || "Fake reports"]}
                    labelFormatter={() => ""}
                  />
                  <Bar dataKey="fakeReports" fill="url(#flaggedBar)" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const toast = useToast();
  const [currentUser, setCurrentUser] = useState(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState("");

  const [adminStatusFilter, setAdminStatusFilter] = useState("pending");
  const [adminDivisionFilter, setAdminDivisionFilter] = useState("");
  const [adminDistrictFilter, setAdminDistrictFilter] = useState("");
  const [adminUpazilaFilter, setAdminUpazilaFilter] = useState("");
  const [adminAreaFilter, setAdminAreaFilter] = useState("");
  const [adminDateFrom, setAdminDateFrom] = useState("");
  const [adminDateTo, setAdminDateTo] = useState("");
  const [adminEvents, setAdminEvents] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState("");
  const [adminActionLoadingId, setAdminActionLoadingId] = useState("");
  const [deleteDialog, setDeleteDialog] = useState({
    open: false,
    eventId: "",
    mode: "my",
  });
  const [rejectDialog, setRejectDialog] = useState({
    open: false,
    eventId: "",
    reason: "",
    error: "",
  });

  const isAdmin = currentUser?.role === "admin";
  const divisions = useMemo(() => getDivisions(), []);
  const districts = useMemo(
    () => getDistrictsByDivision(adminDivisionFilter),
    [adminDivisionFilter],
  );
  const upazilas = useMemo(
    () => getUpazilasByDistrict(adminDivisionFilter, adminDistrictFilter),
    [adminDivisionFilter, adminDistrictFilter],
  );
  const areas = useMemo(
    () => getAreasByUpazila(adminDivisionFilter, adminDistrictFilter, adminUpazilaFilter),
    [adminDivisionFilter, adminDistrictFilter, adminUpazilaFilter],
  );
  const adminEventsUrl = useMemo(
    () =>
      buildAdminEventsUrl({
        statusFilter: adminStatusFilter,
        division: adminDivisionFilter,
        district: adminDistrictFilter,
        upazila: adminUpazilaFilter,
        area: adminAreaFilter,
        dateFrom: adminDateFrom,
        dateTo: adminDateTo,
      }),
    [
      adminAreaFilter,
      adminDateFrom,
      adminDateTo,
      adminDistrictFilter,
      adminDivisionFilter,
      adminStatusFilter,
      adminUpazilaFilter,
    ],
  );

  const loadCurrentUser = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      if (!response.ok) {
        setCurrentUser(null);
        return;
      }

      const payload = await response.json();
      if (!payload?.ok) {
        setCurrentUser(null);
        return;
      }

      setCurrentUser(payload.data.user || null);
    } catch {
      setCurrentUser(null);
    }
  }, []);

  const loadEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(buildMineEventsUrl(statusFilter), {
        cache: "no-store",
      });
      const payload = await response.json();

      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error?.message || "Failed to load events");
      }

      setEvents(payload.data.items || []);
    } catch (err) {
      setError(err.message || "Failed to load events");
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin) return;

    try {
      setAdminLoading(true);
      setAdminError("");

      const [eventsRes, analyticsRes] = await Promise.all([
        fetch(adminEventsUrl, { cache: "no-store" }),
        fetch("/api/admin/analytics?days=30&flaggedLimit=5", { cache: "no-store" }),
      ]);

      const eventsPayload = await eventsRes.json();
      const analyticsPayload = await analyticsRes.json();

      if (!eventsRes.ok || !eventsPayload?.ok) {
        throw new Error(eventsPayload?.error?.message || "Failed to load moderation data");
      }

      if (!analyticsRes.ok || !analyticsPayload?.ok) {
        throw new Error(analyticsPayload?.error?.message || "Failed to load analytics");
      }

      setAdminEvents(eventsPayload.data.items || []);
      setAnalytics(analyticsPayload.data || null);
    } catch (err) {
      setAdminError(err.message || "Failed to load admin data");
      setAdminEvents([]);
      setAnalytics(null);
    } finally {
      setAdminLoading(false);
    }
  }, [adminEventsUrl, isAdmin]);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const summary = useMemo(() => {
    const result = { pending: 0, approved: 0, rejected: 0 };
    events.forEach((event) => {
      if (result[event.status] !== undefined) {
        result[event.status] += 1;
      }
    });
    return result;
  }, [events]);

  async function handleDelete(eventId) {
    try {
      setDeletingId(eventId);
      setError("");

      const response = await fetch(`/api/events/${eventId}`, {
        method: "DELETE",
      });

      const payload = await response.json();
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error?.message || "Delete failed");
      }

      setEvents((prev) => prev.filter((item) => item.id !== eventId));
      toast.success("Event deleted.");
      return true;
    } catch (err) {
      const message = err.message || "Delete failed";
      setError(message);
      toast.error(message);
      return false;
    } finally {
      setDeletingId("");
    }
  }

  async function handleAdminStatusUpdate(eventId, nextStatus, reason = "") {
    try {
      setAdminActionLoadingId(eventId);
      setAdminError("");

      const response = await fetch(`/api/admin/events/${eventId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          nextStatus === "rejected"
            ? { status: "rejected", reason: reason.trim() }
            : { status: "approved" },
        ),
      });

      const payload = await response.json();
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error?.message || "Status update failed");
      }

      await loadAdminData();
      await loadEvents();
      toast.success(
        nextStatus === "approved" ? "Event approved successfully." : "Event rejected successfully.",
      );
      return true;
    } catch (err) {
      const message = err.message || "Status update failed";
      setAdminError(message);
      toast.error(message);
      return false;
    } finally {
      setAdminActionLoadingId("");
    }
  }

  async function handleAdminDelete(eventId) {
    try {
      setAdminActionLoadingId(eventId);
      setAdminError("");

      const response = await fetch(`/api/events/${eventId}`, { method: "DELETE" });
      const payload = await response.json();

      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error?.message || "Delete failed");
      }

      await loadAdminData();
      await loadEvents();
      toast.success("Event deleted.");
      return true;
    } catch (err) {
      const message = err.message || "Delete failed";
      setAdminError(message);
      toast.error(message);
      return false;
    } finally {
      setAdminActionLoadingId("");
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      await signOut({ callbackUrl: "/login" });
    } catch {
      toast.error("Logout failed. Please try again.");
      router.push("/login");
      router.refresh();
    }
  }

  function openDeleteDialog(mode, eventId) {
    setDeleteDialog({
      open: true,
      eventId,
      mode,
    });
  }

  function closeDeleteDialog() {
    if (deletingId || adminActionLoadingId) return;

    setDeleteDialog({
      open: false,
      eventId: "",
      mode: "my",
    });
  }

  async function confirmDeleteDialog() {
    if (!deleteDialog.eventId) return;

    const ok =
      deleteDialog.mode === "admin"
        ? await handleAdminDelete(deleteDialog.eventId)
        : await handleDelete(deleteDialog.eventId);

    if (ok) {
      closeDeleteDialog();
    }
  }

  function openRejectDialog(eventId) {
    setRejectDialog({
      open: true,
      eventId,
      reason: "",
      error: "",
    });
  }

  function closeRejectDialog() {
    if (adminActionLoadingId) return;

    setRejectDialog({
      open: false,
      eventId: "",
      reason: "",
      error: "",
    });
  }

  async function confirmRejectDialog() {
    const reason = rejectDialog.reason.trim();
    if (!reason) {
      setRejectDialog((prev) => ({ ...prev, error: "Rejection reason is required." }));
      return;
    }

    const ok = await handleAdminStatusUpdate(rejectDialog.eventId, "rejected", reason);
    if (ok) {
      closeRejectDialog();
    }
  }

  const deleteBusy =
    deleteDialog.mode === "admin"
      ? adminActionLoadingId === deleteDialog.eventId
      : deletingId === deleteDialog.eventId;
  const rejectBusy = adminActionLoadingId === rejectDialog.eventId;
  const profilePhoto =
    currentUser?.image ||
    currentUser?.avatar ||
    currentUser?.avatarUrl ||
    currentUser?.picture ||
    "";
  const profileInitial = currentUser?.name?.trim()?.charAt(0)?.toUpperCase() || "U";

  return (
    <Container
      maxWidth="lg"
      sx={{
        py: { xs: 2.25, md: 4 },
      }}
    >
      <Stack spacing={2.5}>
        <Card sx={{ ...PANEL_CARD_SX, overflow: "hidden" }}>
          <Box
            sx={{
              height: { xs: 92, md: 130 },
              background:
                "linear-gradient(135deg, rgba(15,118,110,0.98) 0%, rgba(13,148,136,0.96) 60%, rgba(45,212,191,0.88) 100%)",
            }}
          />
          <CardContent sx={{ px: { xs: 2, md: 2.5 }, pb: 2.2, pt: 0 }}>
            <Stack spacing={1.6}>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                justifyContent="space-between"
                alignItems={{ xs: "flex-start", sm: "flex-end" }}
                gap={1.4}
                sx={{ mt: -4.5 }}
              >
                <Stack direction="row" spacing={1.2} alignItems="center">
                  <Avatar
                    src={profilePhoto || undefined}
                    sx={{
                      width: { xs: 56, md: 68 },
                      height: { xs: 56, md: 68 },
                      border: "3px solid #fff",
                      boxShadow: "0 8px 20px rgba(15,23,42,0.16)",
                    }}
                  >
                    {!profilePhoto ? profileInitial : null}
                  </Avatar>
                  <Box>
                    <Typography variant="h5" sx={{ fontWeight: 700, lineHeight: 1.1 }}>
                      {currentUser?.name || "Dashboard"}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {isAdmin ? "Admin Dashboard" : "User Dashboard"}
                    </Typography>
                  </Box>
                </Stack>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1}
                  sx={{ width: { xs: "100%", sm: "auto" } }}
                >
                  <Button
                    component={Link}
                    href="/events/new"
                    variant="contained"
                    startIcon={<EventAvailableRoundedIcon />}
                    sx={{
                      minHeight: 42,
                      borderRadius: 1.5,
                      minWidth: { xs: "100%", sm: 146 },
                      fontWeight: 700,
                    }}
                  >
                    Create Event
                  </Button>
                  <Button
                    variant="outlined"
                    color="error"
                    onClick={handleLogout}
                    sx={{
                      display: { xs: "inline-flex", md: "inline-flex" },
                      minHeight: 42,
                      borderRadius: 1.5,
                      minWidth: { xs: "100%", sm: 104 },
                    }}
                  >
                    Logout
                  </Button>
                </Stack>
              </Stack>

              <Stack direction="row" spacing={1} alignItems="center">
                {isAdmin ? (
                  <AdminPanelSettingsRoundedIcon color="primary" />
                ) : (
                  <DashboardRoundedIcon color="primary" />
                )}
                <Typography variant="body1" sx={{ fontWeight: 600 }}>
                  {isAdmin
                    ? "Moderate reports, approve events, and monitor trends."
                    : "Track your events and manage updates quickly."}
                </Typography>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        {isAdmin ? (
          <Alert
            icon={<InsightsRoundedIcon fontSize="inherit" />}
            severity="info"
            sx={{
              borderRadius: 2,
              border: "1px solid rgba(59,130,246,0.25)",
              backgroundColor: "rgba(239,246,255,0.8)",
            }}
          >
            You are in admin mode. Review moderation queue and platform analytics below.
          </Alert>
        ) : null}

        {isAdmin && analytics ? (
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <HorizontalBarList
                title="Events by Division"
                items={analytics.eventsPerDivision}
                labelKey="division"
                gradientId="divisionBars"
                fromColor="#14b8a6"
                toColor="#0f766e"
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <HorizontalBarList
                title="Events by District"
                items={analytics.eventsPerDistrict}
                labelKey="district"
                gradientId="districtBars"
                fromColor="#38bdf8"
                toColor="#1d4ed8"
              />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TrendBars items={analytics.dailyPostingTrend} />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <FlaggedEventsChart items={analytics.mostFlaggedEvents} />
            </Grid>
          </Grid>
        ) : null}

        {isAdmin ? (
          <Card sx={PANEL_CARD_SX}>
            <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>
              <Stack spacing={1.75}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <InsightsRoundedIcon color="primary" />
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    Admin Moderation
                  </Typography>
                </Stack>
                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 12, md: 2 }}>
                    <TextField
                      select
                      label="Status"
                      value={adminStatusFilter}
                      onChange={(event) => setAdminStatusFilter(event.target.value)}
                      fullWidth
                      sx={FIELD_SX}
                    >
                      {ADMIN_STATUS_OPTIONS.map((option) => (
                        <MenuItem key={option.value} value={option.value}>
                          {option.label}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12, md: 2 }}>
                    <TextField
                      select
                      label="Division"
                      value={adminDivisionFilter}
                      onChange={(event) => {
                        setAdminDivisionFilter(event.target.value);
                        setAdminDistrictFilter("");
                        setAdminUpazilaFilter("");
                        setAdminAreaFilter("");
                      }}
                      fullWidth
                      sx={FIELD_SX}
                    >
                      <MenuItem value="">All</MenuItem>
                      {divisions.map((item) => (
                        <MenuItem key={item} value={item}>
                          {item}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12, md: 2 }}>
                    <TextField
                      select
                      label="District"
                      value={adminDistrictFilter}
                      onChange={(event) => {
                        setAdminDistrictFilter(event.target.value);
                        setAdminUpazilaFilter("");
                        setAdminAreaFilter("");
                      }}
                      disabled={!adminDivisionFilter}
                      fullWidth
                      sx={FIELD_SX}
                    >
                      <MenuItem value="">All</MenuItem>
                      {districts.map((item) => (
                        <MenuItem key={item} value={item}>
                          {item}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12, md: 2 }}>
                    <TextField
                      select
                      label="Upazila"
                      value={adminUpazilaFilter}
                      onChange={(event) => {
                        setAdminUpazilaFilter(event.target.value);
                        setAdminAreaFilter("");
                      }}
                      disabled={!adminDistrictFilter}
                      fullWidth
                      sx={FIELD_SX}
                    >
                      <MenuItem value="">All</MenuItem>
                      {upazilas.map((item) => (
                        <MenuItem key={item} value={item}>
                          {item}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12, md: 2 }}>
                    <TextField
                      select
                      label="Area"
                      value={adminAreaFilter}
                      onChange={(event) => setAdminAreaFilter(event.target.value)}
                      disabled={!adminUpazilaFilter}
                      fullWidth
                      sx={FIELD_SX}
                    >
                      <MenuItem value="">All</MenuItem>
                      {areas.map((item) => (
                        <MenuItem key={item} value={item}>
                          {item}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  <Grid size={{ xs: 12, md: 1 }}>
                    <TextField
                      label="From"
                      type="date"
                      value={adminDateFrom}
                      onChange={(event) => setAdminDateFrom(event.target.value)}
                      InputLabelProps={{ shrink: true }}
                      fullWidth
                      sx={FIELD_SX}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 1 }}>
                    <TextField
                      label="To"
                      type="date"
                      value={adminDateTo}
                      onChange={(event) => setAdminDateTo(event.target.value)}
                      InputLabelProps={{ shrink: true }}
                      fullWidth
                      sx={FIELD_SX}
                    />
                  </Grid>
                </Grid>
                <Box>
                  <Button
                    variant="outlined"
                    size="small"
                    sx={{ borderRadius: 2 }}
                    onClick={() => {
                      setAdminStatusFilter("pending");
                      setAdminDivisionFilter("");
                      setAdminDistrictFilter("");
                      setAdminUpazilaFilter("");
                      setAdminAreaFilter("");
                      setAdminDateFrom("");
                      setAdminDateTo("");
                    }}
                  >
                    Reset Moderation Filters
                  </Button>
                </Box>

                {adminError ? <Alert severity="error">{adminError}</Alert> : null}

                {adminLoading ? (
                  <Box sx={{ display: "grid", placeItems: "center", minHeight: 120 }}>
                    <CircularProgress size={24} />
                  </Box>
                ) : null}

                {!adminLoading && adminEvents.length === 0 ? (
                  <Alert severity="info">No moderation events found.</Alert>
                ) : null}

                {!adminLoading && adminEvents.length > 0 ? (
                  <Grid container spacing={2}>
                    {adminEvents.map((event) => {
                      const isBusy = adminActionLoadingId === event.id;

                      return (
                        <Grid key={event.id} size={{ xs: 12, md: 6 }}>
                          <Card
                            variant="outlined"
                            sx={{
                              borderRadius: 2,
                              borderColor: "rgba(15, 23, 42, 0.1)",
                              background:
                                "linear-gradient(180deg, rgba(255,255,255,1) 0%, rgba(248,250,252,0.9) 100%)",
                            }}
                          >
                            <CardContent sx={{ p: 2 }}>
                              <Stack spacing={1.2}>
                                <Box
                                  display="flex"
                                  justifyContent="space-between"
                                  alignItems="flex-start"
                                  gap={1}
                                >
                                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                                    {event.title}
                                  </Typography>
                                  <Chip
                                    size="small"
                                    label={event.status}
                                    color={statusColor(event.status)}
                                  />
                                </Box>
                                <Typography variant="body2" color="text.secondary">
                                  {event.area}, {event.upazila}, {event.district}, {event.division}
                                </Typography>
                                <Box display="flex" gap={1} flexWrap="wrap" pt={0.5}>
                                  <Button
                                    component={Link}
                                    href={`/events/${event.id}`}
                                    variant="outlined"
                                    size="small"
                                    sx={{ borderRadius: 2 }}
                                  >
                                    View
                                  </Button>
                                  <Button
                                    variant="contained"
                                    color="success"
                                    size="small"
                                    disabled={isBusy || event.status === "approved"}
                                    onClick={() => handleAdminStatusUpdate(event.id, "approved")}
                                    sx={{ borderRadius: 2 }}
                                  >
                                    Approve
                                  </Button>
                                  <Button
                                    variant="outlined"
                                    color="error"
                                    size="small"
                                    disabled={isBusy || event.status === "rejected"}
                                    onClick={() => openRejectDialog(event.id)}
                                    sx={{ borderRadius: 2 }}
                                  >
                                    Reject
                                  </Button>
                                  <Button
                                    variant="outlined"
                                    color="error"
                                    size="small"
                                    disabled={isBusy}
                                    onClick={() => openDeleteDialog("admin", event.id)}
                                    sx={{ borderRadius: 2 }}
                                  >
                                    Delete
                                  </Button>
                                </Box>
                              </Stack>
                            </CardContent>
                          </Card>
                        </Grid>
                      );
                    })}
                  </Grid>
                ) : null}
              </Stack>
            </CardContent>
          </Card>
        ) : null}

        <Stack direction="row" spacing={1} alignItems="center">
          <DashboardRoundedIcon color="primary" />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            My Events
          </Typography>
        </Stack>

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Card sx={PANEL_CARD_SX}>
              <CardContent sx={{ p: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Pending
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 700 }}>
                      {summary.pending}
                    </Typography>
                  </Box>
                  <PendingActionsRoundedIcon color="warning" />
                </Stack>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Card sx={PANEL_CARD_SX}>
              <CardContent sx={{ p: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Approved
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 700 }}>
                      {summary.approved}
                    </Typography>
                  </Box>
                  <CheckCircleRoundedIcon color="success" />
                </Stack>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <Card sx={PANEL_CARD_SX}>
              <CardContent sx={{ p: 2 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      Rejected
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 700 }}>
                      {summary.rejected}
                    </Typography>
                  </Box>
                  <CancelRoundedIcon color="error" />
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Card sx={PANEL_CARD_SX}>
          <CardContent sx={{ p: { xs: 2, md: 2.25 } }}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.2} alignItems="center">
              <TextField
                select
                label="Filter by status"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                sx={{ minWidth: { xs: "100%", sm: 240 }, ...FIELD_SX }}
              >
                {STATUS_OPTIONS.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
              <Button
                variant="outlined"
                onClick={() => setStatusFilter("")}
                sx={{ borderRadius: 2, minWidth: { xs: "100%", sm: "auto" } }}
              >
                Reset Filter
              </Button>
            </Stack>
          </CardContent>
        </Card>

        {error ? <Alert severity="error">{error}</Alert> : null}

        {loading ? (
          <Box sx={{ display: "grid", placeItems: "center", minHeight: 220 }}>
            <CircularProgress />
          </Box>
        ) : null}

        {!loading && events.length === 0 ? (
          <Alert severity="info">No events found for the selected status.</Alert>
        ) : null}

        {!loading && events.length > 0 ? (
          <Grid container spacing={2}>
            {events.map((event) => {
              const expired = isExpired(event.endTime);
              const canDelete = !expired;
              const isDeleting = deletingId === event.id;

              return (
                <Grid key={event.id} size={{ xs: 12, md: 6 }}>
                  <Card sx={PANEL_CARD_SX}>
                    <CardContent sx={{ p: 2.2 }}>
                      <Stack spacing={1.4}>
                        <Box
                          display="flex"
                          justifyContent="space-between"
                          alignItems="flex-start"
                          gap={1}
                        >
                          <Typography variant="h6" sx={{ fontWeight: 700 }}>
                            {event.title}
                          </Typography>
                          <Chip
                            size="small"
                            label={event.status}
                            color={statusColor(event.status)}
                          />
                        </Box>

                        <Typography variant="body2" color="text.secondary">
                          {event.area}, {event.upazila}, {event.district}, {event.division}
                        </Typography>

                        <Typography variant="body2">
                          <strong>Start:</strong> {formatDateTime(event.startTime)}
                        </Typography>
                        <Typography variant="body2">
                          <strong>End:</strong> {formatDateTime(event.endTime)}
                        </Typography>

                        {event.moderationReason ? (
                          <Alert severity="warning">{event.moderationReason}</Alert>
                        ) : null}

                        {expired ? (
                          <Alert severity="info">
                            Event ended. Edit/Delete is disabled by rule.
                          </Alert>
                        ) : null}

                        <Box display="flex" gap={1} flexWrap="wrap" pt={0.25}>
                          <Button
                            component={Link}
                            href={`/events/${event.id}`}
                            variant="outlined"
                            size="small"
                            sx={{ borderRadius: 2 }}
                          >
                            View
                          </Button>
                          <Button
                            component={Link}
                            href={`/events/${event.id}/edit`}
                            variant="outlined"
                            size="small"
                            disabled={expired}
                            sx={{ borderRadius: 2 }}
                          >
                            Edit
                          </Button>
                          <Button
                            variant="outlined"
                            size="small"
                            color="error"
                            disabled={!canDelete || isDeleting}
                            onClick={() => openDeleteDialog("my", event.id)}
                            sx={{ borderRadius: 2 }}
                          >
                            {isDeleting ? "Deleting..." : "Delete"}
                          </Button>
                        </Box>
                      </Stack>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        ) : null}
      </Stack>

      <Dialog open={deleteDialog.open} onClose={closeDeleteDialog} fullWidth maxWidth="xs">
        <DialogTitle>
          {deleteDialog.mode === "admin" ? "Delete Event Permanently?" : "Delete Event?"}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            {deleteDialog.mode === "admin"
              ? "This action will remove the event and related votes. This cannot be undone."
              : "This event will be removed from your dashboard. This action cannot be undone."}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeDeleteDialog} disabled={deleteBusy}>
            Cancel
          </Button>
          <Button
            onClick={confirmDeleteDialog}
            color="error"
            variant="contained"
            disabled={deleteBusy}
          >
            {deleteBusy ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={rejectDialog.open} onClose={closeRejectDialog} fullWidth maxWidth="sm">
        <DialogTitle>Reject Event</DialogTitle>
        <DialogContent>
          <Stack spacing={1.5} sx={{ pt: 0.5 }}>
            <Typography variant="body2" color="text.secondary">
              Add a clear reason so the event creator understands why this was rejected.
            </Typography>
            <TextField
              label="Rejection reason"
              placeholder="Write rejection reason"
              value={rejectDialog.reason}
              onChange={(event) =>
                setRejectDialog((prev) => ({
                  ...prev,
                  reason: event.target.value,
                  error: "",
                }))
              }
              fullWidth
              multiline
              minRows={3}
              error={Boolean(rejectDialog.error)}
              helperText={rejectDialog.error || "Required"}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeRejectDialog} disabled={rejectBusy}>
            Cancel
          </Button>
          <Button
            onClick={confirmRejectDialog}
            color="error"
            variant="contained"
            disabled={rejectBusy}
          >
            {rejectBusy ? "Rejecting..." : "Reject Event"}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
