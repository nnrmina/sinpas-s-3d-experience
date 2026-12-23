export type ApartmentTypeCode = '3S' | '2S' | '1S59' | '1S58' | '1K';

export interface ProjectMetric {
  value: string;
  label: string;
}

export interface SelectableFloor {
  floorNumber: string; // e.g. '03', '06', '10', '15'
  floorIndex: number;
  block: 'A' | 'B';
  elevationY: number; // Exact Y height on 3D exterior building (meters)
  defaultDesign: ApartmentTypeCode;
  areaSqm: string;
  bedrooms: string;
  orientation: string;
  status: string;
  modelUrl: string;
}

export interface TourStop {
  id: string;
  roomId: string; // e.g. 'R1', 'R2', ...
  roomName: string;
  title: string;
  description: string;
  tags: string[];
  /** Normalized progress t along the CatmullRomCurve3 spline [0..1] */
  t: number;
  tStart: number;
  tEnd: number;
  /** 3D camera position [x, y, z] in apartment local meters */
  position: [number, number, number];
  /** 3D camera lookAt target [x, y, z] in apartment local meters */
  target: [number, number, number];
  /** Optional hotspot position in Dollhouse mode */
  hotspot?: [number, number, number];
}

export interface ApartmentTypeConfig {
  code: ApartmentTypeCode;
  name: string;
  nameAz: string;
  totalArea: string;
  livingArea: string;
  loggiaArea: string;
  bedrooms: string;
  dimensions: string;
  stops: TourStop[];
  /** Intermediate spline control points for smooth wall-free routing */
  splinePositions: [number, number, number][];
  splineTargets: [number, number, number][];
}

export interface ProjectConfig {
  brandName: string;
  brandSubtitle: string;
  location: string;
  heroHeadline: [string, string, string];
  heroSubtitle: string;
  metrics: ProjectMetric[];
  exteriorModelUrl: string;
  exteriorFallback: boolean;
  apartmentFallback: boolean;
  totalFloors: number;
  podiumHeight: number;
  floorHeight: number;
  floors: SelectableFloor[];
  apartments: Record<ApartmentTypeCode, ApartmentTypeConfig>;
}

const EYE_Y = 1.55;

export const projectConfig: ProjectConfig = {
  brandName: 'SİNPAŞ S',
  brandSubtitle: 'SUMQAYIT · 20 YANVAR',
  location: 'Sumqayıt, 20 Yanvar küçəsi',
  heroHeadline: ['SİNPAŞ S', 'YENİ HƏYAT', 'TƏRZİ'],
  heroSubtitle:
    'Kompleks açıq krem rəngli daş fasadlı iki 15 mərtəbəli blokdan ibarətdir. Geniş pəncərələr və 3,30 m hündürlüyündə tavanlar studiya tipli mənzillərə işıq və genişlik bəxş edir.',
  metrics: [
    { value: '15', label: 'MƏRTƏBƏ' },
    { value: '196', label: 'MƏNZİL' },
    { value: '2', label: 'BLOK (A VƏ B)' },
    { value: '3,30 m', label: 'TAVAN HÜNDÜRLÜYÜ' },
  ],
  exteriorModelUrl: '/models/building_exterior.glb',
  exteriorFallback: true,
  apartmentFallback: true,
  totalFloors: 15,
  podiumHeight: 5.2,
  floorHeight: 3.5,
  floors: Array.from({ length: 14 }, (_, idx) => {
    const floorIndex = idx + 2; // Floors 2..15 (1st floor is commercial podium)
    const floorNumber = String(floorIndex).padStart(2, '0');
    const isUpper = floorIndex >= 10;
    const defaultDesign: ApartmentTypeCode =
      floorIndex >= 10 ? '3S' : floorIndex >= 6 ? '2S' : '1S59';
    return {
      floorNumber,
      floorIndex,
      block: floorIndex % 2 === 0 ? 'B' : 'A',
      elevationY: 5.2 + (floorIndex - 2) * 3.5 + 1.75,
      defaultDesign,
      areaSqm:
        defaultDesign === '3S'
          ? '77,54 m²'
          : defaultDesign === '2S'
            ? '67,33 m²'
            : '59,15 m²',
      bedrooms:
        defaultDesign === '3S'
          ? '3-Room Studio'
          : defaultDesign === '2S'
            ? '2-Room Studio'
            : '1-Room Studio',
      orientation:
        floorIndex === 15
          ? 'Top Floor Panorama'
          : isUpper
            ? 'Corner Dual Aspect'
            : 'Courtyard & Avenue',
      status: floorIndex === 15 ? 'Featured' : 'Available',
      modelUrl: `/models/apartment_level_${floorNumber}.glb`,
    };
  }),
  apartments: {
    '3S': {
      code: '3S',
      name: '3-Room Studio',
      nameAz: '3 otaqlı studiya',
      totalArea: '77,54 m²',
      livingArea: '56,42 m²',
      loggiaArea: '5,60 m²',
      bedrooms: '2 Bedrooms + Studio',
      dimensions: '7.84 × 10.44 m',
      // Carefully routed through real 3S doorways:
      // R1 Studiya x[-0.59, 3.59] z[-4.91, 1.67]
      // D3 (R1 <-> R5): (-0.64, 1.11)
      // R5 Dəhliz x[-2.0, -0.69] z[0.53, 2.91]
      // R4 Holl x[-3.74, -0.69] z[2.91, 5.07] (open to R5)
      // D5 (R3 <-> R5): (-1.33, 0.48)
      // R3 Bedroom x[-3.74, -0.69] z[-3.23, 0.43]
      // D4 (R2 <-> R5): (-0.64, 2.58)
      // R2 Bedroom x[-0.59, 3.30] z[1.77, 5.07]
      // D6 (R6 <-> R5): (-2.05, 1.67)
      // R6 Bathroom x[-3.74, -2.10] z[0.53, 2.47]
      stops: [
        {
          id: 'living',
          roomId: 'R1',
          roomName: 'Studiya · Living',
          title: 'Oak, charcoal textile and daylight',
          description:
            'Honey-toned oak parquet and a woven geometric rug anchor the 29,55 m² studio lounge with dual-aspect glazing.',
          tags: ['Honey Oak', 'Charcoal Fabric', 'Walnut'],
          t: 0.0,
          tStart: 0.0,
          tEnd: 0.12,
          position: [2.15, EYE_Y, -0.35],
          target: [0.85, 1.1, -3.15],
          hotspot: [1.4, 0.9, -2.2],
        },
        {
          id: 'corner',
          roomId: 'R7',
          roomName: 'Corner Window & Loggia',
          title: 'Dawn light on two facades',
          description:
            'Tall anthracite-framed windows and a 5,60 m² open loggia with glass balustrade bring soft morning air indoors.',
          tags: ['Open Loggia', 'Graphite Handrail', 'Dual Aspect'],
          t: 0.14,
          tStart: 0.12,
          tEnd: 0.25,
          position: [1.35, EYE_Y, -3.45],
          target: [-1.8, 1.35, -4.35],
          hotspot: [-2.25, 0.9, -4.2],
        },
        {
          id: 'dining',
          roomId: 'R1',
          roomName: 'Dining Area',
          title: 'A table for four by the glass',
          description:
            'Positioned beside the main facade window, the warm oak dining setting bridges the lounge and culinary wall.',
          tags: ['Solid Oak', 'Charcoal Seating', 'Natural Light'],
          t: 0.28,
          tStart: 0.25,
          tEnd: 0.39,
          position: [2.45, EYE_Y, -1.65],
          target: [1.95, 1.05, 0.35],
          hotspot: [2.35, 0.9, -0.4],
        },
        {
          id: 'kitchen',
          roomId: 'R1',
          roomName: 'Kitchen Line',
          title: 'Matte white lacquer and dark stone',
          description:
            'Minimalist white cabinetry paired with a deep charcoal stone worktop keeps the open studio serene and uncluttered.',
          tags: ['Matte Lacquer', 'Dark Stone', 'Integrated Appliances'],
          t: 0.42,
          tStart: 0.39,
          tEnd: 0.53,
          position: [1.15, EYE_Y, 0.55],
          target: [2.85, 1.15, 0.85],
          hotspot: [2.6, 0.9, 1.0],
        },
        {
          id: 'hallway',
          roomId: 'R4',
          roomName: 'Entry Hall & Corridor',
          title: 'Arrive on light stone and walnut',
          description:
            'A continuous 10,96 m² stone-paved hall and corridor with custom walnut joinery distributes every private room.',
          tags: ['Light Stone', 'Walnut Joinery', 'Open Flow'],
          t: 0.57,
          tStart: 0.53,
          tEnd: 0.68,
          position: [-1.35, EYE_Y, 2.35],
          target: [-2.45, 1.25, 4.15],
          hotspot: [-2.2, 0.9, 3.9],
        },
        {
          id: 'bedroom-secondary',
          roomId: 'R3',
          roomName: 'Bedroom II',
          title: 'A quiet room opening to the loggia',
          description:
            'Set along the serene wing with direct loggia access, 12,70 m² of balanced space for rest or a private study.',
          tags: ['Direct Loggia', 'Built-in Wardrobe', 'Acoustic Calm'],
          t: 0.72,
          tStart: 0.68,
          tEnd: 0.82,
          position: [-1.55, EYE_Y, -0.65],
          target: [-2.45, 1.0, -2.35],
          hotspot: [-2.2, 0.9, -1.4],
        },
        {
          id: 'bedroom-master',
          roomId: 'R2',
          roomName: 'Master Bedroom',
          title: 'Generous proportions above the city',
          description:
            '14,17 m² master suite with wide facade glazing, charcoal upholstered bed, petrol-blue linens, and full-height storage.',
          tags: ['Wide Glazing', 'Honey Oak', 'Full Wardrobe'],
          t: 0.86,
          tStart: 0.82,
          tEnd: 0.94,
          position: [0.35, EYE_Y, 2.85],
          target: [2.15, 1.05, 3.65],
          hotspot: [1.35, 0.9, 3.4],
        },
        {
          id: 'bathroom',
          roomId: 'R6',
          roomName: 'Bathroom (S/q)',
          title: 'Warm stone tile, light and water',
          description:
            '4,56 m² sanctuary finished in warm grey stone tiles with built-in bath, sculptural vanity, and integrated laundry.',
          tags: ['Warm Stone Tile', 'Built-in Bath', 'Backlit Mirror'],
          t: 1.0,
          tStart: 0.94,
          tEnd: 1.0,
          position: [-2.35, EYE_Y, 1.62],
          target: [-3.35, 1.05, 1.25],
          hotspot: [-2.9, 0.9, 1.5],
        },
      ],
      splinePositions: [
        [2.15, EYE_Y, -0.35], // 0: Living
        [1.95, EYE_Y, -2.25], // through R1
        [1.35, EYE_Y, -3.45], // 1: Corner/Loggia view
        [2.45, EYE_Y, -1.65], // 2: Dining
        [1.15, EYE_Y, 0.55], // 3: Kitchen
        [0.05, EYE_Y, 1.11], // approach D3 doorway
        [-0.95, EYE_Y, 1.11], // pass through D3 into R5 corridor
        [-1.35, EYE_Y, 2.35], // 4: Hallway / Holl
        [-1.33, EYE_Y, 0.95], // approach D5 doorway
        [-1.55, EYE_Y, -0.65], // 5: Bedroom II (R3)
        [-1.33, EYE_Y, 0.95], // exit D5 back to R5
        [-1.15, EYE_Y, 2.45], // move to D4 doorway
        [0.35, EYE_Y, 2.85], // 6: Master Bedroom (R2)
        [-1.15, EYE_Y, 2.25], // return through D4 to R5
        [-1.85, EYE_Y, 1.67], // approach D6 bathroom door
        [-2.35, EYE_Y, 1.62], // 7: Bathroom (R6)
      ],
      splineTargets: [
        [0.85, 1.1, -3.15],
        [0.4, 1.15, -3.8],
        [-1.8, 1.35, -4.35],
        [1.95, 1.05, 0.35],
        [2.85, 1.15, 0.85],
        [-1.2, 1.3, 1.2],
        [-1.5, 1.3, 2.8],
        [-2.45, 1.25, 4.15],
        [-1.8, 1.15, -0.6],
        [-2.45, 1.0, -2.35],
        [-1.2, 1.25, 2.2],
        [0.6, 1.2, 2.9],
        [2.15, 1.05, 3.65],
        [-1.8, 1.2, 1.75],
        [-2.8, 1.1, 1.5],
        [-3.35, 1.05, 1.25],
      ],
    },
    '2S': {
      code: '2S',
      name: '2-Room Studio',
      nameAz: '2 otaqlı studiya',
      totalArea: '67,33 m²',
      livingArea: '47,45 m²',
      loggiaArea: '4,85 m²',
      bedrooms: '1 Bedroom + Studio',
      dimensions: '6.65 × 10.44 m',
      stops: [
        {
          id: 'living',
          roomId: 'R1',
          roomName: 'Studiya · Living',
          title: 'Deep 8-meter studio volume',
          description:
            'An expansive 29,50 m² living-dining-kitchen volume lined with warm honey oak planks and soft daylight.',
          tags: ['Honey Oak', 'Charcoal Sofa', '8m Depth'],
          t: 0.0,
          tStart: 0.0,
          tEnd: 0.2,
          position: [-1.55, EYE_Y, 1.62],
          target: [-1.68, .89, -1.43],
          hotspot: [-1.6, 0.9, -0.8],
        },
        {
          id: 'loggia',
          roomId: 'R6',
          roomName: 'Open Loggia',
          title: 'Private outdoor lounge',
          description:
            '4,85 m² recessed loggia connecting both the studio and master bedroom through glazed doors.',
          tags: ['Porcelain Tile', 'Glass Balustrade', 'Dual Access'],
          t: 0.22,
          tStart: 0.2,
          tEnd: 0.38,
          position: [-1.6, EYE_Y, -2.6],
          target: [-1.6, 1.25, -4.4],
          hotspot: [-1.69, 0.9, -4.12],
        },
        {
          id: 'kitchen',
          roomId: 'R1',
          roomName: 'Kitchen & Dining',
          title: 'Clean culinary composition',
          description:
            'Matte white lacquer cabinets and dark stone counters frame the 4-seat solid oak dining area.',
          tags: ['White Lacquer', 'Dark Stone', 'Solid Oak'],
          t: 0.42,
          tStart: 0.38,
          tEnd: 0.58,
          position: [-1.35, EYE_Y, 1.45],
          target: [-2.15, 1.15, 3.85],
          hotspot: [-1.7, 0.9, 3.1],
        },
        {
          id: 'hall',
          roomId: 'R3',
          roomName: 'Entry Hall',
          title: 'Light stone arrival gallery',
          description:
            '10,71 m² combined hall and corridor with walnut wardrobe storage and generous circulation.',
          tags: ['Light Stone', 'Walnut Joinery'],
          t: 0.64,
          tStart: 0.58,
          tEnd: 0.76,
          position: [0.85, EYE_Y, 2.55],
          target: [2.1, 1.2, 4.1],
          hotspot: [1.63, 0.9, 3.98],
        },
        {
          id: 'bedroom',
          roomId: 'R2',
          roomName: 'Master Bedroom',
          title: '17,95 m² suite with study corner',
          description:
            'Exceptionally spacious bedroom featuring a dedicated desk zone, reading armchair, and wide facade window.',
          tags: ['Study Corner', 'Wide Glazing', 'Honey Oak'],
          t: 0.84,
          tStart: 0.76,
          tEnd: 0.92,
          position: [1.15, EYE_Y, -0.65],
          target: [2.05, .95, -3.4],
          hotspot: [1.63, 0.9, -2.22],
        },
        {
          id: 'bathroom',
          roomId: 'R5',
          roomName: 'Bathroom (S/q)',
          title: 'Warm stone bath sanctuary',
          description:
            '4,32 m² bathroom with full-size bath, warm grey tiles, and integrated washing machine.',
          tags: ['Warm Grey Tile', 'Full Bath'],
          t: 1.0,
          tStart: 0.92,
          tEnd: 1.0,
          position: [1.75, EYE_Y, 1.65],
          target: [2.75, 1.05, 1.35],
          hotspot: [2.3, 0.9, 1.52],
        },
      ],
      splinePositions: [
        [-1.65, EYE_Y, 0.35],
        [-1.6, EYE_Y, -2.6],
        [-1.35, EYE_Y, 1.45],
        [-0.4, EYE_Y, 2.55],
        [0.85, EYE_Y, 2.55],
        [0.75, EYE_Y, 0.85],
        [1.15, EYE_Y, -0.65],
        [0.85, EYE_Y, 1.65],
        [1.75, EYE_Y, 1.65],
      ],
      splineTargets: [
        [-1.7, 1.1, -2.5],
        [-1.6, 1.25, -4.4],
        [-2.15, 1.15, 3.85],
        [0.8, 1.2, 2.6],
        [2.1, 1.2, 4.1],
        [1.3, 1.15, -1.2],
        [1.85, 1.05, -3.4],
        [1.9, 1.15, 1.6],
        [2.75, 1.05, 1.35],
      ],
    },
    '1S59': {
      code: '1S59',
      name: '1-Room Studio (59 m²)',
      nameAz: '1 otaqlı studiya',
      totalArea: '59,15 m²',
      livingArea: '46,80 m²',
      loggiaArea: '4,65 m²',
      bedrooms: '1 Bedroom + Studio',
      dimensions: '6.79 × 8.92 m',
      stops: [
        {
          id: 'studio',
          roomId: 'R1',
          roomName: 'Studiya',
          title: '30,90 m² sunlit studio',
          description:
            'Generous living, dining, and kitchen space spanning the full 8,2 m depth of the residence.',
          tags: ['Honey Oak', 'Open Kitchen', 'Wide Window'],
          t: 0.0,
          tStart: 0.0,
          tEnd: 0.3,
          position: [1.55, EYE_Y, -0.5],
          target: [1.6, 1.1, 2.8],
          hotspot: [1.58, 0.9, 0.15],
        },
        {
          id: 'loggia',
          roomId: 'R5',
          roomName: 'Loggia',
          title: 'Open air terrace',
          description: '4,65 m² outdoor loggia shared between the studio and bedroom.',
          tags: ['Porcelain Tile', 'Graphite Rail'],
          t: 0.33,
          tStart: 0.3,
          tEnd: 0.55,
          position: [1.2, EYE_Y, 2.9],
          target: [-1.8, 1.2, 3.4],
          hotspot: [-1.81, 0.9, 3.44],
        },
        {
          id: 'bedroom',
          roomId: 'R2',
          roomName: 'Bedroom',
          title: '15,90 m² private suite',
          description: 'Calm bedroom with full-size bed, wardrobe wall, and direct loggia light.',
          tags: ['Honey Oak', 'Built-in Wardrobe'],
          t: 0.68,
          tStart: 0.55,
          tEnd: 0.85,
          position: [-1.2, EYE_Y, -1.4],
          target: [-2.1, 1.05, 1.1],
          hotspot: [-1.72, 0.9, 0.21],
        },
        {
          id: 'bathroom',
          roomId: 'R4',
          roomName: 'Bathroom (S/q)',
          title: 'Walk-in shower & warm stone',
          description: '4,14 m² bathroom with walk-in glass shower and minimalist vanity.',
          tags: ['Walk-in Shower', 'Warm Stone'],
          t: 1.0,
          tStart: 0.85,
          tEnd: 1.0,
          position: [-1.75, EYE_Y, -3.15],
          target: [-2.85, 1.05, -3.05],
          hotspot: [-2.49, 0.9, -3.07],
        },
      ],
      splinePositions: [
        [1.55, EYE_Y, -0.5],
        [1.2, EYE_Y, 2.9],
        [0.8, EYE_Y, -2.5],
        [-0.85, EYE_Y, -2.85],
        [-1.2, EYE_Y, -1.4],
        [-0.95, EYE_Y, -3.1],
        [-1.75, EYE_Y, -3.15],
      ],
      splineTargets: [
        [1.6, 1.1, 2.8],
        [-1.8, 1.2, 3.4],
        [0.1, 1.2, -2.9],
        [-1.2, 1.2, -1.8],
        [-2.1, 1.05, 1.1],
        [-1.8, 1.15, -3.1],
        [-2.85, 1.05, -3.05],
      ],
    },
    '1S58': {
      code: '1S58',
      name: '1-Room Studio (58 m²)',
      nameAz: '1 otaqlı studiya',
      totalArea: '57,86 m²',
      livingArea: '46,00 m²',
      loggiaArea: '4,50 m²',
      bedrooms: '1 Bedroom + Studio',
      dimensions: '6.70 × 9.06 m',
      stops: [
        {
          id: 'studio',
          roomId: 'R1',
          roomName: 'Studiya',
          title: '30,80 m² open studio',
          description: 'Bright studio with wide 2,29 m facade window and clean kitchen wall.',
          tags: ['Honey Oak', 'Wide Glazing'],
          t: 0.0,
          tStart: 0.0,
          tEnd: 0.35,
          position: [-1.55, EYE_Y, 0.6],
          target: [-1.6, 1.1, -2.8],
          hotspot: [-1.62, 0.9, -0.15],
        },
        {
          id: 'bedroom',
          roomId: 'R2',
          roomName: 'Bedroom',
          title: '15,20 m² serene bedroom',
          description: 'Private bedroom opening onto the 4,50 m² loggia.',
          tags: ['Loggia Access', 'Honey Oak'],
          t: 0.65,
          tStart: 0.35,
          tEnd: 0.82,
          position: [1.1, EYE_Y, 1.1],
          target: [1.9, 1.05, -1.8],
          hotspot: [1.64, 0.9, -0.34],
        },
        {
          id: 'bathroom',
          roomId: 'R4',
          roomName: 'Bathroom (S/q)',
          title: 'Compact stone bathroom',
          description: '3,91 m² efficiently planned bathroom with glass shower.',
          tags: ['Warm Stone', 'Glass Shower'],
          t: 1.0,
          tStart: 0.82,
          tEnd: 1.0,
          position: [1.75, EYE_Y, 3.08],
          target: [2.75, 1.05, 3.0],
          hotspot: [2.39, 0.9, 3.03],
        },
      ],
      splinePositions: [
        [-1.55, EYE_Y, 0.6],
        [-1.2, EYE_Y, 2.7],
        [0.8, EYE_Y, 2.85],
        [1.1, EYE_Y, 1.1],
        [0.95, EYE_Y, 3.05],
        [1.75, EYE_Y, 3.08],
      ],
      splineTargets: [
        [-1.6, 1.1, -2.8],
        [0.1, 1.2, 2.85],
        [1.1, 1.2, 1.2],
        [1.9, 1.05, -1.8],
        [1.9, 1.1, 3.05],
        [2.75, 1.05, 3.0],
      ],
    },
    '1K': {
      code: '1K',
      name: '1-Room Classic (59 m²)',
      nameAz: '1 otaqlı (ayrı mətbəx)',
      totalArea: '58,72 m²',
      livingArea: '24,55 m²',
      loggiaArea: '4,65 m²',
      bedrooms: 'Living Room + Separate Kitchen',
      dimensions: '6.79 × 8.98 m',
      stops: [
        {
          id: 'living',
          roomId: 'R1',
          roomName: 'Living Room',
          title: '24,55 m² dedicated living room',
          description: 'Classic separate living room with wide facade glazing and loggia door.',
          tags: ['Honey Oak', 'Separate Layout'],
          t: 0.0,
          tStart: 0.0,
          tEnd: 0.35,
          position: [-1.45, EYE_Y, -0.6],
          target: [-1.6, 1.1, 2.8],
          hotspot: [-1.61, 0.9, 0.9],
        },
        {
          id: 'kitchen',
          roomId: 'R2',
          roomName: 'Separate Kitchen',
          title: '16,35 m² eat-in kitchen',
          description: 'Full-scale separate kitchen with warm stone tiles, dining table, and loggia access.',
          tags: ['Separate Kitchen', 'Stone Tile', 'Loggia'],
          t: 0.65,
          tStart: 0.35,
          tEnd: 0.82,
          position: [1.35, EYE_Y, -1.1],
          target: [1.85, 1.1, 2.0],
          hotspot: [1.7, 0.9, 0.1],
        },
        {
          id: 'bathroom',
          roomId: 'R4',
          roomName: 'Bathroom & Storage',
          title: '4,56 m² bath + 3,61 m² storage',
          description: 'Dedicated walk-in storage room (Saxlanc) and warm stone bathroom off the central hall.',
          tags: ['Walk-in Storage', 'Warm Stone Tile'],
          t: 1.0,
          tStart: 0.82,
          tEnd: 1.0,
          position: [-1.15, EYE_Y, -3.55],
          target: [-2.35, 1.05, -3.45],
          hotspot: [-1.95, 0.9, -3.45],
        },
      ],
      splinePositions: [
        [-1.45, EYE_Y, -0.6],
        [-0.4, EYE_Y, -2.5],
        [0.4, EYE_Y, -3.2],
        [1.35, EYE_Y, -1.1],
        [0.2, EYE_Y, -3.4],
        [-1.15, EYE_Y, -3.55],
      ],
      splineTargets: [
        [-1.6, 1.1, 2.8],
        [0.2, 1.2, -3.1],
        [1.2, 1.2, -1.4],
        [1.85, 1.1, 2.0],
        [-1.3, 1.15, -3.5],
        [-2.35, 1.05, -3.45],
      ],
    },
  },
};
