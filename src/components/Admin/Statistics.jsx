import React, { useState, useEffect } from 'react';
import './Admin.css';
import { useApi } from '../../hooks/useApi';

const Statistics = ({ token }) => {
  const { request } = useApi();
  const [stats, setStats] = useState(null);
  const [period, setPeriod] = useState('month');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadStatistics();
  }, [period]);

  const loadStatistics = async () => {
    setIsLoading(true);
    setError('');
    try {
      const result = await request(`/api/admin/statistics?period=${period}`, {
        headers: { 'x-admin-token': token }
      });
      setStats(result.statistics);
    } catch (error) {
      console.error('Ошибка загрузки статистики:', error);
      setError('Не удалось загрузить статистику');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportCSV = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/admin/export-orders', {
        headers: { 'x-admin-token': token }
      });
      if (!response.ok) throw new Error('Ошибка экспорта');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `orders_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      alert('Ошибка экспорта: ' + error.message);
    }
  };

  if (isLoading) return <div className="admin-loading">Загрузка статистики...</div>;
  if (error) return <div className="admin-error">⚠️ {error}</div>;
  if (!stats) return null;

  const maxRevenue = Math.max(...stats.salesByDay.map(d => d.revenue), 1);
  const maxCategoryRevenue = Math.max(...stats.salesByCategory.map(c => c.revenue), 1);

  return (
    <div className="statistics-container">
      <div className="stats-header">
        <h2 className="admin-title">📊 Статистика продаж</h2>
        <div className="stats-controls">
          <select 
            className="period-select" 
            value={period} 
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option value="week">Неделя</option>
            <option value="month">Месяц</option>
            <option value="year">Год</option>
          </select>
          <button className="export-btn" onClick={handleExportCSV}>
            📥 Экспорт CSV
          </button>
        </div>
      </div>

      {/* Сводные карточки */}
      <div className="stats-summary-grid">
        <div className="stat-card revenue">
          <div className="stat-icon">💰</div>
          <div className="stat-info">
            <div className="stat-label">Выручка</div>
            <div className="stat-value">{stats.summary.totalRevenue.toLocaleString('ru-RU')} ₽</div>
          </div>
        </div>
        <div className="stat-card orders">
          <div className="stat-icon">📦</div>
          <div className="stat-info">
            <div className="stat-label">Заказы</div>
            <div className="stat-value">{stats.summary.totalOrders}</div>
          </div>
        </div>
        <div className="stat-card average">
          <div className="stat-icon"></div>
          <div className="stat-info">
            <div className="stat-label">Средний чек</div>
            <div className="stat-value">{stats.summary.averageOrderValue.toLocaleString('ru-RU')} ₽</div>
          </div>
        </div>
        <div className="stat-card completed">
          <div className="stat-icon">✅</div>
          <div className="stat-info">
            <div className="stat-label">Доставлено</div>
            <div className="stat-value">{stats.summary.completedOrders}</div>
          </div>
        </div>
      </div>

      {/* График продаж по дням */}
      <div className="stats-chart-section">
        <h3 className="chart-title">📈 Продажи по дням</h3>
        {stats.salesByDay.length === 0 ? (
          <div className="empty-chart">Нет данных за выбранный период</div>
        ) : (
          <div className="bar-chart">
            {stats.salesByDay.map((day, index) => (
              <div key={index} className="bar-item">
                <div className="bar-wrapper">
                  <div 
                    className="bar-fill" 
                    style={{ height: `${(day.revenue / maxRevenue) * 100}%` }}
                    title={`${day.revenue.toLocaleString('ru-RU')} ₽ (${day.orders} заказов)`}
                  />
                </div>
                <div className="bar-label">{day.date}</div>
                <div className="bar-value">{day.revenue.toLocaleString('ru-RU')} ₽</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Статистика по категориям */}
      <div className="stats-categories-section">
        <h3 className="chart-title">🗂️ Продажи по категориям</h3>
        {stats.salesByCategory.length === 0 ? (
          <div className="empty-chart">Нет данных</div>
        ) : (
          <div className="category-list">
            {stats.salesByCategory.map((cat, index) => (
              <div key={index} className="category-item">
                <div className="category-info">
                  <span className="category-name">{cat.name}</span>
                  <span className="category-quantity">{cat.quantity} шт.</span>
                </div>
                <div className="category-bar-wrapper">
                  <div 
                    className="category-bar-fill"
                    style={{ width: `${(cat.revenue / maxCategoryRevenue) * 100}%` }}
                  />
                </div>
                <div className="category-revenue">{cat.revenue.toLocaleString('ru-RU')} ₽</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Топ товаров */}
      <div className="stats-top-products">
        <h3 className="chart-title"> Топ-10 товаров</h3>
        {stats.topProducts.length === 0 ? (
          <div className="empty-chart">Нет данных</div>
        ) : (
          <div className="top-products-list">
            {stats.topProducts.map((product, index) => (
              <div key={product.id} className="top-product-item">
                <div className="product-rank">#{index + 1}</div>
                <div className="product-info">
                  <div className="product-title">{product.title}</div>
                  <div className="product-quantity">Продано: {product.quantity} шт.</div>
                </div>
                <div className="product-revenue">{product.revenue.toLocaleString('ru-RU')} ₽</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Statistics;