import React, { useState } from 'react';
import './MyOrders.css'; // Или добавьте стили в App.css
import { useApi } from '../../hooks/useApi';
import { useMax } from '../../hooks/useMax';

const MyOrders = ({ onBack }) => {
  const { request } = useApi();
  const { mx } = useMax();
  
  const [inn, setInn] = useState('');
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async () => {
    const cleanInn = inn.replace(/\D/g, '');
    if (cleanInn.length !== 10 && cleanInn.length !== 12) {
      setError('Введите корректный ИНН (10 или 12 цифр)');
      return;
    }

    setIsLoading(true);
    setError('');
    setHasSearched(true);

    try {
      const response = await request(`/api/orders/by-inn/${cleanInn}`);
      // Безопасная проверка массива
      setOrders(Array.isArray(response?.orders) ? response.orders : []);
    } catch (err) {
      console.error('Ошибка загрузки заказов:', err);
      setError('Не удалось загрузить историю заказов. Попробуйте позже.');
      setOrders([]);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusText = (status) => {
    const statuses = {
      new: '🆕 Новый',
      processing: '⚙️ В обработке',
      paid: '💰 Оплачен',
      shipped: '📦 Отправлен',
      delivered: '✅ Доставлен',
      cancelled: '❌ Отменён'
    };
    return statuses[status] || status;
  };

  return (
    <div className="my-orders-container">
      <button className="back-button" onClick={onBack}>← Назад</button>
      
      <h2 className="page-title">📋 Мои заказы</h2>

      {/* Поле ввода ИНН */}
      <div className="search-section">
        <p className="search-description">
          Введите ИНН вашей организации или ИП, чтобы посмотреть историю заказов
        </p>
        <div className="search-input-group">
          <input
            className="form-input"
            type="text"
            placeholder="10 или 12 цифр"
            value={inn}
            onChange={(e) => {
              const onlyNumbers = e.target.value.replace(/\D/g, '').slice(0, 12);
              setInn(onlyNumbers);
              setError('');
            }}
            maxLength={12}
          />
          <button 
            className="search-btn"
            onClick={handleSearch}
            disabled={isLoading || inn.replace(/\D/g, '').length < 10}
          >
            {isLoading ? 'Загрузка...' : 'Найти'}
          </button>
        </div>
        {error && <div className="error-message">⚠️ {error}</div>}
      </div>

      {/* Результаты поиска */}
      {hasSearched && !isLoading && (
        orders.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">📦</span>
            <p>Заказы с таким ИНН не найдены</p>
            <p className="empty-hint">Убедитесь, что ИНН введён верно, или оформите первый заказ.</p>
          </div>
        ) : (
          <div className="orders-list">
            <p className="results-count">Найдено заказов: {orders.length}</p>
            {orders.map(order => (
              <div key={order.orderNumber} className="order-card">
                <div className="order-header">
                  <span className="order-number">Заказ {order.orderNumber}</span>
                  <span className="order-status">{getStatusText(order.status)}</span>
                </div>
                
                <div className="order-details">
                  <div className="detail-row">
                    <span className="detail-label">Дата:</span>
                    <span className="detail-value">
                      {new Date(order.createdAt).toLocaleDateString('ru-RU')}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">ИНН:</span>
                    <span className="detail-value">{order.inn}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Сумма:</span>
                    <span className="detail-value price">
                      {order.totalPrice ? order.totalPrice.toLocaleString('ru-RU') : 0} ₽
                    </span>
                  </div>
                  {order.discountAmount > 0 && (
                    <div className="detail-row">
                      <span className="detail-label">Скидка:</span>
                      <span className="detail-value discount">
                        −{order.discountAmount.toLocaleString('ru-RU')} ₽
                      </span>
                    </div>
                  )}
                </div>

                <div className="order-items-preview">
                  {order.items?.slice(0, 2).map((item, index) => (
                    <span key={index} className="item-tag">
                      {item.productTitle} × {item.quantity}
                    </span>
                  ))}
                  {order.items?.length > 2 && (
                    <span className="more-items">+{order.items.length - 2} ещё</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
};

export default MyOrders;