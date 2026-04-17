const basemapStreet = 'https://basemap.mapid.io/styles/street-2d-building/style.json?key=69b3a9a44fccf23b9573e636';
const basemapSatellite = 'https://basemap.mapid.io/styles/satellite/style.json?key=69b3a9a44fccf23b9573e636';
const basemapDark = 'https://basemap.mapid.io/styles/dark/style.json?key=69b3a9a44fccf23b9573e636';

const map = new maplibregl.Map({
    container: 'map',
    style: basemapStreet,
    center: [110.8271, -7.5755], 
    zoom: 12
});

// API URLs
const tpaURL = "https://geoserver.mapid.io/layers_new/get_layer?api_key=e70420307d2d4b4391a298d84f4fc404&layer_id=69e1968b0aa92c1c9bae7e4f&project_id=69e1966a1adb68b4b7e6db94";
const bankSampahURL = "https://geoserver.mapid.io/layers_new/get_layer?api_key=e70420307d2d4b4391a298d84f4fc404&layer_id=69e196859bfe4509becd46c9&project_id=69e1966a1adb68b4b7e6db94";
const adminURL = "https://geoserver.mapid.io/layers_new/get_layer?api_key=e70420307d2d4b4391a298d84f4fc404&layer_id=69e197419bfe4509becd60f5&project_id=69e1966a1adb68b4b7e6db94";

let selectedLngLat = null;

map.on('load', () => {
    // 1. Load Batas Administrasi
    fetch(adminURL)
        .then(res => res.json())
        .then(data => {
            map.addSource('admin-solo', { type: 'geojson', data: data });
            map.addLayer({
                'id': 'admin-layer',
                'type': 'line',
                'source': 'admin-solo',
                'paint': {
                    'line-color': '#ff4757',
                    'line-width': 2
                }
            });
        });

    // 2. Load Fasilitas (Bank Sampah)
    fetch(bankSampahURL)
        .then(res => res.json())
        .then(data => {
            const listDiv = document.getElementById("list");

            data.features.forEach((f) => {
                const coords = f.geometry.coordinates;
                const prop = f.properties;
                const nama = prop.nama || prop.NAMA || "Fasilitas Sampah";
                const alamat = prop.alamat || prop.ALAMAT || "Surakarta";

                // Marker
                const popup = new maplibregl.Popup({ offset: 25 })
                    .setHTML(`<b>${nama}</b><br>${alamat}`);

                const marker = new maplibregl.Marker({ color: '#27ae60' })
                    .setLngLat(coords)
                    .setPopup(popup)
                    .addTo(map);

                // Sidebar Item
                const div = document.createElement("div");
                div.className = "item";
                div.innerText = nama;

                div.onclick = () => {
                    map.flyTo({ center: coords, zoom: 15, essential: true });
                    marker.togglePopup();
                    selectedLngLat = coords;
                    drawBuffer(); 
                };
                listDiv.appendChild(div);
            });
        });
});

// Fungsi untuk menggambar Buffer menggunakan Turf.js
function drawBuffer() {
    if (!selectedLngLat) {
        alert("Pilih lokasi fasilitas dulu!");
        return;
    }

    const radiusInMeters = parseFloat(document.getElementById("radius").value);
    const radiusInKilometers = radiusInMeters / 1000;

    // Membuat poligon lingkaran
    const point = turf.point(selectedLngLat);
    const buffered = turf.buffer(point, radiusInKilometers, { units: 'kilometers' });

    const sourceId = 'buffer-source';
    const layerId = 'buffer-layer';

    if (map.getSource(sourceId)) {
        map.getSource(sourceId).setData(buffered);
    } else {
        map.addSource(sourceId, {
            'type': 'geojson',
            'data': buffered
        });

        map.addLayer({
            'id': layerId,
            'type': 'fill',
            'source': sourceId,
            'paint': {
                'fill-color': '#3498db',
                'fill-opacity': 0.3,
                'fill-outline-color': '#2980b9'
            }
        });
    }
}

document.getElementById("btnBuffer").addEventListener("click", drawBuffer);