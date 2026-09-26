import React, { useEffect } from "react";
import scooter from "../assets/imageCard/scooter.png";
import home from "../assets/imageCard/home.png";
import shopImg from "../assets/imageCard/shop.png";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";

const deliveryBoyIcon = new L.Icon({
  iconUrl: scooter,
  iconSize: [42, 42],
  iconAnchor: [21, 42],
});

const customerIcon = new L.Icon({
  iconUrl: home,
  iconSize: [40, 40],
  iconAnchor: [20, 40],
});

const shopIcon = new L.Icon({
  iconUrl: shopImg,
  iconSize: [38, 38],
  iconAnchor: [19, 38],
});

// Component to dynamically re-center map when delivery boy coordinates update
function RecenterOnMove({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.panTo(center, { animate: true });
    }
  }, [center[0], center[1], map]);
  return null;
}

const DeliveryBoyTracking = ({ data }) => {
  const deliveryBoyLat = data?.deliveryBoyLocation?.lat || 0;
  const deliveryBoyLon = data?.deliveryBoyLocation?.lon || 0;
  const customerLat = data?.customerLocation?.lat || 0;
  const customerLon = data?.customerLocation?.lon || 0;
  const shopLat = data?.shopLocation?.lat;
  const shopLon = data?.shopLocation?.lon;

  // Use calculated Dijkstra route if available; otherwise fallback to straight path
  const dijkstraRoute = data?.routeCoordinates && data.routeCoordinates.length > 0
    ? data.routeCoordinates
    : null;

  const fallbackPath = [
    [deliveryBoyLat, deliveryBoyLon],
    [customerLat, customerLon],
  ];

  const center = [deliveryBoyLat || customerLat, deliveryBoyLon || customerLon];

  return (
    <div className="relative w-full h-[400px] mt-3 rounded-xl overflow-hidden shadow-md">
      {/* Route Info Badge */}
      {data?.routeDistance && (
        <div className="absolute top-3 right-3 z-[1000] bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded-lg shadow-md border border-orange-200 text-xs font-semibold text-gray-800 flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ff4d2d] inline-block animate-pulse"></span>
          <span>Dijkstra Path ({data?.routeType === "deliveryBoyToShop" ? "To Shop" : "To Customer"}):</span>
          <span className="text-[#ff4d2d] font-bold">
            {data.routeDistance} {data.routeUnit || "km"}
          </span>
        </div>
      )}

      <MapContainer className={"w-full h-full"} center={center} zoom={15}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <RecenterOnMove center={[deliveryBoyLat, deliveryBoyLon]} />

        {/* Shop Marker */}
        {shopLat && shopLon && (
          <Marker position={[shopLat, shopLon]} icon={shopIcon}>
            <Popup>
              <strong>{data?.shopName || "Shop"}</strong>
              <br />
              {data?.routeType === "deliveryBoyToShop" ? "Destination (Pickup Point)" : "Starting Point"}
            </Popup>
          </Marker>
        )}

        {/* Moving Delivery Boy Marker (Real-time updates via Socket.IO) */}
        {deliveryBoyLat && deliveryBoyLon && (
          <Marker
            position={[deliveryBoyLat, deliveryBoyLon]}
            icon={deliveryBoyIcon}
          >
            <Popup>
              <strong>Delivery Partner</strong>
              <br />
              {data?.routeType === "deliveryBoyToShop" ? "Live Location (Heading to Shop)" : "Live location"}
            </Popup>
          </Marker>
        )}

        {/* Customer Marker - only shown when not strictly deliveryBoyToShop */}
        {customerLat && customerLon && data?.routeType !== "deliveryBoyToShop" && (
          <Marker position={[customerLat, customerLon]} icon={customerIcon}>
            <Popup>
              <strong>Delivery Destination</strong>
              <br />
              Customer Location
            </Popup>
          </Marker>
        )}

        {/* Dijkstra Calculated Route */}
        {dijkstraRoute ? (
          <Polyline
            positions={dijkstraRoute}
            color="#ff4d2d"
            weight={5}
            opacity={0.9}
          />
        ) : (
          <Polyline positions={fallbackPath} color="blue" weight={4} dashArray="5, 10" />
        )}
      </MapContainer>
    </div>
  );
};

export default DeliveryBoyTracking;
