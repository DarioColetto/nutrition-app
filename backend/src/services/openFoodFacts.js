import axios from 'axios';
import NodeCache from 'node-cache';
import { env } from '../config/env.js';

const cache = new NodeCache({ stdTTL: 60 * 60, checkperiod: 120 });

// Cliente para el API clásico (lookup por barcode v2).
const http = axios.create({
  baseURL: env.OFF_BASE_URL,
  timeout: 8000,
  headers: { 'User-Agent': env.OFF_USER_AGENT },
});

// Cliente para Search-a-licious (motor de búsqueda nuevo, sin restricciones para anónimos).
// Docs: https://openfoodfacts.github.io/search-a-licious/users/
const searchHttp = axios.create({
  baseURL: 'https://search.openfoodfacts.org',
  timeout: 8000,
  headers: { 'User-Agent': env.OFF_USER_AGENT },
});

/**
 * Mapea un producto de Open Food Facts a un shape estable para el cliente.
 * OFF expone "nutriments" con keys como energy-kcal_100g, proteins_100g, etc.
 * Ver: https://openfoodfacts.github.io/openfoodfacts-server/api/
 */
function mapProduct(product) {
  if (!product) return null;
  const n = product.nutriments || {};

  // Vitaminas y minerales típicos expuestos por OFF (todos por 100g).
  const microKeys = [
    'vitamin-a',
    'vitamin-c',
    'vitamin-d',
    'vitamin-e',
    'vitamin-k',
    'vitamin-b1',
    'vitamin-b2',
    'vitamin-b6',
    'vitamin-b9',
    'vitamin-b12',
    'calcium',
    'iron',
    'magnesium',
    'potassium',
    'zinc',
    'phosphorus',
  ];
  const micros = {};
  for (const k of microKeys) {
    const value = n[`${k}_100g`];
    if (typeof value === 'number') micros[k] = value;
  }

  // brands puede venir como string CSV (API v2) o como array (Search-a-licious).
  let brand;
  if (Array.isArray(product.brands)) {
    brand = product.brands[0]?.trim() || undefined;
  } else if (typeof product.brands === 'string') {
    brand = product.brands.split(',')[0]?.trim() || undefined;
  }

  // product_name puede venir como string o como objeto localizado { en, fr, es, ... }.
  const pickName = (val) => {
    if (typeof val === 'string') return val;
    if (val && typeof val === 'object') {
      return val.es || val.en || val.fr || Object.values(val)[0];
    }
    return undefined;
  };
  const productName =
    pickName(product.product_name) ||
    pickName(product.generic_name) ||
    'Producto sin nombre';

  return {
    barcode: product.code,
    productName,
    brand,
    servingSizeG: Number(product.serving_quantity) || 100,
    imageUrl: product.image_front_small_url || product.image_url || null,
    nutrientsPer100g: {
      calories: n['energy-kcal_100g'] ?? (n.energy_100g ? n.energy_100g / 4.184 : 0),
      proteinG: n.proteins_100g ?? 0,
      carbsG: n.carbohydrates_100g ?? 0,
      fatG: n.fat_100g ?? 0,
      fiberG: n.fiber_100g ?? 0,
      sugarsG: n.sugars_100g ?? 0,
      saturatedFatG: n['saturated-fat_100g'] ?? 0,
      sodiumMg: (n.sodium_100g ?? 0) * 1000,
      micros,
    },
  };
}

export async function searchProducts(query, page = 1, pageSize = 20) {
  const key = `search:${query}:${page}:${pageSize}`;
  const cached = cache.get(key);
  if (cached) return cached;

  // Search-a-licious devuelve hits con la misma forma que un product de OFF.
  // Pedimos solo los campos que necesitamos para mantener la respuesta liviana.
  const fields = [
    'code',
    'product_name',
    'generic_name',
    'brands',
    'serving_quantity',
    'image_front_small_url',
    'image_url',
    'nutriments',
  ].join(',');

  // Search-a-licious es un FastAPI. El path público es /search.
  // Si cambia o devuelve 404/5xx, probamos /api/v1/search como respaldo.
  const tryPaths = ['/search', '/api/v1/search'];
  let data;
  let lastErr;
  for (const path of tryPaths) {
    try {
      const res = await searchHttp.get(path, {
        params: { q: query, page, page_size: pageSize, fields },
      });
      data = res.data;
      lastErr = null;
      break;
    } catch (err) {
      lastErr = err;
      const status = err.response?.status;
      // 404 -> probamos siguiente path. 5xx -> degradamos. Otro -> propagamos.
      if (status === 404) continue;
      if (status >= 500) {
        return { page, pageSize, total: 0, products: [], degraded: true };
      }
      throw err;
    }
  }

  if (!data) {
    if (lastErr) {
      console.warn('[openFoodFacts] search failed on all paths:', lastErr.message);
    }
    return { page, pageSize, total: 0, products: [], degraded: true };
  }

  const products = (data.hits || []).map(mapProduct).filter(Boolean);
  const result = {
    page: data.page ?? page,
    pageSize: data.page_size ?? pageSize,
    total: data.count ?? products.length,
    products,
  };
  cache.set(key, result);
  return result;
}

export async function getProductByBarcode(barcode) {
  const key = `product:${barcode}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const { data } = await http.get(`/api/v2/product/${encodeURIComponent(barcode)}.json`);
  if (data.status !== 1) return null;
  const mapped = mapProduct(data.product);
  cache.set(key, mapped);
  return mapped;
}
