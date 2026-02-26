"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Container,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import EventForm from "@/components/events/EventForm";
import { useToast } from "@/components/providers/ToastProvider";

export default function EditEventPage() {
  const params = useParams();
  const router = useRouter();
  const toast = useToast();
  const eventId = params?.id;

  const [initialValues, setInitialValues] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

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

        setInitialValues(payload.data.event || null);
      } catch (err) {
        if (!active) return;
        const message = err.message || "Failed to load event";
        setError(message);
        toast.error(message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadEvent();

    return () => {
      active = false;
    };
  }, [eventId, toast]);

  async function handleUpdate(payload) {
    try {
      setSaving(true);
      setError("");

      const response = await fetch(`/api/events/${eventId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      if (!response.ok || !result?.ok) {
        throw new Error(result?.error?.message || "Failed to update event");
      }

      toast.success("Event updated successfully.");
      setTimeout(() => {
        router.push(`/events/${eventId}`);
        router.refresh();
      }, 700);
    } catch (err) {
      const message = err.message || "Failed to update event";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Stack spacing={2}>
        <Box display="flex" justifyContent="space-between" alignItems="center" gap={1}>
          <Box>
            <Typography variant="h4">Edit Event</Typography>
            <Typography color="text.secondary">
              You can edit your own non-expired event. Admin can edit any event.
            </Typography>
          </Box>
          <Button component={Link} href={`/events/${eventId}`} variant="outlined">
            Back
          </Button>
        </Box>

        {error ? <Alert severity="error">{error}</Alert> : null}

        {loading ? (
          <Stack spacing={1}>
            <Skeleton variant="rounded" height={72} />
            <Skeleton variant="rounded" height={300} />
            <Skeleton variant="rounded" height={60} />
          </Stack>
        ) : null}

        {!loading && initialValues ? (
          <EventForm
            initialValues={initialValues}
            onSubmit={handleUpdate}
            submitLabel="Update Event"
            loading={saving}
            formError=""
          />
        ) : null}
      </Stack>
    </Container>
  );
}
