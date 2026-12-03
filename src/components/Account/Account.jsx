import React, { useState, useEffect } from 'react';
import './Account.css';
import { useApi } from '../../hooks/useApi';
import { useMax } from '../../hooks/useMax';

const Account = ({ onBack }) => {
  const { request } = useApi();
  const { mx } = useMax();
  
  const [inn, setInn] = useState('');
  const [loyalty, setLoyalty] = useState(null);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const loadData = async (innValue) => {
    setIsLoading(true);
    setError('');
    try {
      // 1. Загружаем данные лояльности по ИНН
      const loyaltyRes = await request(`/api/admin/loyalty/${innValue}`);
      if (loyaltyRes && loyaltyRes.loyalty) {
        setLoyalty(loyaltyRes.loyalty);
      }

      // 2. Загружаем заказы (бэкенд должен уметь искать по ИНН, либо мы фильтруем на клиенте)
      // Для простоты пока используем тот же эндпоинт, если он адаптирован, или покажем данные из loyalty.orders
      if (loyaltyRes && loyaltyRes.loyalty && loyaltyRes.loyalty.orders) {
        setOrders(loyaltyRes.loyalty.orders);
      } else {
        setOrders([]);
      }
    } catch (err) {
      console.error('Ошибка загрузки данных:', err);
      setError('Не удалось загрузить данные. Проверьте корректность ИНН.');
      setOrders([]);
      setLoyalty(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCheck = () => {
    const cleanInn = inn.replace(/\D/g, '');
    if (cleanInn.length !== 10 && cleanInn.length !== 12) {
      setError('Введите корректный ИНН (10 или 12 цифр)');
      return;
    }
    loadData(cleanInn);
  };

  const getLevelInfo = (level) => {
    const levels = {
      bronze: { name: 'Бронзовый', color: '#CD7F32', emoji: '🥉', next: 'Серебряный' },
      silver: { name: 'Серебряный', color: '#C0C0C0', emoji: '🥈', next: 'Золотой' },
      gold: { name: 'Золотой', color: '#FFD700', emoji: '🥇', next: 'Платиновый' },
      platinum: { name: 'Платиновый', color: '#E5E4E2', emoji: '💎', next: null }
    };
    return levels[level] || levels.bronze;
  };

  return (
    <div className="account-container">
      <button className="back-button" onClick={onBack}>← Назад</button>
      <h2 className="account-title">👤 Личный кабинет</h2>

      <div className="loyalty-check-section">
        <h3 className="section-title">🎯 Программа лояльности</h3>
        <p className="section-description">
          Введите ИНН вашей организации или ИП, чтобы узнать уровень корпоративной скидки и историю заказов
        </p>
        
        <div className="loyalty-input-group">
          <input
            className="form-input"
            type="text"
            placeholder="10 или 12 цифр"
            value={inn}
            onChange={(e) => {
              const onlyNumbers = e.target.value.replace(/\D/g, '').slice(0, 12);
              setInn(onlyNumbers);
            }}
            maxLength={12}
          />
          <button 
            className="loyalty-check-btn"
            onClick={handleCheck}
            disabled={isLoading || inn.replace(/\D/g, '').length < 10}
          >
            {isLoading ? 'Загрузка...' : 'Проверить'}
          </button>
        </div>

        {error && <div className="error-message">⚠️ {error}</div>}

        {/* Карточка лояльности */}
        {loyalty && (
          <div className="loyalty-card">
            {(() => {
              const levelInfo = getLevelInfo(loyalty.level);
              return (
                <>
                  <div className="loyalty-header" style={{ background: `linear-gradient(135deg, ${levelInfo.color} 0%, ${levelInfo.color}dd 100%)` }}>
                    <div className="loyalty-emoji">{levelInfo.emoji}</div>
                    <div className="loyalty-level-info">
                      <div className="loyalty-level-name">{levelInfo.name} уровень</div>
                      <div className="loyalty-discount">Корпоративная скидка: {loyalty.discount}%</div>
                    </div>
                  </div>

                  <div className="loyalty-stats">
                    <div className="loyalty-stat">
                      <div className="stat-label">Всего заказов</div>
                      <div className="stat-value">{loyalty.ordersCount}</div>
                    </div>
                    <div className="loyalty-stat">
                      <div className="stat-label">Потрачено</div>
                      <div className="stat-value">{loyalty.totalSpent.toLocaleString('ru-RU')} ₽</div>
                    </div>
                  </div>

                  {loyalty.nextLevel && (
                    <div className="loyalty-progress">
                      <div className="progress-header">
                        <span>До уровня "{getLevelInfo(loyalty.nextLevel).name}"</span>
                        <span>{loyalty.progressToNext.toFixed(0)}%</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${loyalty.progressToNext}%` }} />
                      </div>
                      <div className="progress-hint">
                        Осталось потратить: {(loyalty.nextLevelThreshold - loyalty.totalSpent).toLocaleString('ru-RU')} ₽
                      </div>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        )}

        {/* История заказов */}
        {Array.isArray(orders) && orders.length > 0 && (
          <div className="loyalty-orders">
            <h4 className="orders-title">📋 История заказов организации</h4>
            {orders.map(order => (
              <div key={order.orderNumber} className="loyalty-order-item">
                <div className="order-info">
                  <span className="order-number">{order.orderNumber}</span>
                  <span className="order-date">{new Date(order.date).toLocaleDateString('ru-RU')}</span>
                </div>
                <div className="order-total">
                  {order.total ? order.total.toLocaleString('ru-RU') : 0} ₽
                  <span className={`order-status status-${order.status}`}>
                    {order.status === 'new' ? 'Новый' : order.status === 'delivered' ? 'Доставлен' : order.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Account;