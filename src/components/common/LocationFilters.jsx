"use client";

import { useMemo, useState } from "react";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Drawer,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import {
  getAreasByUpazila,
  getDistrictsByDivision,
  getDivisions,
  getUpazilasByDistrict,
} from "@/data/locations";

export const DEFAULT_FILTERS = {
  division: "",
  district: "",
  upazila: "",
  area: "",
  q: "",
  sort: "latest",
};

const SORT_OPTIONS = [
  { value: "latest", label: "Latest" },
  { value: "ending_soon", label: "Ending soon" },
  { value: "most_true_votes", label: "Most True votes" },
  { value: "most_fake_reports", label: "Most Fake reports" },
];

function getActiveLocationCount(filters) {
  return ["division", "district", "upazila", "area"].reduce((count, key) => {
    return filters[key] ? count + 1 : count;
  }, 0);
}

function getVisibleChips(filters) {
  const chips = [];

  if (filters.division) chips.push({ key: "division", label: `Division: ${filters.division}` });
  if (filters.district) chips.push({ key: "district", label: `District: ${filters.district}` });
  if (filters.upazila) chips.push({ key: "upazila", label: `Upazila: ${filters.upazila}` });
  if (filters.area) chips.push({ key: "area", label: `Area: ${filters.area}` });

  return chips;
}

function clearFilterField(filters, field) {
  if (field === "division") {
    return { ...filters, division: "", district: "", upazila: "", area: "" };
  }

  if (field === "district") {
    return { ...filters, district: "", upazila: "", area: "" };
  }

  if (field === "upazila") {
    return { ...filters, upazila: "", area: "" };
  }

  return { ...filters, [field]: "" };
}

export default function LocationFilters({
  filters = DEFAULT_FILTERS,
  onChange,
  onApply,
  onReset,
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const divisions = useMemo(() => getDivisions(), []);
  const districts = useMemo(
    () => getDistrictsByDivision(filters.division),
    [filters.division],
  );
  const upazilas = useMemo(
    () => getUpazilasByDistrict(filters.division, filters.district),
    [filters.division, filters.district],
  );
  const areas = useMemo(
    () => getAreasByUpazila(filters.division, filters.district, filters.upazila),
    [filters.division, filters.district, filters.upazila],
  );
  const activeLocationCount = getActiveLocationCount(filters);
  const chips = getVisibleChips(filters);

  function updateFilters(nextFilters) {
    if (typeof onChange !== "function") return;
    onChange(nextFilters);
  }

  function handleFieldChange(field) {
    return (event) => {
      const value = event.target.value;

      if (field === "division") {
        updateFilters({ ...filters, division: value, district: "", upazila: "", area: "" });
        return;
      }

      if (field === "district") {
        updateFilters({ ...filters, district: value, upazila: "", area: "" });
        return;
      }

      if (field === "upazila") {
        updateFilters({ ...filters, upazila: value, area: "" });
        return;
      }

      updateFilters({ ...filters, [field]: value });
    };
  }

  function handleSearch(event) {
    event.preventDefault();
    if (typeof onApply === "function") {
      onApply(filters);
    }
  }

  function handleResetFilters() {
    setDrawerOpen(false);

    if (typeof onReset === "function") {
      onReset();
      return;
    }

    updateFilters(DEFAULT_FILTERS);
    if (typeof onApply === "function") {
      onApply(DEFAULT_FILTERS);
    }
  }

  function handleApplyDrawerFilters() {
    if (typeof onApply === "function") {
      onApply(filters);
    }
    setDrawerOpen(false);
  }

  function handleDeleteChip(field) {
    const nextFilters = clearFilterField(filters, field);
    updateFilters(nextFilters);

    if (typeof onApply === "function") {
      onApply(nextFilters);
    }
  }

  return (
    <>
      <Card
        sx={{
          borderRadius: 3,
          border: "1px solid rgba(15, 23, 42, 0.08)",
          background:
            "linear-gradient(140deg, rgba(255,255,255,0.98) 0%, rgba(243, 250, 251, 0.96) 100%)",
          boxShadow: "0 12px 28px rgba(15, 23, 42, 0.08)",
        }}
      >
        <CardContent sx={{ p: { xs: 1.5, md: 2 } }}>
          <Stack component="form" spacing={1.25} onSubmit={handleSearch}>
            <Grid container spacing={1.25}>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField
                  placeholder="Search by title, mosque, address"
                  value={filters.q}
                  onChange={handleFieldChange("q")}
                  fullWidth
                  sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2.25, minHeight: 50 } }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchRoundedIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <TextField
                  select
                  label="Sort"
                  value={filters.sort}
                  onChange={handleFieldChange("sort")}
                  fullWidth
                  sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2.25, minHeight: 50 } }}
                >
                  {SORT_OPTIONS.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Stack direction="row" spacing={1}>
                  <Button
                    type="button"
                    variant="outlined"
                    startIcon={<TuneRoundedIcon />}
                    onClick={() => setDrawerOpen(true)}
                    sx={{ flex: 1, borderRadius: 2.25, minHeight: 50, whiteSpace: "nowrap" }}
                  >
                    {activeLocationCount ? `Filters (${activeLocationCount})` : "Filters"}
                  </Button>
                  <Button
                    type="submit"
                    variant="contained"
                    sx={{ borderRadius: 2.25, px: 2.25, minHeight: 50, whiteSpace: "nowrap" }}
                  >
                    Search
                  </Button>
                </Stack>
              </Grid>
            </Grid>

            {chips.length > 0 ? (
              <Stack spacing={1} px={0.25}>
                <Box display="flex" gap={0.8} flexWrap="wrap">
                  {chips.map((chip) => (
                    <Chip
                      key={chip.key}
                      label={chip.label}
                      size="small"
                      onDelete={() => handleDeleteChip(chip.key)}
                      sx={{ borderRadius: 1.5 }}
                    />
                  ))}
                </Box>
                <Box>
                  <Button size="small" onClick={handleResetFilters} sx={{ borderRadius: 1.5 }}>
                    Clear all
                  </Button>
                </Box>
              </Stack>
            ) : null}
          </Stack>
        </CardContent>
      </Card>

      <Drawer
        anchor={isMobile ? "bottom" : "right"}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{
          sx: {
            width: isMobile ? "100%" : 400,
            borderTopLeftRadius: isMobile ? 16 : 0,
            borderTopRightRadius: isMobile ? 16 : 0,
          },
        }}
      >
        <Box sx={{ p: 2.25 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography variant="h6">Location Filters</Typography>
              <Typography variant="body2" color="text.secondary">
                Narrow down by division, district, upazila and area.
              </Typography>
            </Box>
            <IconButton onClick={() => setDrawerOpen(false)}>
              <CloseRoundedIcon />
            </IconButton>
          </Box>

          <Divider sx={{ my: 2 }} />

          <Grid container spacing={1.4}>
            <Grid size={{ xs: 12 }}>
              <TextField
                select
                label="Division"
                value={filters.division}
                onChange={handleFieldChange("division")}
                fullWidth
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2.25 } }}
              >
                <MenuItem value="">All</MenuItem>
                {divisions.map((division) => (
                  <MenuItem key={division} value={division}>
                    {division}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                select
                label="District"
                value={filters.district}
                onChange={handleFieldChange("district")}
                fullWidth
                disabled={!filters.division}
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2.25 } }}
              >
                <MenuItem value="">All</MenuItem>
                {districts.map((district) => (
                  <MenuItem key={district} value={district}>
                    {district}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                select
                label="Upazila"
                value={filters.upazila}
                onChange={handleFieldChange("upazila")}
                fullWidth
                disabled={!filters.district}
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2.25 } }}
              >
                <MenuItem value="">All</MenuItem>
                {upazilas.map((upazila) => (
                  <MenuItem key={upazila} value={upazila}>
                    {upazila}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid size={{ xs: 12 }}>
              <TextField
                select
                label="Area"
                value={filters.area}
                onChange={handleFieldChange("area")}
                fullWidth
                disabled={!filters.upazila}
                sx={{ "& .MuiOutlinedInput-root": { borderRadius: 2.25 } }}
              >
                <MenuItem value="">All</MenuItem>
                {areas.map((area) => (
                  <MenuItem key={area} value={area}>
                    {area}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>

          <Stack direction="row" spacing={1} mt={2.25}>
            <Button variant="outlined" fullWidth onClick={handleResetFilters} sx={{ borderRadius: 2.25 }}>
              Reset
            </Button>
            <Button
              variant="contained"
              fullWidth
              onClick={handleApplyDrawerFilters}
              sx={{ borderRadius: 2.25 }}
            >
              Apply Filters
            </Button>
          </Stack>
        </Box>
      </Drawer>
    </>
  );
}
