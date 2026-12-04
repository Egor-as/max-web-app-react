import { useState, useCallback } from 'react';

// 🔥 ЖЕСТКО ЗАДАЕМ ПРАВИЛЬНЫЙ АДРЕС СЕРВЕРА
const API_BASE_URL = ''; //Пустая строка обращается к тому же домену где бекенд

export function useApi() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const request = useCallback(async (endpoint, options = {}) => {
    setLoading(true);
    setError(null);

    try {
      let bodyToSend = options.body;
      let headersToSend = { ...(options.headers || {}) };

      // 🔥 КЛЮЧЕВОЕ ИСПРАВЛЕНИЕ: Правильная обработка FormData для фото
      if (options.body instanceof FormData) {
        bodyToSend = options.body;
        // Браузер САМ установит правильный Content-Type с boundary для файлов.
        // Мы удаляем application/json, иначе сервер не увидит данные и вернет {} !
        delete headersToSend['Content-Type'];
      } else if (options.body && typeof options.body === 'object') {
        bodyToSend = JSON.stringify(options.body);
        headersToSend['Content-Type'] = 'application/json';
      }

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        body: bodyToSend,
        headers: headersToSend,
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || `Ошибка сервера: ${response.status}`);
      }

      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { request, loading, error };
}

export { API_BASE_URL };