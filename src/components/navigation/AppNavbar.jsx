"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { signOut } from "next-auth/react";
import MenuIcon from "@mui/icons-material/Menu";
import HomeRoundedIcon from "@mui/icons-material/HomeRounded";
import AddCircleOutlineRoundedIcon from "@mui/icons-material/AddCircleOutlineRounded";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Container,
  Drawer,
  IconButton,
  List,
  ListItemIcon,
  ListItemButton,
  ListItemText,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";

function getNavLinks(user) {
  const links = [
    { label: "Home", href: "/" },
    { label: "Create Event", href: "/events/new" },
    { label: "Dashboard", href: "/dashboard" },
  ];

  return links;
}

function getNavIcon(href) {
  if (href === "/") return <HomeRoundedIcon fontSize="small" />;
  if (href === "/events/new") return <AddCircleOutlineRoundedIcon fontSize="small" />;
  if (href === "/dashboard") return <DashboardRoundedIcon fontSize="small" />;
  return null;
}

export default function AppNavbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadMe() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!res.ok) {
          if (active) setUser(null);
          return;
        }
        const payload = await res.json();
        if (active) {
          setUser(payload?.ok ? payload.data?.user || null : null);
        }
      } catch {
        if (active) setUser(null);
      }
    }

    loadMe();

    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    function handleScroll() {
      setIsScrolled(window.scrollY > 6);
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const links = useMemo(() => getNavLinks(user), [user]);
  const visibleLinks = links;
  const profilePhoto =
    user?.image || user?.avatar || user?.avatarUrl || user?.picture || user?.photoURL || "";
  const profileInitial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "U";

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      await signOut({ callbackUrl: "/login" });
      return;
    } catch {
      setUser(null);
      setDrawerOpen(false);
      router.push("/login");
      router.refresh();
    }
  }

  function isActive(href) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <AppBar
      position="sticky"
      color="transparent"
      elevation={0}
      sx={{
        borderBottom: "1px solid",
        borderColor: isScrolled ? "rgba(15,23,42,0.1)" : "transparent",
        backgroundColor: "rgba(248, 250, 252, 0.78)",
        backdropFilter: "blur(14px)",
        boxShadow: isScrolled ? "0 8px 24px rgba(15, 23, 42, 0.08)" : "none",
        transition: "all 180ms ease",
      }}
    >
      <Toolbar disableGutters sx={{ minHeight: { xs: 64, md: 70 } }}>
        <Container
          maxWidth="lg"
          sx={{ position: "relative", px: { xs: 1.5, sm: 2.5, md: 3 } }}
        >
          <Box
            display="flex"
            alignItems="center"
            minHeight={{ xs: 64, md: 70 }}
            gap={1}
            sx={{ px: { xs: 0.25, md: 0.5 } }}
          >
            <IconButton
              edge="start"
              color="inherit"
              sx={{
                display: { xs: "inline-flex", md: "none" },
                border: "1px solid rgba(15,23,42,0.12)",
                bgcolor: "rgba(255,255,255,0.7)",
                ml: 0.25,
              }}
              onClick={() => setDrawerOpen(true)}
            >
              <MenuIcon />
            </IconButton>

            <Box
              component={Link}
              href="/"
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 1,
                textDecoration: "none",
                color: "text.primary",
                position: { xs: "absolute", md: "static" },
                left: { xs: "50%", md: "auto" },
                transform: { xs: "translateX(-50%)", md: "none" },
              }}
            >
              <Box
                sx={{
                  width: { xs: 34, md: 36 },
                  height: { xs: 34, md: 36 },
                  borderRadius: "50%",
                  overflow: "hidden",
                  border: "1px solid rgba(15,23,42,0.1)",
                  bgcolor: "#fff",
                  flexShrink: 0,
                }}
              >
                <Image
                  src="/logo.png"
                  alt="Hente Khayeja logo"
                  width={36}
                  height={36}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  priority
                />
              </Box>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 800,
                  letterSpacing: "-0.01em",
                  whiteSpace: "nowrap",
                }}
              >
                Hente Khayeja
              </Typography>
            </Box>

            <Box
              sx={{
                display: { xs: "none", md: "flex" },
                flexGrow: 1,
                justifyContent: "center",
              }}
            >
              <Box
                sx={{
                  p: 0.5,
                  borderRadius: 999,
                  border: "1px solid rgba(15,23,42,0.1)",
                  backgroundColor: "rgba(255,255,255,0.76)",
                  boxShadow: "0 8px 20px rgba(15,23,42,0.06)",
                }}
              >
                <Stack direction="row" spacing={0.5}>
                  {visibleLinks.map((link) => (
                    <Button
                      key={link.href}
                      component={Link}
                      href={link.href}
                      variant={isActive(link.href) ? "contained" : "text"}
                      color={isActive(link.href) ? "primary" : "inherit"}
                      sx={{
                        borderRadius: 999,
                        px: 2,
                        py: 0.85,
                        textTransform: "none",
                        fontWeight: 700,
                      }}
                    >
                      {link.label}
                    </Button>
                  ))}
                </Stack>
              </Box>
            </Box>

            <Box sx={{ flexGrow: { xs: 1, md: 0 } }} />

            <IconButton
              edge="end"
              color="inherit"
              sx={{
                ml: "auto",
                border: "1px solid rgba(15,23,42,0.12)",
                bgcolor: "rgba(255,255,255,0.72)",
                mr: 0.25,
              }}
              onClick={() => router.push(user ? "/dashboard" : "/login")}
            >
              <Avatar src={profilePhoto || undefined} sx={{ width: 34, height: 34 }}>
                {!profilePhoto ? profileInitial : null}
              </Avatar>
            </IconButton>
          </Box>
        </Container>

        <Drawer
          anchor="left"
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          PaperProps={{
            sx: {
              width: 312,
              borderTopRightRadius: 20,
              borderBottomRightRadius: 20,
              overflow: "hidden",
              bgcolor: "#f8fafc",
              display: "flex",
              flexDirection: "column",
            },
          }}
        >
          <Box
            sx={{
              p: 2,
              background:
                "linear-gradient(135deg, rgba(20,184,166,0.16) 0%, rgba(15,118,110,0.22) 100%)",
              borderBottom: "1px solid #e2e8f0",
            }}
          >
            <Box display="flex" justifyContent="space-between" alignItems="center" gap={1}>
              <Box display="flex" alignItems="center" gap={1.25}>
                <Avatar src={profilePhoto || undefined} sx={{ width: 36, height: 36 }}>
                  {!profilePhoto ? profileInitial : null}
                </Avatar>
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                    {user?.name || "Guest"}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {user?.email || "Welcome"}
                  </Typography>
                </Box>
              </Box>
              <IconButton size="small" onClick={() => setDrawerOpen(false)}>
                <CloseRoundedIcon fontSize="small" />
              </IconButton>
            </Box>
          </Box>

          <Box sx={{ p: 1.5, flexGrow: 1 }}>
            <List sx={{ display: "grid", gap: 0.75 }}>
              {visibleLinks.map((link) => (
                <ListItemButton
                  key={link.href}
                  component={Link}
                  href={link.href}
                  selected={isActive(link.href)}
                  onClick={() => setDrawerOpen(false)}
                  sx={{
                    borderRadius: 1.5,
                    px: 1.25,
                    py: 1,
                    border: "1px solid #e2e8f0",
                    "& .MuiListItemIcon-root": {
                      minWidth: 32,
                    },
                    "&.Mui-selected": {
                      background:
                        "linear-gradient(135deg, rgba(20,184,166,0.22) 0%, rgba(15,118,110,0.22) 100%)",
                      borderColor: "#5eead4",
                    },
                    "&.Mui-selected:hover": {
                      background:
                        "linear-gradient(135deg, rgba(20,184,166,0.28) 0%, rgba(15,118,110,0.28) 100%)",
                    },
                  }}
                >
                  <ListItemIcon>{getNavIcon(link.href)}</ListItemIcon>
                  <ListItemText primary={link.label} />
                </ListItemButton>
              ))}
            </List>
          </Box>

          <Box sx={{ mt: "auto", p: 1.5, borderTop: "1px solid #e2e8f0" }}>
            {user ? (
              <Button
                fullWidth
                color="error"
                variant="outlined"
                sx={{ borderRadius: 1.5 }}
                onClick={handleLogout}
              >
                Logout
              </Button>
            ) : (
              <Stack direction="row" spacing={1}>
                <Button
                  fullWidth
                  component={Link}
                  href="/login"
                  sx={{ borderRadius: 1.5 }}
                  onClick={() => setDrawerOpen(false)}
                >
                  Login
                </Button>
                <Button
                  fullWidth
                  component={Link}
                  href="/register"
                  variant="contained"
                  sx={{ borderRadius: 1.5 }}
                  onClick={() => setDrawerOpen(false)}
                >
                  Register
                </Button>
              </Stack>
            )}
          </Box>
        </Drawer>
      </Toolbar>
    </AppBar>
  );
}
