"use client";

import { useState } from "react";
import { Alert, Button, Card, CardContent, Chip, Stack, Typography } from "@mui/material";
import { useToast } from "@/components/providers/ToastProvider";

export default function VotePanel({
  eventId,
  initialVotes = { trueCount: 0, fakeCount: 0 },
  initialMyVote = null,
  disabled = false,
  onVoted,
}) {
  const toast = useToast();
  const [votes, setVotes] = useState(initialVotes);
  const [myVote, setMyVote] = useState(initialMyVote);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submitVote(value) {
    const previousVote = myVote;

    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/votes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ eventId, value }),
      });

      const payload = await response.json();
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error?.message || "Vote failed");
      }

      setMyVote(payload.data.myVote ?? null);
      setVotes(payload.data.votes || { trueCount: 0, fakeCount: 0 });

      if (!payload.data.myVote) {
        toast.info("Reaction removed.");
      } else if (previousVote && previousVote !== payload.data.myVote) {
        toast.success("Reaction updated.");
      } else {
        toast.success(`Marked as ${payload.data.myVote}.`);
      }

      if (typeof onVoted === "function") {
        onVoted(payload.data);
      }
    } catch (err) {
      const message = err.message || "Vote failed";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardContent>
        <Stack spacing={1.5}>
          <Typography variant="h6">Community Vote</Typography>

          <Stack direction="row" spacing={1}>
            <Chip label={`True: ${votes.trueCount ?? 0}`} color="success" variant="outlined" />
            <Chip label={`Fake: ${votes.fakeCount ?? 0}`} color="error" variant="outlined" />
          </Stack>

          {myVote ? (
            <Typography variant="body2" color="text.secondary">
              Your vote: {myVote}
            </Typography>
          ) : null}

          {error ? <Alert severity="error">{error}</Alert> : null}

          <Stack direction="row" spacing={1}>
            <Button
              variant={myVote === "true" ? "contained" : "outlined"}
              color="success"
              disabled={loading || disabled}
              onClick={() => submitVote("true")}
            >
              Mark True
            </Button>
            <Button
              variant={myVote === "fake" ? "contained" : "outlined"}
              color="error"
              disabled={loading || disabled}
              onClick={() => submitVote("fake")}
            >
              Mark Fake
            </Button>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
