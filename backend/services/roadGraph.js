// roadGraph.js - Road Network Graph and Route Service for Dijkstra
import dijkstra from "./dijkstra.js";

/**
 * Calculate the great-circle distance between two geographic coordinates
 * using the Haversine formula (returns distance in kilometers).
 */
export function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
    const toRad = (value) => (Number(value) * Math.PI) / 180;
    const R = 6371; // Earth radius in km

    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) *
            Math.cos(toRad(lat2)) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    return Number(distance.toFixed(3)); // precision to meters
}

/**
 * Predefined reference road network intersections with geographic coordinates.
 * Can be extended or replaced with OpenStreetMap / external GIS data.
 */
export const DEFAULT_ROAD_NODES = {
    Junction_North: { latitude: 28.6185, longitude: 77.2080, name: "North Junction" },
    Junction_Central: { latitude: 28.6150, longitude: 77.2120, name: "Central Crossing" },
    Junction_South: { latitude: 28.6110, longitude: 77.2150, name: "South Intersection" },
    Junction_East: { latitude: 28.6140, longitude: 77.2210, name: "East Ring" },
    Junction_West: { latitude: 28.6160, longitude: 77.2020, name: "West Avenue" },
};

/**
 * Builds an interconnected road network between Shop and Customer.
 * If shop and customer are given, it dynamically connects them through
 * intermediate road junctions to simulate realistic city delivery routing
 * with alternate routes.
 */
export function buildRoadNetwork(shopCoords, customerCoords) {
    const sLat = Number(shopCoords.latitude);
    const sLon = Number(shopCoords.longitude);
    const cLat = Number(customerCoords.latitude);
    const cLon = Number(customerCoords.longitude);

    if (isNaN(sLat) || isNaN(sLon) || isNaN(cLat) || isNaN(cLon)) {
        throw new Error("Invalid latitude or longitude supplied for route calculation");
    }

    // Direct delta between Shop and Customer
    const dLat = cLat - sLat;
    const dLon = cLon - sLon;

    // Intermediate road junctions between Shop and Customer:
    // Path 1 (Northern Boulevard): Shop -> Junction_A -> Junction_C -> Customer
    // Path 2 (Southern Express):   Shop -> Junction_B -> Junction_D -> Customer
    // Cross-connecting roads:      Junction_A <-> Junction_D, Junction_B <-> Junction_C
    const nodeCoords = {
        Shop: { latitude: sLat, longitude: sLon, name: "Shop" },
        Junction_A: {
            latitude: Number((sLat + dLat * 0.35 + dLon * 0.15).toFixed(6)),
            longitude: Number((sLon + dLon * 0.30 - dLat * 0.15).toFixed(6)),
            name: "Junction A (Main Blvd)",
        },
        Junction_B: {
            latitude: Number((sLat + dLat * 0.30 - dLon * 0.20).toFixed(6)),
            longitude: Number((sLon + dLon * 0.35 + dLat * 0.20).toFixed(6)),
            name: "Junction B (Market Road)",
        },
        Junction_C: {
            latitude: Number((sLat + dLat * 0.70 + dLon * 0.10).toFixed(6)),
            longitude: Number((sLon + dLon * 0.65 - dLat * 0.10).toFixed(6)),
            name: "Junction C (Cross St)",
        },
        Junction_D: {
            latitude: Number((sLat + dLat * 0.65 - dLon * 0.15).toFixed(6)),
            longitude: Number((sLon + dLon * 0.70 + dLat * 0.15).toFixed(6)),
            name: "Junction D (Park Avenue)",
        },
        Customer: { latitude: cLat, longitude: cLon, name: "Customer" },
    };

    // Helper to calculate edge weight using Haversine distance
    const dist = (node1, node2) => {
        const d = calculateHaversineDistance(
            nodeCoords[node1].latitude,
            nodeCoords[node1].longitude,
            nodeCoords[node2].latitude,
            nodeCoords[node2].longitude
        );
        // Minimum non-zero weight for adjacent nodes
        return d > 0 ? d : 0.05;
    };

    // Construct Adjacency Graph with weighted bidirectional edges
    const graph = {
        Shop: {
            Junction_A: dist("Shop", "Junction_A"),
            Junction_B: dist("Shop", "Junction_B"),
        },
        Junction_A: {
            Shop: dist("Shop", "Junction_A"),
            Junction_C: dist("Junction_A", "Junction_C"),
            Junction_D: dist("Junction_A", "Junction_D"),
        },
        Junction_B: {
            Shop: dist("Shop", "Junction_B"),
            Junction_D: dist("Junction_B", "Junction_D"),
            Junction_C: dist("Junction_B", "Junction_C"),
        },
        Junction_C: {
            Junction_A: dist("Junction_A", "Junction_C"),
            Junction_B: dist("Junction_B", "Junction_C"),
            Customer: dist("Junction_C", "Customer"),
        },
        Junction_D: {
            Junction_B: dist("Junction_B", "Junction_D"),
            Junction_A: dist("Junction_A", "Junction_D"),
            Customer: dist("Junction_D", "Customer"),
        },
        Customer: {
            Junction_C: dist("Junction_C", "Customer"),
            Junction_D: dist("Junction_D", "Customer"),
        },
    };

    return { graph, nodeCoords };
}

/**
 * Calculates the shortest delivery route using Dijkstra algorithm.
 *
 * @param {Object} shopCoords - { latitude, longitude }
 * @param {Object} customerCoords - { latitude, longitude }
 * @returns {Object} Route result with distance, path, and coordinate sequence for Leaflet
 */
export function calculateDeliveryRoute(shopCoords, customerCoords) {
    if (!shopCoords || shopCoords.latitude === undefined || shopCoords.longitude === undefined) {
        throw new Error("Shop coordinates are missing or invalid");
    }
    if (!customerCoords || customerCoords.latitude === undefined || customerCoords.longitude === undefined) {
        throw new Error("Customer delivery coordinates are missing or invalid");
    }

    // Build road network graph
    const { graph, nodeCoords } = buildRoadNetwork(shopCoords, customerCoords);

    // Run Dijkstra algorithm
    const dijkstraResult = dijkstra(graph, "Shop", "Customer");

    if (!dijkstraResult || dijkstraResult.distance === Infinity || !dijkstraResult.path || dijkstraResult.path.length === 0) {
        throw new Error("No route found between Shop and Customer");
    }

    // Map path nodes to geographic details
    const pathDetails = dijkstraResult.path.map((nodeName) => {
        const info = nodeCoords[nodeName] || {
            name: nodeName,
            latitude: 0,
            longitude: 0,
        };
        return {
            node: nodeName,
            name: info.name || nodeName,
            latitude: info.latitude,
            longitude: info.longitude,
        };
    });

    // Leaflet Polyline expects array of [latitude, longitude] pairs
    const coordinates = pathDetails.map((item) => [item.latitude, item.longitude]);

    return {
        success: true,
        distance: Number(dijkstraResult.distance.toFixed(2)),
        unit: "km",
        path: dijkstraResult.path,
        pathDetails,
        coordinates,
    };
}

export default {
    calculateHaversineDistance,
    buildRoadNetwork,
    calculateDeliveryRoute,
    DEFAULT_ROAD_NODES,
};
