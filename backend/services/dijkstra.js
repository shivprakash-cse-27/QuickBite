// dijkstra.js

function dijkstra(graph, start, end) {
    // -----------------------------------
    // 1. Distance and previous node setup
    // -----------------------------------
    const distances = {};
    const previous = {};
    const visited = new Set();

    for (const node in graph) {
        distances[node] = Infinity;
        previous[node] = null;
    }

    // Starting point distance = 0
    distances[start] = 0;

    // -----------------------------------
    // 2. Find shortest distance
    // -----------------------------------
    while (true) {
        let currentNode = null;

        // Find the unvisited node
        // having the smallest distance
        for (const node in graph) {
            if (
                !visited.has(node) &&
                (
                    currentNode === null ||
                    distances[node] < distances[currentNode]
                )
            ) {
                currentNode = node;
            }
        }

        // No reachable node left
        if (
            currentNode === null ||
            distances[currentNode] === Infinity
        ) {
            break;
        }

        // Destination reached
        if (currentNode === end) {
            break;
        }

        visited.add(currentNode);

        // -----------------------------------
        // 3. Check all neighbours
        // -----------------------------------
        for (const neighbour in graph[currentNode]) {
            const edgeDistance =
                graph[currentNode][neighbour];

            const newDistance =
                distances[currentNode] + edgeDistance;

            // Found a shorter path
            if (newDistance < distances[neighbour]) {
                distances[neighbour] = newDistance;
                previous[neighbour] = currentNode;
            }
        }
    }

    // -----------------------------------
    // 4. Build shortest path
    // -----------------------------------
    const path = [];

    let currentNode = end;

    while (currentNode !== null) {
        path.unshift(currentNode);
        currentNode = previous[currentNode];
    }

    // -----------------------------------
    // 5. Return result
    // -----------------------------------
    return {
        distance: distances[end],
        path
    };
}

export default dijkstra;