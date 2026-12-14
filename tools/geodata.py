"""Extract the game's two independent, credited vector layers. See GEOGRAPHY.md."""
import json
import math
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

ORIGIN = [42.27907, -1.75074]
PLACE = {
    'name': 'Villafranca',
    'nameEu': 'Alesbes',
    'coordinates': [42.2774311, -1.7471458],
    'plusCode': '8CJW77G3+X4',
    'osmNode': 5293442742,
    'geonames': 6359801,
    'wikidata': 'Q1912688',
}
POIS = {
    'santa': [-9, 25], 'bobadilla': [16, 27], 'atrio': [-23, 32],
    'carmen': [54, 58], 'fueros': [35, -8], 'plaza': [66, -40],
    'portal': [263, 122], 'cava': [270, -20], 'castillo': [-93, -86],
    'tren': [411, -179],
}
# Navarra building local ID -> game landmark, display name, approximate eaves in m.
LANDMARKS = {
    '254030408A': ('santa', 'Iglesia parroquial de Santa Eufemia', 15),
    '254030409A': ('plaza', 'Ayuntamiento', 10),
    '254030471A': ('bobadilla', 'Palacio de los Bobadilla', 11),
    '254031661A': ('carmen', 'Convento del Carmen', 13),
    '254040292A': ('portal', 'Ermita de la Virgen del Portal', 8),
    '254040018A': ('tren', 'Estación de Villafranca de Navarra', 7),
    '254041652A': ('cava', 'Casa de Cultura', 9),
}
WIDTHS = {'primary': 9, 'secondary': 8, 'tertiary': 7, 'track': 3.6, 'footway': 2,
          'path': 2, 'steps': 2, 'living_street': 4, 'service': 4, 'pedestrian': 4}


def xy(lon, lat):
    return [round((float(lon)-ORIGIN[1])*82490, 1), round((ORIGIN[0]-float(lat))*111100, 1)]


def roads(path):
    root = ET.parse(path).getroot()
    nodes = {n.get('id'): xy(n.get('lon'), n.get('lat')) for n in root.findall('node')}
    for way in root.findall('way'):
        tags = {t.get('k'): t.get('v') for t in way.findall('tag')}
        kind, name = tags.get('highway'), tags.get('name', '')
        if not kind or tags.get('access') == 'private' or kind in ('construction', 'proposed'):
            continue
        points = [nodes[n.get('ref')] for n in way.findall('nd')]
        # OSM supplies complete ways even where they extend well outside the town.
        points = [[x,z] for x,z in points if -480 <= x <= 980 and -750 <= z <= 760]
        if len(points) < 2:
            continue
        width = WIDTHS.get(kind, 5)
        if name == 'Paseo Marqués de Vadillo':
            width = 7
        if tags.get('area') == 'yes':
            width = 3.2
        yield dict(name=name, kind=kind, width=width, points=points, area=tags.get('area')=='yes')


def simplify(points):
    # Prune sub-decimetre cadastre detail to keep street-facing facades continuous.
    p = []
    for pt in points[:-1]:
        if not p or math.dist(p[-1],pt) > 0.2:
            p.append(pt)
    for i in reversed(range(len(p))):
        if len(p) <= 3:
            break
        (x,y), (u,v), (a,b) = p[i-1], p[i], p[(i+1)%len(p)]
        if abs((a-x)*(v-y)-(b-y)*(u-x)) < 0.14*math.hypot(a-x,b-y):
            p.pop(i)
    return p


def buildings(path):
    for feature in json.loads(Path(path).read_text())['features']:
        props = feature['properties']
        local = props['inspireId']['localId']
        levels = props.get('numberOfFloorsAboveGround', 1)
        if not levels:
            continue
        for exterior, *_ in feature['geometry']['coordinates']:
            points = simplify([xy(*p) for p in exterior])
            double_area = sum(x*z2-z*x2 for (x,z),(x2,z2) in zip(points,points[1:]+points[:1]))
            if len(points) < 3 or abs(double_area) < 12:
                continue
            b = dict(name='', kind='building', height=levels*3.2, points=points)
            if local in LANDMARKS and (local != '254040018A' or max(p[1] for p in points) > -200):
                b['landmark'], b['name'], b['height'] = LANDMARKS[local]
            yield b


if __name__ == '__main__':
    src_osm, src_buildings = sys.argv[1:]
    data = dict(origin=ORIGIN, place=PLACE, bounds=dict(left=-240,right=800,top=-360,bottom=520), pois=POIS, roads=list(roads(src_osm)), buildings=list(buildings(src_buildings)))
    print('// Roads © OpenStreetMap contributors (ODbL). Buildings Gobierno de Navarra, SITNA (CC BY 4.0), adapted. See GEOGRAPHY.md.')
    print('window.VF_MAP=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';')
