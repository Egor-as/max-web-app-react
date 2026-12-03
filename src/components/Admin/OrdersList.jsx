import React, { useState, useEffect } from 'react';
import './Admin.css';
import { useApi } from '../../hooks/useApi';
import { useMax } from '../../hooks/useMax';

const OrdersList = ({ token }) => {
  const { request } = useApi();
  const { mx } = useMax();
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [filter, setFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    loadOrders();
  }, []);

  useEffect(() => {
    if (filter === 'all') {
      setFilteredOrders(orders);
    } else {
      setFilteredOrders(orders.filter(o => o.status === filter));
    }
  }, [filter, orders]);

  const loadOrders = async () => {
    setIsLoading(true);
    setError('');
    try {
      const result = await request('/api/admin/orders', {
        headers: { 'x-admin-token': token }
      });
      setOrders(result.orders || []);
    } catch (error) {
      console.error('Ошибка загрузки заказов:', error);
      setError('Не удалось загрузить заказы');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusChange = async (orderNumber, newStatus) => {
    if (mx?.HapticFeedback) mx.HapticFeedback.impactOccurred('medium');
    try {
      await request(`/api/admin/orders/${orderNumber}/status`, {
        method: 'PUT',
        headers: { 'x-admin-token': token },
        body: JSON.stringify({ status: newStatus })
      });
      loadOrders();
      if (selectedOrder?.orderNumber === orderNumber) {
        setSelectedOrder({ ...selectedOrder, status: newStatus });
      }
    } catch (error) {
      setError('Ошибка изменения статуса');
    }
  };

  const getStatusLabel = (status) => {
    const labels = {
      new: '🆕 Новый',
      processing: '⚙️ В обработке',
      paid: '💰 Оплачен',
      shipped: '📦 Отправлен',
      delivered: '✅ Доставлен',
      cancelled: '❌ Отменён'
    };
    return labels[status] || status;
  };

  const getStatusColor = (status) => {
    const colors = {
      new: '#007AFF',
      processing: '#FF9500',
      paid: '#34C759',
      shipped: '#5856D6',
      delivered: '#30D158',
      cancelled: '#FF3B30'
    };
    return colors[status] || '#666';
  };

  if (isLoading) {
    return (
      <div className="loading-state">
        <div className="loading-spinner"></div>
        <p>Загрузка заказов...</p>
      </div>
    );
  }

  if (error) {
    return <div className="admin-error">⚠️ {error}</div>;
  }

  // Детали заказа
  if (selectedOrder) {
    return (
      <div className="order-details">
        <button className="back-button" onClick={() => setSelectedOrder(null)}>
          ← Назад к списку
        </button>

        <h2 className="section-title">Заказ {selectedOrder.orderNumber}</h2>

        <div className="order-info-card">
          <div className="info-row">
            <span className="info-label">Статус:</span>
            <span className="info-value" style={{ color: getStatusColor(selectedOrder.status) }}>
              {getStatusLabel(selectedOrder.status)}
            </span>
          </div>
          <div className="info-row">
            <span className="info-label">Дата:</span>
            <span className="info-value">
              {new Date(selectedOrder.createdAt).toLocaleString('ru-RU')}
            </span>
          </div>
          <div className="info-row">
            <span className="info-label">Телефон:</span>
            <span className="info-value">{selectedOrder.phone}</span>
          </div>
          <div className="info-row">
            <span className="info-label">ИНН:</span>
            <span className="info-value">{selectedOrder.inn || '—'}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Адрес:</span>
            <span className="info-value">
              {selectedOrder.deliveryCountry}, {selectedOrder.deliveryStreet}
            </span>
          </div>
          <div className="info-row">
            <span className="info-label">Оплата:</span>
            <span className="info-value">{selectedOrder.paymentMethod || 'Не указана'}</span>
          </div>
          {selectedOrder.promoCode && (
            <div className="info-row">
              <span className="info-label">Промокод:</span>
              <span className="info-value">{selectedOrder.promoCode}</span>
            </div>
          )}
          {/* 🔥 ИСПРАВЛЕНО: защита от null */}
          {Number(selectedOrder.discountAmount || 0) > 0 && (
            <div className="info-row">
              <span className="info-label">Скидка:</span>
              <span className="info-value" style={{ color: '#34C759' }}>
                −{Number(selectedOrder.discountAmount || 0).toLocaleString('ru-RU')} ₽
              </span>
            </div>
          )}
          <div className="info-row total">
            <span className="info-label">Сумма:</span>
            <span className="info-value price">
              {/* 🔥 ИСПРАВЛЕНО: защита от null */}
              {Number(selectedOrder.totalPrice || 0).toLocaleString('ru-RU')} ₽
            </span>
          </div>
        </div>

        <h3 className="section-title">Товары:</h3>
        <div className="order-items-list">
          {selectedOrder.items.map((item, index) => (
            <div key={index} className="order-item-row">
              <span className="item-title">{item.productTitle}</span>
              <span className="item-quantity">× {item.quantity}</span>
              <span className="item-price">
                {/* 🔥 ИСПРАВЛЕНО: защита от null в price и quantity */}
                {Number((item.price || 0) * (item.quantity || 0)).toLocaleString('ru-RU')} ₽
              </span>
            </div>
          ))}
        </div>

        <h3 className="section-title">Изменить статус:</h3>
        <div className="status-buttons">
          {['new', 'processing', 'paid', 'shipped', 'delivered', 'cancelled'].map(status => (
            <button
              key={status}
              className={`status-btn ${selectedOrder.status === status ? 'active' : ''}`}
              onClick={() => handleStatusChange(selectedOrder.orderNumber, status)}
              disabled={selectedOrder.status === status}
              style={{
                borderColor: getStatusColor(status),
                color: selectedOrder.status === status ? 'white' : getStatusColor(status)
              }}
            >
              {getStatusLabel(status)}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Список заказов
  return (
    <div className="orders-list-container">
      <div className="orders-header">
        <h2 className="section-title">📋 Управление заказами</h2>
      </div>

      {/* Фильтры по статусу */}
      <div className="status-filter">
        <button
          className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          Все ({orders.length})
        </button>
        <button
          className={`filter-btn ${filter === 'new' ? 'active' : ''}`}
          onClick={() => setFilter('new')}
        >
          🆕 Новые
        </button>
        <button
          className={`filter-btn ${filter === 'paid' ? 'active' : ''}`}
          onClick={() => setFilter('paid')}
        >
          💰 Оплаченные
        </button>
        <button
          className={`filter-btn ${filter === 'delivered' ? 'active' : ''}`}
          onClick={() => setFilter('delivered')}
        >
          ✅ Доставленные
        </button>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">📦</span>
          <p>Заказы не найдены</p>
        </div>
      ) : (
        <div className="orders-list">
          {filteredOrders.map(order => (
            <div
              key={order.orderNumber}
              className="order-card"
              onClick={() => setSelectedOrder(order)}
            >
              <div className="order-header">
                <span className="order-number">{order.orderNumber}</span>
                <span
                  className="order-status"
                  style={{ color: getStatusColor(order.status) }}
                >
                  {getStatusLabel(order.status)}
                </span>
              </div>
              <div className="order-body">
                <div className="order-info">
                  <div className="order-date">
                    📅 {new Date(order.createdAt).toLocaleDateString('ru-RU')}
                  </div>
                  <div className="order-phone"> {order.phone}</div>
                  <div className="order-address">
                    📍 {order.deliveryCountry}, {order.deliveryStreet}
                  </div>
                </div>
                <div className="order-total">
                  {/* 🔥 ИСПРАВЛЕНО: защита от null */}
                  {Number(order.totalPrice || 0).toLocaleString('ru-RU')} ₽
                </div>
              </div>
              <div className="order-items-preview">
                {order.items.slice(0, 3).map((item, index) => (
                  <span key={index} className="item-preview">
                    {item.productTitle} × {item.quantity}
                  </span>
                ))}
                {order.items.length > 3 && (
                  <span className="more-items">+{order.items.length - 3} ещё</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OrdersList;