import { gql } from '@apollo/client';

import type { Brand, CylinderSize } from '@/lib/domain-types';

const SIZE_ORDER: CylinderSize[] = [
  '3kg',
  '6kg',
  '13kg',
  '22kg',
  '26.5kg',
  '48kg',
];

const SIZE_SET = new Set<string>(SIZE_ORDER);

const BRAND_COLORS = [
  '#1B4578',
  '#F7941D',
  '#34A853',
  '#EA4335',
  '#7C3AED',
  '#FBBC04',
  '#0891B2',
  '#DB2777',
];

export const LIVE_BRANDS_QUERY = gql`
  query OnboardingBrands {
    allBrands(isActive: true) {
      id
      name
      code
      bcrmComplianceScore
      prices {
        cylinderSize
        refillPriceKes
      }
    }
  }
`;

export type LiveBrandRow = {
  id: string;
  name: string;
  code: string;
  bcrmComplianceScore: number | null;
  prices: { cylinderSize: string; refillPriceKes: string }[] | null;
};

export type LiveBrandsResult = {
  allBrands: LiveBrandRow[];
};

function colorForBrand(code: string, name: string) {
  let hash = 0;
  for (const char of code || name) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return BRAND_COLORS[hash % BRAND_COLORS.length];
}

export function normalizeCylinderSize(value: string): CylinderSize | null {
  let normalized = value;
  if (normalized.startsWith('A_')) normalized = normalized.slice(2);
  normalized = normalized.toLowerCase().replace(/_/g, '.');
  return SIZE_SET.has(normalized) ? (normalized as CylinderSize) : null;
}

function emptyPrices(): Record<CylinderSize, number> {
  return {
    '3kg': 0,
    '6kg': 0,
    '13kg': 0,
    '22kg': 0,
    '26.5kg': 0,
    '48kg': 0,
  };
}

export function mapLiveBrands(
  rows: LiveBrandRow[] | null | undefined,
): Brand[] {
  return (rows ?? []).map((row) => {
    const prices = emptyPrices();
    for (const price of row.prices ?? []) {
      const size = normalizeCylinderSize(price.cylinderSize);
      if (size) {
        prices[size] = Number(price.refillPriceKes);
      }
    }
    return {
      id: String(row.id),
      name: row.name,
      code: row.code,
      color: colorForBrand(row.code, row.name),
      compliance: row.bcrmComplianceScore ?? 0,
      prices,
    };
  });
}

export function sizesWithPrices(
  brands: Brand[],
  fallback: CylinderSize[],
): CylinderSize[] {
  const available = new Set<CylinderSize>();
  for (const brand of brands) {
    for (const size of SIZE_ORDER) {
      if (brand.prices[size] > 0) available.add(size);
    }
  }
  const ordered = SIZE_ORDER.filter((size) => available.has(size));
  return ordered.length ? ordered : fallback;
}
