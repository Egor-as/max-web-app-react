// src/config.js
// Конфигурация API в зависимости от окружения

// 1. Берем адрес из .env, если он там есть (приоритет №1)
// 2. Иначе проверяем, локальная ли это разработка
// 3. Иначе используем Tailscale IP как основной рабочий вариант

const envApiUrl = process.env.REACT_APP_API_URL;
const isDevelopment = window.location.hostname === 'localhost' || process.env.REACT_APP_DEV_MODE === 'true';

export const API_BASE_URL = envApiUrl 
  ? envApiUrl 
  : (isDevelopment 
      ? 'http://localhost:8000' 
      : 'http://100.106.53.30:8000'); // Tailscale IP (используем http внутри сети Tailscale)

export const API_URLS = {
  categories: `${API_BASE_URL}/api/categories`,
  products: (categoryId) => `${API_BASE_URL}/api/products${categoryId ? `?categoryId=${categoryId}` : ''}`,
  orders: `${API_BASE_URL}/api/orders`,
  createOrder: `${API_BASE_URL}/web-data`
};