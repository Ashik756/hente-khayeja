"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  Card,
  CardContent,
  Chip,
  Container,
  Stack,
  Typography,
} from "@mui/material";
import EventForm from "@/components/events/EventForm";
import { useToast } from "@/components/providers/ToastProvider";

export default function NewEventPage() {
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCreateEvent(payload) {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/events", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      if (!response.ok || !result?.ok) {
        throw new Error(result?.error?.message || "Failed to create event");
      }

      toast.success("Event submitted. Waiting for admin approval.");

      const eventId = result?.data?.event?.id;
      if (eventId) {
        setTimeout(() => {
          router.push(`/events/${eventId}`);
        }, 700);
      }
    } catch (err) {
      const message = err.message || "Failed to create event";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2.25, md: 4 } }}>
      <Stack spacing={2.25}>
        <Card
          sx={{
            border: "none",
            borderRadius: 2.5,
            color: "white",
            background:
              "linear-gradient(135deg, rgba(15,118,110,0.98) 0%, rgba(13,148,136,0.96) 62%, rgba(45,212,191,0.9) 100%)",
            boxShadow: "0 18px 34px rgba(15, 118, 110, 0.26)",
          }}
        >
          <CardContent sx={{ px: { xs: 2, md: 3 }, py: { xs: 2.2, md: 2.8 } }}>
            <Stack spacing={0.9}>
              <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: "-0.02em" }}>
                Create Event
              </Typography>
              <Typography sx={{ color: "rgba(236, 253, 245, 0.93)", maxWidth: 760 }}>
                Submit complete event information. Events go to moderation and appear publicly
                after admin approval.
              </Typography>
              <Box display="flex" gap={0.9} flexWrap="wrap" pt={0.25}>
                <Chip
                  size="small"
                  label="Required Fields"
                  sx={{ bgcolor: "rgba(255,255,255,0.2)", color: "white" }}
                />
                <Chip
                  size="small"
                  label="Location Verified"
                  sx={{ bgcolor: "rgba(255,255,255,0.2)", color: "white" }}
                />
                <Chip
                  size="small"
                  label="Pending Approval"
                  sx={{ bgcolor: "rgba(255,255,255,0.2)", color: "white" }}
                />
              </Box>
            </Stack>
          </CardContent>
        </Card>

        <Card
          sx={{
            borderRadius: 2.5,
            border: "1px solid rgba(15, 23, 42, 0.08)",
            background: "linear-gradient(180deg, #ffffff 0%, #f8fbff 100%)",
          }}
        >
          <CardContent sx={{ p: { xs: 1.75, md: 2 } }}>
            <Stack spacing={1}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                Submission Checklist
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Fill exact location fields, choose food items, set valid start/end time, and select
                a map point before submitting.
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Tip: Use current location for faster pin placement. If permission is denied, tap on
                the map manually.
              </Typography>
            </Stack>
          </CardContent>
        </Card>

        <EventForm
          onSubmit={handleCreateEvent}
          submitLabel="Submit Event"
          loading={loading}
          formError={error}
        />
      </Stack>
    </Container>
  );
}
