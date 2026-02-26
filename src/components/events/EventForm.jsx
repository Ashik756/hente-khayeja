"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import EventNoteRoundedIcon from "@mui/icons-material/EventNoteRounded";
import RestaurantMenuRoundedIcon from "@mui/icons-material/RestaurantMenuRounded";
import PlaceRoundedIcon from "@mui/icons-material/PlaceRounded";
import MyLocationRoundedIcon from "@mui/icons-material/MyLocationRounded";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControl,
  FormHelperText,
  Grid,
  InputLabel,
  ListItemText,
  MenuItem,
  OutlinedInput,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  getAreasByUpazila,
  getDistrictsByDivision,
  getDivisions,
  getUpazilasByDistrict,
} from "@/data/locations";

const CATEGORY_OPTIONS = ["Iftar"];
const ITEM_OPTIONS = ["Biriani", "Khishuri", "Chola", "Beguni", "Sorbot", "Other"];

const BANGLADESH_BOUNDS = [
  [20.65, 88.0],
  [26.75, 92.7],
];

const SECTION_SX = {
  p: { xs: 1.5, md: 2 },
  borderRadius: 2,
  border: "1px solid rgba(15, 23, 42, 0.08)",
  background: "linear-gradient(180deg, #ffffff 0%, #f8fbff 100%)",
};

const FIELD_SX = {
  "& .MuiOutlinedInput-root": {
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.95)",
  },
};

const defaultValues = {
  title: "",
  category: CATEGORY_OPTIONS[0],
  division: "",
  district: "",
  upazila: "",
  area: "",
  mosqueName: "",
  fullAddress: "",
  items: [],
  otherItemText: "",
  startTime: "",
  endTime: "",
  geoLocation: {
    lat: "",
    lng: "",
  },
};

function toDateTimeInputValue(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

function splitCustomItems(text) {
  return String(text || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeInitialValues(initialValues) {
  if (!initialValues) return defaultValues;

  const initialItems = Array.isArray(initialValues.items) ? initialValues.items : [];
  const baseItems = initialItems.filter(
    (item) => ITEM_OPTIONS.includes(item) && item !== "Other",
  );
  const customItems = initialItems.filter((item) => !ITEM_OPTIONS.includes(item));
  const hasCustom = customItems.length > 0;

  return {
    ...defaultValues,
    ...initialValues,
    category: initialValues.category || CATEGORY_OPTIONS[0],
    items: Array.from(new Set(hasCustom ? [...baseItems, "Other"] : baseItems)),
    otherItemText: customItems.join(", "),
    startTime: toDateTimeInputValue(initialValues.startTime),
    endTime: toDateTimeInputValue(initialValues.endTime),
    geoLocation: {
      lat: initialValues.geoLocation?.lat ?? "",
      lng: initialValues.geoLocation?.lng ?? "",
    },
  };
}

function hasValidCoordinates(lat, lng) {
  const latNum = Number(lat);
  const lngNum = Number(lng);
  return Number.isFinite(latNum) && Number.isFinite(lngNum);
}

function formatCoord(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "";
  return num.toFixed(6);
}

export default function EventForm({
  initialValues,
  onSubmit,
  submitLabel = "Save event",
  loading = false,
  formError = "",
}) {
  const [values, setValues] = useState(() => normalizeInitialValues(initialValues));
  const [localError, setLocalError] = useState("");
  const [geoMessage, setGeoMessage] = useState("");

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const leafletRef = useRef(null);
  const nextMoveModeRef = useRef("set");

  const divisions = useMemo(() => getDivisions(), []);
  const districts = useMemo(
    () => getDistrictsByDivision(values.division),
    [values.division],
  );
  const upazilas = useMemo(
    () => getUpazilasByDistrict(values.division, values.district),
    [values.division, values.district],
  );
  const areas = useMemo(
    () => getAreasByUpazila(values.division, values.district, values.upazila),
    [values.division, values.district, values.upazila],
  );

  function setField(field, nextValue) {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
  }

  function setGeoLocation(lat, lng, message) {
    const latText = formatCoord(lat);
    const lngText = formatCoord(lng);

    setValues((prev) => ({
      ...prev,
      geoLocation: {
        lat: latText,
        lng: lngText,
      },
    }));
    setGeoMessage(message || "");
  }

  useEffect(() => {
    let active = true;

    async function initMap() {
      if (!mapContainerRef.current || mapRef.current) return;

      const leafletModule = await import("leaflet");
      const L = leafletModule.default || leafletModule;

      if (!active || !mapContainerRef.current) return;

      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });
      leafletRef.current = L;

      const map = L.map(mapContainerRef.current);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);

      map.fitBounds(BANGLADESH_BOUNDS, { padding: [10, 10] });

      map.on("click", (event) => {
        nextMoveModeRef.current = "set";
        setGeoLocation(
          event.latlng.lat,
          event.latlng.lng,
          "Location selected from map.",
        );
      });

      mapRef.current = map;
    }

    initMap();

    return () => {
      active = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
        leafletRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapRef.current || !leafletRef.current) return;
    if (!hasValidCoordinates(values.geoLocation.lat, values.geoLocation.lng)) return;

    const lat = Number(values.geoLocation.lat);
    const lng = Number(values.geoLocation.lng);

    if (!markerRef.current) {
      markerRef.current = leafletRef.current
        .marker([lat, lng])
        .addTo(mapRef.current);
    } else {
      markerRef.current.setLatLng([lat, lng]);
    }

    if (nextMoveModeRef.current === "fly") {
      mapRef.current.flyTo([lat, lng], 16, { duration: 1.4 });
    } else {
      mapRef.current.setView([lat, lng], 14);
    }

    nextMoveModeRef.current = "set";
  }, [values.geoLocation.lat, values.geoLocation.lng]);

  function handleFieldChange(field) {
    return (event) => {
      const nextValue = event.target.value;

      if (field === "division") {
        setValues((prev) => ({
          ...prev,
          division: nextValue,
          district: "",
          upazila: "",
          area: "",
        }));
        return;
      }

      if (field === "district") {
        setValues((prev) => ({
          ...prev,
          district: nextValue,
          upazila: "",
          area: "",
        }));
        return;
      }

      if (field === "upazila") {
        setValues((prev) => ({
          ...prev,
          upazila: nextValue,
          area: "",
        }));
        return;
      }

      setField(field, nextValue);
    };
  }

  function handleItemsChange(event) {
    const raw = event.target.value;
    const nextItems = typeof raw === "string" ? raw.split(",") : raw;
    const hasOther = nextItems.includes("Other");

    setValues((prev) => ({
      ...prev,
      items: nextItems,
      otherItemText: hasOther ? prev.otherItemText : "",
    }));
  }

  function handleUseCurrentLocation() {
    setLocalError("");

    if (!navigator.geolocation) {
      setGeoMessage("Location API not supported. Please select location from map.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        nextMoveModeRef.current = "fly";
        setGeoLocation(
          position.coords.latitude,
          position.coords.longitude,
          "Current location detected.",
        );
      },
      () => {
        setGeoMessage(
          "Location permission denied. Please tap on the map to select location manually.",
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
      },
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (typeof onSubmit !== "function") return;

    setLocalError("");

    const baseItems = values.items.filter((item) => item !== "Other");
    const customItems = values.items.includes("Other")
      ? splitCustomItems(values.otherItemText)
      : [];
    const items = Array.from(new Set([...baseItems, ...customItems]));

    if (!items.length) {
      setLocalError("Please select at least one item.");
      return;
    }

    const lat = Number(values.geoLocation.lat);
    const lng = Number(values.geoLocation.lng);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setLocalError("Please allow location access or select a point on the map.");
      return;
    }

    await onSubmit({
      title: values.title.trim(),
      category: values.category,
      division: values.division,
      district: values.district,
      upazila: values.upazila,
      area: values.area,
      mosqueName: values.mosqueName.trim(),
      fullAddress: values.fullAddress.trim(),
      items,
      startTime: new Date(values.startTime).toISOString(),
      endTime: new Date(values.endTime).toISOString(),
      geoLocation: { lat, lng },
    });
  }

  const mergedError = formError || localError;

  return (
    <Stack component="form" spacing={2.25} onSubmit={handleSubmit}>
      <Box sx={SECTION_SX}>
        <Stack direction="row" spacing={1} alignItems="center">
          <EventNoteRoundedIcon color="primary" />
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>
              Event Information
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Fill all required fields carefully before submitting.
            </Typography>
          </Box>
        </Stack>
      </Box>

      {mergedError ? <Alert severity="error">{mergedError}</Alert> : null}

      <Box sx={SECTION_SX}>
        <Grid container spacing={1.5}>
          <Grid size={{ xs: 12, md: 8 }}>
            <TextField
              label="Title"
              value={values.title}
              onChange={handleFieldChange("title")}
              fullWidth
              required
              sx={FIELD_SX}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 4 }}>
            <TextField
              select
              label="Category"
              value={values.category}
              onChange={handleFieldChange("category")}
              fullWidth
              required
              sx={FIELD_SX}
            >
              {CATEGORY_OPTIONS.map((item) => (
                <MenuItem key={item} value={item}>
                  {item}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, md: 3 }}>
            <TextField
              select
              label="Division"
              value={values.division}
              onChange={handleFieldChange("division")}
              fullWidth
              required
              sx={FIELD_SX}
            >
              {divisions.map((item) => (
                <MenuItem key={item} value={item}>
                  {item}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <TextField
              select
              label="District"
              value={values.district}
              onChange={handleFieldChange("district")}
              fullWidth
              required
              disabled={!values.division}
              sx={FIELD_SX}
            >
              {districts.map((item) => (
                <MenuItem key={item} value={item}>
                  {item}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <TextField
              select
              label="Upazila"
              value={values.upazila}
              onChange={handleFieldChange("upazila")}
              fullWidth
              required
              disabled={!values.district}
              sx={FIELD_SX}
            >
              {upazilas.map((item) => (
                <MenuItem key={item} value={item}>
                  {item}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, md: 3 }}>
            <TextField
              select
              label="Area"
              value={values.area}
              onChange={handleFieldChange("area")}
              fullWidth
              required
              disabled={!values.upazila}
              sx={FIELD_SX}
            >
              {areas.map((item) => (
                <MenuItem key={item} value={item}>
                  {item}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              label="Mosque Name"
              value={values.mosqueName}
              onChange={handleFieldChange("mosqueName")}
              fullWidth
              required
              sx={FIELD_SX}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              label="Full Address"
              value={values.fullAddress}
              onChange={handleFieldChange("fullAddress")}
              fullWidth
              required
              sx={FIELD_SX}
            />
          </Grid>
        </Grid>
      </Box>

      <Box sx={SECTION_SX}>
        <Stack direction="row" spacing={1} alignItems="center" pb={0.5}>
          <RestaurantMenuRoundedIcon color="primary" />
          <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
            Food & Time
          </Typography>
        </Stack>
        <Grid container spacing={1.5}>
          <Grid size={{ xs: 12 }}>
            <FormControl fullWidth required>
              <InputLabel id="items-label">Items</InputLabel>
              <Select
                labelId="items-label"
                multiple
                value={values.items}
                onChange={handleItemsChange}
                input={<OutlinedInput label="Items" />}
                renderValue={(selected) => selected.join(", ")}
                sx={FIELD_SX["& .MuiOutlinedInput-root"]}
              >
                {ITEM_OPTIONS.map((item) => (
                  <MenuItem key={item} value={item}>
                    <Checkbox checked={values.items.includes(item)} />
                    <ListItemText primary={item} />
                  </MenuItem>
                ))}
              </Select>
              <FormHelperText>
                You can select multiple items. Choose Other to add custom item.
              </FormHelperText>
            </FormControl>
          </Grid>

          {values.items.includes("Other") ? (
            <Grid size={{ xs: 12 }}>
              <TextField
                label="Other item name"
                placeholder="Example: Date, Fruit, Water"
                value={values.otherItemText}
                onChange={handleFieldChange("otherItemText")}
                fullWidth
                required
                sx={FIELD_SX}
              />
            </Grid>
          ) : null}

          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              label="Start Time"
              type="datetime-local"
              value={values.startTime}
              onChange={handleFieldChange("startTime")}
              fullWidth
              required
              InputLabelProps={{ shrink: true }}
              sx={FIELD_SX}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              label="End Time"
              type="datetime-local"
              value={values.endTime}
              onChange={handleFieldChange("endTime")}
              fullWidth
              required
              InputLabelProps={{ shrink: true }}
              sx={FIELD_SX}
            />
          </Grid>
        </Grid>
      </Box>

      <Box sx={SECTION_SX}>
        <Stack spacing={1.2}>
          <Box display="flex" justifyContent="space-between" alignItems="center" gap={1.2}>
            <Stack direction="row" spacing={1} alignItems="center">
              <PlaceRoundedIcon color="primary" />
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                Location
              </Typography>
            </Stack>
            <Button
              type="button"
              variant="outlined"
              startIcon={<MyLocationRoundedIcon />}
              onClick={handleUseCurrentLocation}
              sx={{ borderRadius: 2 }}
            >
              Use current location
            </Button>
          </Box>

          {geoMessage ? <Alert severity="info">{geoMessage}</Alert> : null}

          <Box
            ref={mapContainerRef}
            sx={{
              height: 320,
              width: "100%",
              borderRadius: 1.5,
              border: "1px solid",
              borderColor: "divider",
              overflow: "hidden",
            }}
          />

          <Grid container spacing={1}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                label="Latitude"
                value={values.geoLocation.lat}
                fullWidth
                required
                InputProps={{ readOnly: true }}
                sx={FIELD_SX}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                label="Longitude"
                value={values.geoLocation.lng}
                fullWidth
                required
                InputProps={{ readOnly: true }}
                sx={FIELD_SX}
              />
            </Grid>
          </Grid>
        </Stack>
      </Box>

      <Box display="flex" gap={1} justifyContent="flex-end">
        <Button
          type="submit"
          variant="contained"
          disabled={loading}
          sx={{ borderRadius: 2, minWidth: { xs: "100%", sm: 170 }, minHeight: 46 }}
        >
          {loading ? "Saving..." : submitLabel}
        </Button>
      </Box>
    </Stack>
  );
}
