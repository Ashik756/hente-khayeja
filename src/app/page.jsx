"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Container,
  Grid,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import LocationFilters, { DEFAULT_FILTERS } from "@/components/common/LocationFilters";
import EventCard from "@/components/events/EventCard";

const PAGE_LIMIT = 12;
const SKELETON_CARD_COUNT = 6;

function buildEventsUrl(filters, page) {
  const params = new URLSearchParams();

  if (filters.division) params.set("division", filters.division);
  if (filters.district) params.set("district", filters.district);
  if (filters.upazila) params.set("upazila", filters.upazila);
  if (filters.area) params.set("area", filters.area);
  if (filters.q) params.set("q", filters.q);
  if (filters.sort) params.set("sort", filters.sort);

  params.set("page", String(page));
  params.set("limit", String(PAGE_LIMIT));

  return `/api/events?${params.toString()}`;
}

function EventCardSkeleton() {
  return (
    <Box
      sx={{
        border: "1px solid rgba(15, 23, 42, 0.12)",
        borderRadius: 1.5,
        p: 2,
        backgroundColor: "#fff",
      }}
    >
      <Stack spacing={1.25}>
        <Box display="flex" alignItems="center" gap={1.25}>
          <Skeleton variant="circular" width={42} height={42} />
          <Box flex={1}>
            <Skeleton variant="text" width="55%" />
            <Skeleton variant="text" width="36%" />
          </Box>
        </Box>
        <Skeleton variant="text" width="76%" height={34} />
        <Skeleton variant="text" width="92%" />
        <Skeleton variant="text" width="80%" />
        <Box display="flex" gap={1}>
          <Skeleton variant="rounded" width={72} height={26} />
          <Skeleton variant="rounded" width={72} height={26} />
          <Skeleton variant="rounded" width={72} height={26} />
        </Box>
        <Skeleton variant="rounded" width="100%" height={44} />
      </Stack>
    </Box>
  );
}

function FeedSkeleton({ count = SKELETON_CARD_COUNT }) {
  return (
    <Grid container spacing={2}>
      {Array.from({ length: count }).map((_, index) => (
        <Grid key={`skeleton-${index}`} size={{ xs: 12, sm: 6, lg: 4 }}>
          <EventCardSkeleton />
        </Grid>
      ))}
    </Grid>
  );
}

export default function Home() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(DEFAULT_FILTERS);
  const [events, setEvents] = useState([]);
  const [pagination, setPagination] = useState({
    page: 0,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");
  const sentinelRef = useRef(null);

  const fetchEvents = useCallback(async ({ pageToLoad, replace = false }) => {
    try {
      if (replace) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      setError("");

      const response = await fetch(buildEventsUrl(appliedFilters, pageToLoad), {
        cache: "no-store",
      });
      const payload = await response.json();

      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error?.message || "Failed to load events");
      }

      const nextItems = payload.data.items || [];
      const nextPagination = payload.data.pagination || {
        page: pageToLoad,
        total: 0,
        totalPages: 1,
      };

      setPagination(nextPagination);
      setHasMore(nextPagination.page < nextPagination.totalPages);

      setEvents((prev) => {
        if (replace) {
          return nextItems;
        }

        const unique = new Map(prev.map((item) => [item.id, item]));
        nextItems.forEach((item) => {
          unique.set(item.id, item);
        });
        return Array.from(unique.values());
      });
    } catch (err) {
      setError(err.message || "Failed to load events");
      if (replace) {
        setEvents([]);
        setPagination({ page: 0, total: 0, totalPages: 1 });
        setHasMore(false);
      }
    } finally {
      if (replace) {
        setLoading(false);
      } else {
        setLoadingMore(false);
      }
    }
  }, [appliedFilters]);

  useEffect(() => {
    setEvents([]);
    setPagination({ page: 0, total: 0, totalPages: 1 });
    setHasMore(true);
    fetchEvents({ pageToLoad: 1, replace: true });
  }, [appliedFilters, fetchEvents]);

  const loadNextPage = useCallback(() => {
    if (loading || loadingMore || !hasMore) {
      return;
    }

    const nextPage = (pagination.page || 0) + 1;
    fetchEvents({ pageToLoad: nextPage, replace: false });
  }, [fetchEvents, hasMore, loading, loadingMore, pagination.page]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || loading || loadingMore || !hasMore || error) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadNextPage();
        }
      },
      { rootMargin: "420px 0px" },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [error, hasMore, loadNextPage, loading, loadingMore]);

  function handleApply(nextFilters) {
    setAppliedFilters(nextFilters);
  }

  function handleReset() {
    setFilters(DEFAULT_FILTERS);
    setAppliedFilters(DEFAULT_FILTERS);
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2.25, md: 4 } }}>
      <Stack spacing={3}>
        <Box
          sx={{
            position: "relative",
            overflow: "hidden",
            borderRadius: 3,
            px: { xs: 2, md: 3 },
            py: { xs: 2.25, md: 3 },
            border: "1px solid rgba(15, 23, 42, 0.08)",
            background:
              "linear-gradient(135deg, rgba(15,118,110,0.96) 0%, rgba(13,148,136,0.94) 52%, rgba(45,212,191,0.9) 100%)",
            boxShadow: "0 14px 30px rgba(13, 148, 136, 0.24)",
            color: "#f8fafc",
          }}
        >
          <Box
            sx={{
              position: "absolute",
              width: 220,
              height: 220,
              borderRadius: "50%",
              background: "rgba(255,255,255,0.16)",
              filter: "blur(6px)",
              top: -120,
              right: -70,
              pointerEvents: "none",
            }}
          />
          <Box
            sx={{
              position: "absolute",
              width: 160,
              height: 160,
              borderRadius: "50%",
              background: "rgba(255,255,255,0.12)",
              filter: "blur(8px)",
              bottom: -90,
              left: -40,
              pointerEvents: "none",
            }}
          />

          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            gap={2}
            sx={{ position: "relative", zIndex: 1 }}
          >
            <Box>
              <Typography
                variant="overline"
                sx={{ letterSpacing: 1.2, fontWeight: 700, opacity: 0.92 }}
              >
                Community Event Feed
              </Typography>
              <Typography
                variant="h4"
                sx={{ fontSize: { xs: "1.9rem", md: "2.2rem" }, lineHeight: 1.08, fontWeight: 700 }}
              >
                Discover Events
              </Typography>
              <Typography sx={{ mt: 0.65, maxWidth: 540, color: "rgba(240, 253, 250, 0.92)" }}>
                Find verified iftar events by area, track community votes, and join nearby meals.
              </Typography>
            </Box>

            <Button
              component={Link}
              href="/events/new"
              variant="contained"
              sx={{
                borderRadius: 2.25,
                minHeight: 48,
                px: 2.5,
                flexShrink: 0,
                backgroundColor: "#ffffff",
                color: "#0f766e",
                fontWeight: 700,
                "&:hover": {
                  backgroundColor: "#f1f5f9",
                },
              }}
            >
              Create Event
            </Button>
          </Stack>
        </Box>

        <Box>
          <LocationFilters
            filters={filters}
            onChange={setFilters}
            onApply={handleApply}
            onReset={handleReset}
          />
        </Box>

        {loading ? <FeedSkeleton count={SKELETON_CARD_COUNT} /> : null}

        {!loading && error ? <Alert severity="error">{error}</Alert> : null}

        {!loading && !error && events.length === 0 ? (
          <Alert severity="info">
            No active events right now. Try changing filters or check back later.
          </Alert>
        ) : null}

        {!loading && !error && events.length > 0 ? (
          <>
            <Grid container spacing={2}>
              {events.map((event) => (
                <Grid key={event.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                  <EventCard event={event} />
                </Grid>
              ))}
            </Grid>

            {loadingMore ? <FeedSkeleton count={3} /> : null}

            {hasMore && !loadingMore ? (
              <Box ref={sentinelRef} sx={{ width: "100%", height: 2 }} />
            ) : null}
          </>
        ) : null}
      </Stack>
    </Container>
  );
}
