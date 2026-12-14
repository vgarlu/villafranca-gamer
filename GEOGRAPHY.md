# Villafranca · map data

The game reads local vectors from `map-data.js`; there is no map API key or runtime network request. The source area is **Villafranca, Navarra**, from 42.273° to 42.285° N, 1.756° to 1.740° W. Gameplay is restricted to a smaller central rectangle, with surrounding geometry kept for sight lines.

* **Roads**: [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The adapted road layer is available in full as `window.VF_MAP.roads` in [map-data.js](map-data.js) under that license. [Original extract query](https://api.openstreetmap.org/api/0.6/map?bbox=-1.756,42.273,-1.740,42.285). 176 paths, including separate sections of the same street and outlines of pedestrian squares. Names and geometry are sourced; widths are illustrative. Not every alley or footpath is mapped.
* **Buildings**: Gobierno de Navarra, SITNA, Registro de la Riqueza Territorial. [INSPIRE data](https://geoportal.navarra.es/es/inspire) · [terms](https://geoportal.navarra.es/es/idena/descargar) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The independent building layer in `window.VF_MAP.buildings` is an adaptation: 1,468 simplified exterior footprints from 1,267 cadastral records, excluding zero-storey and tiny structures, with courtyards filled. Ordinary eaves are estimated at 3.2 m per reported floor. Landmark heights, facades, roofs, landscaping and the flat terrain are artistic interpretations.
* **Checkpoints**: approximate outdoor approaches to mapped buildings and streets, deliberately offset for play. The Calle Cava 33 entrance was checked against Navarra’s INSPIRE Address service (42.27927877, −1.747457). Santa Eufemia's tower placement is guided by [Tipología de las torres campanario barrocas en Navarra](https://www.culturanavarra.es/uploads/files/PV214-COMPLETA.pdf). The Castillo stop represents the viewpoint area along Calle Castillo, not a surviving castle.

Data retrieved 14 December 2026 UTC. Coordinates use a local flat approximation in metres: `x = (longitude + 1.75074) × 82490`, `z = (42.27907 − latitude) × 111100`. North is up on the map. The route planner uses open ground around footprints, **not** surveyed public access, road safety, steps, railway or terrain restrictions. This is a game, not a pedestrian navigator.

## Place identity (API and lookup keys)

Cross-checked on 14 December 2026. The coordinates below identify the **village centre**; the
GeoNames and Wikidata records identify the surrounding **municipality**, so their representative
points are not the village node. The game uses the village point for the local map relationship
and does not call any API at runtime.

- **Village point:** 42.2774311, −1.7471458 — [OpenStreetMap node 5293442742](https://www.openstreetmap.org/node/5293442742), tagged
  `place=village`, elevation 286 m, name `Villafranca` / `Alesbes` (eu), INE reference 31254000101.
  The rounded reference 42.2774, −1.7471 is the same place to four decimals. It lies inside the
  source extract above and at approximately **(296.5, 182.1)** metres in the local game frame.
- **Open Location Code (Plus Code):** [8CJW77G3+X4](https://plus.codes/8CJW77G3+X4). It decodes to
  42.2774375, −1.7471875 and re-encodes the OSM node point.
- **OpenStreetMap API:** <https://api.openstreetmap.org/api/0.6/node/5293442742.json> (the
  human-readable node page is linked above).
- **GeoNames:** [6359801](https://www.geonames.org/6359801) — municipality record (`ADM3`,
  administrative code 31254); its representative point is the municipal centroid, not the
  village centre.
- **Wikidata:** [Q1912688](https://www.wikidata.org/wiki/Q1912688) — municipality of Navarra,
  Spain. Its P625 coordinate (42.27386491, −1.725587482) is another municipal representative
  point and falls outside the village-scale extract; it should not be substituted for the OSM
  village node. Entity JSON: <https://www.wikidata.org/wiki/Special:EntityData/Q1912688.json>.

These keys are also stored offline as `window.VF_MAP.place` in [map-data.js](map-data.js). Keeping
them in the static extract lets a future refresh or lookup tool reconcile the village node and
the municipality records without introducing a runtime network dependency.

## Optional data refresh

The committed extract is ready to use. To refresh it, download the two source datasets and run the standard-library conversion from the project root. Inspect changed cadastral IDs, check approach points and re-run the geography/navigation tests when refreshing.

```sh
curl -fSL 'https://api.openstreetmap.org/api/0.6/map?bbox=-1.756,42.273,-1.740,42.285' -o /tmp/villafranca.osm
curl -fSL 'https://inspire.navarra.es/services/BU/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=BU:Building&bbox=42.273,-1.756,42.285,-1.740,urn:ogc:def:crs:EPSG::4258&outputFormat=application/json&count=6000' -o /tmp/vfbu.json
python3 tools/geodata.py /tmp/villafranca.osm /tmp/vfbu.json > map-data.js
node --test tests/geo.test.js tests/navigation.test.js
```
