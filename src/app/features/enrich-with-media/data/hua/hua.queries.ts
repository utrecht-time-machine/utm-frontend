import { EnrichedMediaType, YearRange } from '../enriched-media.models';

export interface BoundingBox {
  south: number;
  north: number;
  west: number;
  east: number;
}

export const PROVINCE_BOUNDS: BoundingBox = { south: 51.93, north: 52.32, west: 4.75, east: 5.6 };

const SAME_LOCATION_TOLERANCE_DEGREES = 0.000001;

const NAMESPACE: Record<EnrichedMediaType, string> = {
  photo: 'https://data.hualab.nl/def/beeldbank/',
  video: 'https://data.hualab.nl/def/film/',
};

const prefixes = (type: EnrichedMediaType) => `PREFIX schema: <https://schema.org/>
PREFIX geo: <http://www.opengis.net/ont/geosparql#>
PREFIX media: <${NAMESPACE[type]}>`;

const stringLiteral = (value: string): string => JSON.stringify(value);

// TODO: remove this rights filter once the HUA data only contains accessible images, or exposes a
// flag telling us whether the image is accessible. Until then, photos with these rights values
// almost always return 404 from the image proxy, so they are excluded up front to keep results and
// counts correct.
const BLOCKED_PHOTO_RIGHTS = [
  'Licentie onbekend 1.0',
  'Gebruikslicentie HUA 1.0',
  'Studiezaal HUA 1.0',
];

const WORKS_WITH_LOCATION: Record<EnrichedMediaType, string> = {
  photo: `?work schema:identifier ?identifier ;
          schema:contentLocation/geo:hasGeometry ?point ;
          media:rightsSource ?rights ;
          schema:associatedMedia ?media .
    FILTER(STR(?rights) NOT IN (${BLOCKED_PHOTO_RIGHTS.map(stringLiteral).join(', ')}))
    ?media schema:thumbnailUrl ?thumbnailUrl ;
           schema:contentUrl ?contentUrl .
    ?point schema:latitude ?lat ;
           schema:longitude ?lon .`,
  video: `?work a ?workType ;
          schema:identifier ?identifier ;
          schema:name ?title ;
          schema:contentLocation/geo:hasGeometry ?point ;
          media:yearEarliest ?yearEarliest ;
          media:yearLatest ?yearLatest .
    ?point schema:latitude ?lat ;
           schema:longitude ?lon .
    VALUES ?workType { schema:Movie schema:Clip }`,
};

const YEARS: Record<EnrichedMediaType, string> = {
  photo: '?work media:yearEarliest ?yearEarliest ; media:yearLatest ?yearLatest .',
  video: '',
};

const coordinate = (value: number) => value.toFixed(7);

const boundsFilter = ({ south, north, west, east }: BoundingBox) =>
  `FILTER(?lat >= ${coordinate(south)} && ?lat <= ${coordinate(north)} && ` +
  `?lon >= ${coordinate(west)} && ?lon <= ${coordinate(east)})`;

const yearsFilter = (type: EnrichedMediaType, { from, to }: YearRange = {}): string => {
  const conditions = [
    from === undefined ? '' : `?yearLatest >= ${Math.floor(from)}`,
    to === undefined ? '' : `?yearEarliest <= ${Math.floor(to)}`,
  ].filter(Boolean);
  return conditions.length ? `${YEARS[type]}\n    FILTER(${conditions.join(' && ')})` : '';
};

export const aggregatedLocationsQuery = (
  type: EnrichedMediaType,
  years?: YearRange,
  bounds: BoundingBox = PROVINCE_BOUNDS,
): string => `${prefixes(type)}
SELECT ?lat ?lon (COUNT(DISTINCT ?identifier) AS ?count) (MIN(?identifier) AS ?previewId)
WHERE {
    ${WORKS_WITH_LOCATION[type]}
    ${boundsFilter(bounds)}
    ${yearsFilter(type, years)}
}
GROUP BY ?lat ?lon`;

export const locationItemsQuery = (
  type: EnrichedMediaType,
  lat: number,
  lon: number,
  limit: number,
  years?: YearRange,
): string => `${prefixes(type)}
SELECT DISTINCT ?identifier
WHERE {
    ${WORKS_WITH_LOCATION[type]}
    ${boundsFilter({
      south: lat - SAME_LOCATION_TOLERANCE_DEGREES,
      north: lat + SAME_LOCATION_TOLERANCE_DEGREES,
      west: lon - SAME_LOCATION_TOLERANCE_DEGREES,
      east: lon + SAME_LOCATION_TOLERANCE_DEGREES,
    })}
    ${yearsFilter(type, years)}
}
LIMIT ${Math.floor(limit)}`;

export const nearbyQuery = (
  type: EnrichedMediaType,
  lat: number,
  lon: number,
  radiusMeters: number,
  limit: number,
  years?: YearRange,
): string => {
  const metersPerDegreeLat = 111320;
  const metersPerDegreeLon = metersPerDegreeLat * Math.cos((lat * Math.PI) / 180);
  const degreesLat = radiusMeters / metersPerDegreeLat;
  const degreesLon = radiusMeters / metersPerDegreeLon;
  return `${prefixes(type)}
SELECT ?identifier (MIN(?squaredMeters) AS ?squaredDistance)
WHERE {
    ${WORKS_WITH_LOCATION[type]}
    ${boundsFilter({
      south: lat - degreesLat,
      north: lat + degreesLat,
      west: lon - degreesLon,
      east: lon + degreesLon,
    })}
    ${yearsFilter(type, years)}
    BIND(((?lat - ${coordinate(lat)}) * ${metersPerDegreeLat}) AS ?northMeters)
    BIND(((?lon - ${coordinate(lon)}) * ${metersPerDegreeLon.toFixed(3)}) AS ?eastMeters)
    BIND((?northMeters * ?northMeters + ?eastMeters * ?eastMeters) AS ?squaredMeters)
    FILTER(?squaredMeters <= ${radiusMeters * radiusMeters})
}
GROUP BY ?identifier
ORDER BY ?squaredDistance
LIMIT ${Math.floor(limit)}`;
};

export const summariesQuery = (type: EnrichedMediaType, ids: string[]): string => `${prefixes(type)}
SELECT ?identifier ?title ?yearEarliest ?yearLatest
WHERE {
    VALUES ?identifier { ${ids.map(stringLiteral).join(' ')} }
    ?work schema:identifier ?identifier ;
          schema:name ?title .
    OPTIONAL { ?work media:yearEarliest ?yearEarliest ; media:yearLatest ?yearLatest }
}`;

const DETAILS_SELECT: Record<EnrichedMediaType, string> = {
  photo: '?description ?dateCreated ?license ?rights',
  video: '?description ?dateCreated ?creator ?license ?startOffset',
};

const DETAILS_OPTIONALS: Record<EnrichedMediaType, string> = {
  photo: `OPTIONAL { ?work media:rightsSource ?rights }
    OPTIONAL { ?work schema:associatedMedia/schema:license ?license }`,
  video: `OPTIONAL { ?work media:creator ?creator }
    OPTIONAL { ?work schema:license ?license }
    OPTIONAL { ?work schema:startOffset ?startOffset }`,
};

export const detailsQuery = (type: EnrichedMediaType, id: string): string => `${prefixes(type)}
SELECT ${DETAILS_SELECT[type]}
WHERE {
    ?work schema:identifier ${stringLiteral(id)} .
    OPTIONAL { ?work schema:description ?description }
    OPTIONAL { ?work schema:dateCreated ?dateCreated }
    ${DETAILS_OPTIONALS[type]}
}
LIMIT 1`;
