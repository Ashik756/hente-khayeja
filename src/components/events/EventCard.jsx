"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import ThumbUpAltOutlinedIcon from "@mui/icons-material/ThumbUpAltOutlined";
import GppBadOutlinedIcon from "@mui/icons-material/GppBadOutlined";
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  Typography,
} from "@mui/material";
import { useToast } from "@/components/providers/ToastProvider";

function formatDateRange(startTime, endTime) {
  try {
    const start = new Date(startTime);
    const end = new Date(endTime);

    return `${start.toLocaleString()} - ${end.toLocaleString()}`;
  } catch {
    return "Time unavailable";
  }
}

function buildLocation(event) {
  return [event.area, event.upazila, event.district, event.division].filter(Boolean).join(", ");
}

function formatPostedAt(createdAt) {
  try {
    const date = new Date(createdAt);
    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleString();
  } catch {
    return "";
  }
}

function getStatusColor(status) {
  if (status === "approved") return "success";
  if (status === "rejected") return "error";
  return "warning";
}

export default function EventCard({ event }) {
  const router = useRouter();
  const toast = useToast();
  const location = buildLocation(event);
  const timeText = formatDateRange(event.startTime, event.endTime);
  const itemsPreview = Array.isArray(event.items) ? event.items.slice(0, 3) : [];
  const extraItems = Array.isArray(event.items) && event.items.length > 3 ? event.items.length - 3 : 0;
  const defaultTrueCount = event?.votes?.trueCount ?? 0;
  const defaultFakeCount = event?.votes?.fakeCount ?? 0;
  const postedAtText = formatPostedAt(event.createdAt);
  const posterName =
    event?.createdByUser?.name ||
    event?.createdByName ||
    event?.creatorName ||
    event?.postedByName ||
    event?.user?.name ||
    "Community Member";
  const posterImage =
    event?.createdByUser?.image ||
    event?.createdByImage || event?.creatorImage || event?.postedByImage || event?.user?.image;
  const posterInitial = posterName.trim().charAt(0).toUpperCase() || "U";
  const [votes, setVotes] = useState({
    trueCount: defaultTrueCount,
    fakeCount: defaultFakeCount,
  });
  const [myVote, setMyVote] = useState(event?.myVote ?? null);
  const [votingValue, setVotingValue] = useState("");
  const [voteError, setVoteError] = useState("");
  const hasEnded = new Date(event?.endTime).getTime() <= Date.now();
  const votingEnabled = event?.status === "approved" && !hasEnded;

  useEffect(() => {
    setVotes({
      trueCount: defaultTrueCount,
      fakeCount: defaultFakeCount,
    });
  }, [event.id, defaultTrueCount, defaultFakeCount]);

  useEffect(() => {
    setMyVote(event?.myVote ?? null);
  }, [event.id, event?.myVote]);

  async function handleVote(value) {
    const previousVote = myVote;

    try {
      setVotingValue(value);
      setVoteError("");

      const response = await fetch("/api/votes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ eventId: event.id, value }),
      });

      if (response.status === 401) {
        router.push(`/login?next=/events/${event.id}`);
        return;
      }

      const payload = await response.json();
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error?.message || "Vote failed");
      }

      setVotes(payload.data.votes || { trueCount: 0, fakeCount: 0 });
      setMyVote(payload.data.myVote ?? null);

      if (!payload.data.myVote) {
        toast.info("Reaction removed.");
      } else if (previousVote && previousVote !== payload.data.myVote) {
        toast.success("Reaction updated.");
      } else {
        toast.success(`Marked as ${payload.data.myVote}.`);
      }
    } catch (error) {
      const message = error.message || "Vote failed";
      setVoteError(message);
      toast.error(message);
    } finally {
      setVotingValue("");
    }
  }

  return (
    <Card
      sx={{
        borderRadius: 1.5,
        overflow: "hidden",
        border: "1px solid",
        borderColor: "rgba(15, 23, 42, 0.12)",
        boxShadow: "0 10px 24px rgba(15, 23, 42, 0.08)",
        background: "linear-gradient(180deg, #FFFFFF 0%, #FBFDFF 100%)",
      }}
    >
      <CardContent sx={{ p: 2.25 }}>
        <Stack spacing={2}>
          <Box display="flex" justifyContent="space-between" alignItems="flex-start" gap={1}>
            <Box display="flex" alignItems="center" gap={1.25}>
              <Avatar src={posterImage || undefined} sx={{ width: 42, height: 42 }}>
                {!posterImage ? posterInitial : null}
              </Avatar>
              <Box>
                <Typography variant="body1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                  {posterName}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {postedAtText || "Posted event"}
                </Typography>
              </Box>
            </Box>
            {event.status ? (
              <Chip size="small" label={event.status} color={getStatusColor(event.status)} />
            ) : null}
          </Box>

          <Typography variant="h6" component="h2" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
            {event.title}
          </Typography>

          <Stack spacing={0.85}>
            <Box display="flex" alignItems="center" gap={0.75} color="text.secondary">
              <PlaceOutlinedIcon sx={{ fontSize: 18 }} />
              <Typography variant="body2">{location || "Location unavailable"}</Typography>
            </Box>
            <Box display="flex" alignItems="center" gap={0.75} color="text.secondary">
              <AccessTimeRoundedIcon sx={{ fontSize: 18 }} />
              <Typography variant="body2">{timeText}</Typography>
            </Box>
          </Stack>

          {itemsPreview.length > 0 ? (
            <Box display="flex" gap={0.75} flexWrap="wrap">
              {itemsPreview.map((item) => (
                <Chip key={item} size="small" label={item} variant="outlined" />
              ))}
              {extraItems > 0 ? <Chip size="small" label={`+${extraItems} more`} /> : null}
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Items: N/A
            </Typography>
          )}

          <Divider />

          <Box display="flex" justifyContent="space-between" alignItems="center" gap={1.25}>
            <Box display="flex" gap={1} flexWrap="wrap">
              <Chip
                size="small"
                label={`True ${votes.trueCount ?? 0}`}
                color="success"
                variant="outlined"
              />
              <Chip
                size="small"
                label={`Fake ${votes.fakeCount ?? 0}`}
                color="error"
                variant="outlined"
              />
            </Box>
            <Button component={Link} href={`/events/${event.id}`} variant="text" size="small">
              View details
            </Button>
          </Box>

          <Box display="grid" gridTemplateColumns="1fr 1fr" gap={1}>
            <Button
              startIcon={<ThumbUpAltOutlinedIcon />}
              variant={myVote === "true" ? "contained" : "outlined"}
              color="success"
              disabled={!votingEnabled || Boolean(votingValue)}
              onClick={() => handleVote("true")}
            >
              {votingValue === "true" ? "Voting..." : "True"}
            </Button>
            <Button
              startIcon={<GppBadOutlinedIcon />}
              variant={myVote === "fake" ? "contained" : "outlined"}
              color="error"
              disabled={!votingEnabled || Boolean(votingValue)}
              onClick={() => handleVote("fake")}
            >
              {votingValue === "fake" ? "Voting..." : "Fake"}
            </Button>
          </Box>

          {!votingEnabled ? (
            <Typography variant="caption" color="text.secondary">
              {event?.status !== "approved"
                ? "Voting is available after approval."
                : "Voting closed. Event time has ended."}
            </Typography>
          ) : null}

          {voteError ? (
            <Typography variant="caption" color="error.main">
              {voteError}
            </Typography>
          ) : null}
        </Stack>
      </CardContent>
    </Card>
  );
}
