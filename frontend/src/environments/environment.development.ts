export const environment = {
  production: false,
  // URL relativa: las requests salen contra el mismo origen que sirve la app.
  // En dev, ng serve proxiea /api a http://localhost:3000 (ver proxy.conf.json).
  // Así también funciona detrás de cloudflare tunnel sin tocar nada más.
  apiBaseUrl: '/api',
};
