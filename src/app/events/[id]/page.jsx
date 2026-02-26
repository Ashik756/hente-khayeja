"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Alert,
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
  Divider,
  Grid,
  Stack,
  Typography,
} from "@mui/material";
import VotePanel from "@/components/events/VotePanel";
import { buildEventJsonLd, toJsonLdScript } from "@/lib/seo/jsonld";
import { useToast } from "@/components/providers/ToastProvider";

const EventMap = dynamic(() => import("@/components/map/EventMap"), {
  ssr: false,
  loading: () => (
    <Box sx={{ display: "grid", placeItems: "center", minHeight: 280 }}>
      <CircularProgress size={24} />
    </Box>
  ),
});

function formatDateTime(value) {
  if (!value) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "N/A";
  return date.toLocaleString();
}

function statusColor(status) {
  if (status === "approved") return "success";
  if (status === "rejected") return "error";
  return "warning";
}

export default function EventDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const toast = useToast();
  const eventId = params?.id;

  const [event, setEvent] = useState(null);
  const [votes, setVotes] = useState({ trueCount: 0, fakeCount: 0 });
  const [myVote, setMyVote] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const appBaseUrl = process.env.NEXT_PUBLIC_APP_URL || "";

  useEffect(() => {
    let active = true;

    async function loadEvent() {
      if (!eventId) return;

      try {
        setLoading(true);
        setError("");

        const response = await fetch(`/api/events/${eventId}`, { cache: "no-store" });
        const payload = await response.json();

        if (!response.ok || !payload?.ok) {
          throw new Error(payload?.error?.message || "Failed to load event");
        }

        if (!active) return;

        setEvent(payload.data.event || null);
        setVotes(payload.data.votes || { trueCount: 0, fakeCount: 0 });
        setMyVote(payload.data.myVote || null);

        const meRes = await fetch("/api/auth/me", { cache: "no-store" });
        if (meRes.ok) {
          const mePayload = await meRes.json();
          if (mePayload?.ok) {
            setCurrentUser(mePayload.data.user || null);
          }
        } else {
          setCurrentUser(null);
        }
      } catch (err) {
        if (!active) return;
        setError(err.message || "Failed to load event");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadEvent();

    return () => {
      active = false;
    };
  }, [eventId]);

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Box sx={{ display: "grid", placeItems: "center", minHeight: 220 }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  if (error || !event) {
    return (
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Alert severity="error">{error || "Event not found"}</Alert>
      </Container>
    );
  }

  const eventJsonLd = buildEventJsonLd(event, appBaseUrl);
  const expired = new Date(event.endTime).getTime() <= Date.now();
  const votingClosed = event.status !== "approved" || expired;
  const isOwner = currentUser?.id && currentUser.id === event.createdBy;
  const isAdmin = currentUser?.role === "admin";
  const canEdit = Boolean(isAdmin || (isOwner && !expired));
  const canDelete = Boolean(isAdmin || (isOwner && !expired));

  async function handleDelete() {
    try {
      setDeleting(true);
      setActionError("");

      const response = await fetch(`/api/events/${eventId}`, { method: "DELETE" });
      const payload = await response.json();

      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error?.message || "Delete failed");
      }

      toast.success("Event deleted.");
      setDeleteDialogOpen(false);
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      const message = err.message || "Delete failed";
      setActionError(message);
      toast.error(message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      {eventJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: toJsonLdScript(eventJsonLd) }}
        />
      ) : null}

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack spacing={2.5}>
          <Box display="flex" justifyContent="space-between" alignItems="flex-start" gap={2}>
            <Box>
              <Typography variant="h4">{event.title}</Typography>
              <Typography color="text.secondary">{event.category}</Typography>
            </Box>
            <Stack spacing={1} alignItems="flex-end">
              <Chip label={event.status} color={statusColor(event.status)} />
              {canEdit || canDelete ? (
                <Box display="flex" gap={1}>
                  {canEdit ? (
                    <Button
                      component={Link}
                      href={`/events/${event.id}/edit`}
                      variant="outlined"
                      size="small"
                    >
                      Edit
                    </Button>
                  ) : null}
                  {canDelete ? (
                    <Button
                      variant="outlined"
                      size="small"
                      color="error"
                      disabled={deleting}
                      onClick={() => setDeleteDialogOpen(true)}
                    >
                      {deleting ? "Deleting..." : "Delete"}
                    </Button>
                  ) : null}
                </Box>
              ) : null}
            </Stack>
          </Box>

          {actionError ? <Alert severity="error">{actionError}</Alert> : null}

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 8 }}>
              <Card>
                <CardContent>
                  <Stack spacing={1.25}>
                    <Typography variant="h6">Event Information</Typography>
                    <Divider />
                    <Typography>
                      <strong>Division:</strong> {event.division}
                    </Typography>
                    <Typography>
                      <strong>District:</strong> {event.district}
                    </Typography>
                    <Typography>
                      <strong>Upazila:</strong> {event.upazila}
                    </Typography>
                    <Typography>
                      <strong>Area:</strong> {event.area}
                    </Typography>
                    <Typography>
                      <strong>Mosque:</strong> {event.mosqueName}
                    </Typography>
                    <Typography>
                      <strong>Address:</strong> {event.fullAddress}
                    </Typography>
                    <Typography>
                      <strong>Start:</strong> {formatDateTime(event.startTime)}
                    </Typography>
                    <Typography>
                      <strong>End:</strong> {formatDateTime(event.endTime)}
                    </Typography>
                    <Typography>
                      <strong>Items:</strong> {(event.items || []).join(", ")}
                    </Typography>
                    {event.moderationReason ? (
                      <Typography color="error">
                        <strong>Moderation note:</strong> {event.moderationReason}
                      </Typography>
                    ) : null}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, md: 4 }}>
              <Stack spacing={2}>
                <VotePanel
                  eventId={event.id}
                  initialVotes={votes}
                  initialMyVote={myVote}
                  disabled={votingClosed}
                  onVoted={(data) => {
                    setVotes(data.votes || { trueCount: 0, fakeCount: 0 });
                    setMyVote(data.myVote ?? null);
                  }}
                />
                {event.status !== "approved" ? (
                  <Alert severity="info">
                    Voting is enabled only when event status is approved.
                  </Alert>
                ) : expired ? (
                  <Alert severity="info">Voting closed. This event has already ended.</Alert>
                ) : null}
              </Stack>
            </Grid>
          </Grid>

          <Card>
            <CardContent>
              <Stack spacing={1}>
                <Typography variant="h6">Map</Typography>
                <EventMap
                  lat={Number(event.geoLocation?.lat)}
                  lng={Number(event.geoLocation?.lng)}
                  title={event.title}
                  height={360}
                />
              </Stack>
            </CardContent>
          </Card>
        </Stack>
      </Container>

      <Dialog open={deleteDialogOpen} onClose={() => !deleting && setDeleteDialogOpen(false)}>
        <DialogTitle>Delete Event?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            This action will remove the event and all related votes permanently.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>
            Cancel
          </Button>
          <Button onClick={handleDelete} color="error" variant="contained" disabled={deleting}>
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
