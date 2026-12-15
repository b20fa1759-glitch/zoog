import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, useMapEvents } from "react-leaflet";
// "lucide" (React-гүй хувилбар) — маркерт HTML string хэрэгтэй тул
import { Bike, createElement, House, Store } from "lucide";
import { UB_CENTER } from "../lib/format";

// Lucide icon-ийг дугуй маркер болгон хувиргана
function iconMarker(IconComponent, bg, size = 38) {
  const svg = createElement(IconComponent, { width: 18, height: 18, stroke: "white", "stroke-width": 2.25 }).outerHTML;
  return L.divIcon({
    className: "",
    html: `<div style="background:${bg};width:${size}px;height:${size}px;border-radius:50%;display:grid;place-items:center;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.3)">${svg}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

export const markerIcons = {
  restaurant: iconMarker(Store, "#1e3a8a"),
  home: iconMarker(House, "#b91c1c"),
  courier: iconMarker(Bike, "#16a34a"),
};

// Рестораны зурагтай маркер (зураггүй бол эхний үсэг)
export function restaurantMarker(restaurant, active = false) {
  const size = active ? 52 : 44;
  const inner = restaurant.image_url
    ? `<img src="${encodeURI(restaurant.image_url)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%" />`
    : `<span style="color:white;font-weight:700;font-size:16px">${restaurant.name.charAt(0)}</span>`;
  return L.divIcon({
    className: "",
    html: `<div style="background:#1e3a8a;width:${size}px;height:${size}px;border-radius:50%;display:grid;place-items:center;overflow:hidden;border:3px solid ${active ? "#b91c1c" : "white"};box-shadow:0 2px 8px rgba(0,0,0,.35)">${inner}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

export const TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
export const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

// Бүх цэгийг газрын зурагт багтаана
export function FitBounds({ points }) {
  const map = useMap();
  const key = JSON.stringify(points);
  useEffect(() => {
    if (points.length > 1) map.fitBounds(points, { padding: [40, 40] });
    else if (points.length === 1) map.setView(points[0], 15);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}

// Сонгосон цэг рүү зөөлөн шилжинэ
export function FlyTo({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.flyTo(position, 15, { duration: 0.6 });
  }, [map, position]);
  return null;
}

export function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick([e.latlng.lat, e.latlng.lng]);
    },
  });
  return null;
}

// Захиалга хянах газрын зураг: ресторан → хүргэгч → хүргэх хаяг
export function DeliveryMap({ restaurant, destination, courier }) {
  const points = [restaurant, courier, destination].filter(Boolean);
  return (
    <MapContainer center={destination ?? restaurant ?? UB_CENTER} zoom={14} className="h-72 w-full rounded-xl sm:h-96">
      <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
      {restaurant && (
        <Marker position={restaurant} icon={markerIcons.restaurant}>
          <Popup>Ресторан</Popup>
        </Marker>
      )}
      {destination && (
        <Marker position={destination} icon={markerIcons.home}>
          <Popup>Хүргэх хаяг</Popup>
        </Marker>
      )}
      {courier && (
        <Marker position={courier} icon={markerIcons.courier}>
          <Popup>Хүргэгч</Popup>
        </Marker>
      )}
      {restaurant && destination && (
        <Polyline positions={[restaurant, destination]} pathOptions={{ color: "#1e3a8a", dashArray: "6 8" }} />
      )}
      <FitBounds points={points} />
    </MapContainer>
  );
}

// Сагсанд хүргэх байршлаа газрын зураг дээр дарж сонгоно
export function LocationPicker({ value, onChange, restaurant }) {
  return (
    <MapContainer center={value ?? restaurant ?? UB_CENTER} zoom={13} className="h-64 w-full rounded-xl">
      <TileLayer url={TILE_URL} attribution={ATTRIBUTION} />
      <ClickHandler onPick={onChange} />
      {restaurant && <Marker position={restaurant} icon={markerIcons.restaurant} />}
      {value && <Marker position={value} icon={markerIcons.home} />}
    </MapContainer>
  );
}
