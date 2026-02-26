"use client";

import { useEffect } from "react";
import { Box, Typography } from "@mui/material";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const defaultIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function MapCenterUpdater({ center }) {
  const map = useMap();

  useEffect(() => {
    map.setView(center);
  }, [center, map]);

  return null;
}

export default function EventMap({
  lat,
  lng,
  title = "Event location",
  height = 320,
  zoom = 14,
}) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return (
      <Box
        sx={{
          minHeight: height,
          display: "grid",
          placeItems: "center",
          border: "1px dashed",
          borderColor: "divider",
          borderRadius: 2,
          bgcolor: "background.paper",
        }}
      >
        <Typography color="text.secondary">Location not available</Typography>
      </Box>
    );
  }

  const center = [lat, lng];

  return (
    <Box sx={{ height, width: "100%", borderRadius: 2, overflow: "hidden", border: "1px solid" }}>
      <MapContainer center={center} zoom={zoom} style={{ height: "100%", width: "100%" }}>
        <MapCenterUpdater center={center} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={center} icon={defaultIcon}>
          <Popup>{title}</Popup>
        </Marker>
      </MapContainer>
    </Box>
  );
}
