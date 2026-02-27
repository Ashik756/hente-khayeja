"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import GoogleIcon from "@mui/icons-material/Google";
import {
  Alert,
  Box,
  Button,
  Divider,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useToast } from "@/components/providers/ToastProvider";

const HERO_BADGE = "IFTARI DIBE";
const HERO_TITLE = "Discover authentic iftar events near you";
const HERO_DESC =
  "Filter by division, district and area. Vote true/fake and help people find real events.";
const HERO_BADGE_SX = { fontWeight: 700, fontSize: 12, letterSpacing: 0.8 };
const HERO_TITLE_SX = { fontWeight: 700, fontSize: 18, lineHeight: 1.2, mt: 0.4 };
const HERO_DESC_SX = { opacity: 0.9, mt: 0.4 };

function RegisterPageContent() {
  const router = useRouter();
  const toast = useToast();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const payload = await response.json();
      if (!response.ok || !payload?.ok) {
        throw new Error(payload?.error?.message || "Registration failed");
      }

      toast.success("Account created successfully.");
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      const message = err.message || "Registration failed";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleRegister() {
    try {
      setGoogleLoading(true);
      setError("");
      await signIn("google", { callbackUrl: nextPath });
    } catch {
      setError("Google signup failed");
      toast.error("Google signup failed");
      setGoogleLoading(false);
    }
  }

  return (
    <Box
      sx={{
        minHeight: "calc(100dvh - 64px)",
        p: 0,
        bgcolor: "#e9eef5",
        background:
          "radial-gradient(circle at 8% 0%, rgba(20,184,166,0.14) 0%, rgba(233,238,245,1) 40%)",
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth: "100%",
          mx: 0,
          borderRadius: 0,
          overflow: "hidden",
          bgcolor: "#f8fafc",
          boxShadow: "none",
          display: { xs: "block", md: "grid" },
          gridTemplateColumns: { md: "1.65fr 1fr" },
          minHeight: "calc(100dvh - 64px)",
        }}
      >
        <Box
          sx={{
            display: { xs: "none", md: "block" },
            position: "relative",
            backgroundImage:
              "linear-gradient(135deg, rgba(3,7,18,0.35), rgba(3,7,18,0.18)), url('https://images.unsplash.com/photo-1473116763249-2faaef81ccda?auto=format&fit=crop&w=1600&q=80')",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <Box sx={{ position: "absolute", left: 24, bottom: 22, color: "white", maxWidth: 420 }}>
            <Typography sx={HERO_BADGE_SX}>{HERO_BADGE}</Typography>
            <Typography sx={HERO_TITLE_SX}>{HERO_TITLE}</Typography>
            <Typography variant="body2" sx={HERO_DESC_SX}>
              {HERO_DESC}
            </Typography>
          </Box>
        </Box>

        <Box
          sx={{
            display: { xs: "block", md: "none" },
            position: "relative",
            height: 220,
            backgroundImage:
              "linear-gradient(180deg, rgba(3, 7, 18, 0.16), rgba(3, 7, 18, 0.4)), url('https://images.unsplash.com/photo-1473116763249-2faaef81ccda?auto=format&fit=crop&w=1200&q=80')",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <Box sx={{ position: "absolute", left: 16, bottom: 14, color: "white" }}>
            <Typography sx={HERO_BADGE_SX}>{HERO_BADGE}</Typography>
            <Typography sx={HERO_TITLE_SX}>{HERO_TITLE}</Typography>
            <Typography variant="body2" sx={HERO_DESC_SX}>
              {HERO_DESC}
            </Typography>
          </Box>
        </Box>

        <Box
          sx={{
            p: { xs: 2.5, sm: 3, md: 0 },
            bgcolor: "#f8fafc",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Box sx={{ width: "100%", maxWidth: 430, p: { md: 4 } }}>
            <Box sx={{ mb: 3, display: "flex", alignItems: "center", gap: 1.2 }}>
              <Box
                sx={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  background:
                    "conic-gradient(from 210deg, #7c3aed, #ec4899, #f59e0b, #7c3aed)",
                }}
              />
              <Typography sx={{ fontWeight: 700 }}>Iftari Dibe</Typography>
            </Box>

            <Typography variant="h4" sx={{ fontWeight: 700, mb: 0.5, letterSpacing: "-0.02em" }}>
              Create your account
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 2.75 }}>
              Register to submit events, vote and track moderation.
            </Typography>

            <Stack component="form" spacing={2} onSubmit={handleSubmit}>
              {error ? <Alert severity="error">{error}</Alert> : null}

              <TextField
                placeholder="Full name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                fullWidth
                size="medium"
                InputProps={{
                  sx: {
                    borderRadius: 2.5,
                    "& input": { py: 1.55, fontSize: 16 },
                  },
                }}
              />

              <TextField
                placeholder="Email address"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                fullWidth
                size="medium"
                InputProps={{
                  sx: {
                    borderRadius: 2.5,
                    "& input": { py: 1.55, fontSize: 16 },
                  },
                }}
              />

              <TextField
                placeholder="Create password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                fullWidth
                size="medium"
                helperText="At least 8 characters"
                InputProps={{
                  sx: {
                    borderRadius: 2.5,
                    "& input": { py: 1.55, fontSize: 16 },
                  },
                }}
              />

              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={loading}
                sx={{ borderRadius: 2.5, mt: 0.5, minHeight: 52, fontSize: 16 }}
              >
                {loading ? "Creating account..." : "Sign up"}
              </Button>

              <Divider sx={{ py: 0.25 }}>or</Divider>

              <Button
                type="button"
                variant="contained"
                startIcon={<GoogleIcon />}
                onClick={handleGoogleRegister}
                disabled={googleLoading}
                sx={{
                  borderRadius: 2.5,
                  bgcolor: "#0f172a",
                  minHeight: 52,
                  fontSize: 16,
                  "&:hover": { bgcolor: "#020617" },
                }}
              >
                {googleLoading ? "Redirecting..." : "Continue with Google"}
              </Button>

              <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ mt: 0.5 }}>
                Already have an account?{" "}
                <Link href="/login" style={{ color: "#0f766e", fontWeight: 600 }}>
                  Login
                </Link>
              </Typography>
            </Stack>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<Box sx={{ minHeight: "calc(100dvh - 64px)" }} />}>
      <RegisterPageContent />
    </Suspense>
  );
}
