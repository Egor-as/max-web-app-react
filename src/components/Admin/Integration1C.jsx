import React, { useState, useEffect } from 'react';
import './Admin.css';
import { useApi } from '../../hooks/useApi';
import { useMax } from '../../hooks/useMax';

const Integration1C = ({ token }) => {
  const { request } = useApi();
  const { mx } = useMax();
  const [status, setStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadStatus();
  }, []);

  const loadStatus = async () => {
    setIsLoading(true);
    try {
      const result = await request('/api/admin/1c/status', {
        headers: { 'x-admin-token': token }
      });
      setStatus(result.status);
    } catch (error) {
      setError('Не удалось загрузить статус интеграции');
    } finally {
      setIsLoading(false);
    }
  };

  const handleManualSync = async () => {
    if (mx?.HapticFeedback) mx.HapticFeedback.impactOccurred('medium');
    setIsSyncing(true);
    setError('');
    setSuccess('');

    try {
      const result = await request('/api/admin/1c/sync', {
        method: 'POST',
        headers: { 'x-admin-token': token }
      });

      if (result.success) {
        setSuccess('✅ Синхронизация успешно завершена!');
        loadStatus();
      } else {
        setError('❌ Ошибка синхронизации: ' + (result.error || 'неизвестно'));
      }
    } catch (error) {
      setError(' Ошибка запроса: ' + error.message);
    } finally {
      setIsSyncing(false);
      setTimeout(() => setSuccess(''), 5000);
    }
  };

  const getStatusBadge = (enabled, emulation) => {
    if (!enabled) return { text: 'Отключено', color: '#8e8e93' };
    if (emulation) return { text: '🧪 Эмуляция', color: '#FF9500' };
    return { text: '🟢 Подключено', color: '#34C759' };
  };

  if (isLoading) {
    return <div className="admin-loading">Загрузка статуса 1С...</div>;
  }

  if (!status) {
    return <div className="admin-error">⚠️ {error}</div>;
  }

  const badge = getStatusBadge(status.enabled, status.emulation);

  return (
    <div className="integration-1c">
      <div className="integration-header">
        <h2 className="admin-title">🔄 Интеграция с 1С</h2>
        <span 
          className="status-badge"
          style={{ 
            background: badge.color, 
            color: 'white',
            padding: '6px 14px',
            borderRadius: '12px',
            fontSize: '13px',
            fontWeight: '600'
          }}
        >
          {badge.text}
        </span>
      </div>

      {error && <div className="admin-error">⚠️ {error}</div>}
      {success && <div className="admin-success">{success}</div>}

      {/* Информация о подключении */}
      <div className="integration-info-card">
        <h3 className="card-title">📡 Параметры подключения</h3>
        <div className="info-grid">
          <div className="info-item">
            <span className="info-label">URL сервера 1С:</span>
            <span className="info-value code">{status.url || 'не указан'}</span>
          </div>
          <div className="info-item">
            <span className="info-label">Режим работы:</span>
            <span className="info-value">
              {status.emulation ? '🧪 Эмуляция (тест)' : ' Реальное подключение'}
            </span>
          </div>
          <div className="info-item">
            <span className="info-label">Автосинхронизация:</span>
            <span className="info-value">
              {status.autoSyncInterval > 0 
                ? `Каждые ${status.autoSyncInterval} мин` 
                : 'Отключена'}
            </span>
          </div>
          <div className="info-item">
            <span className="info-label">Последняя синхронизация:</span>
            <span className="info-value">
              {status.lastSync 
                ? new Date(status.lastSync).toLocaleString('ru-RU') 
                : 'Ещё не выполнялась'}
            </span>
          </div>
        </div>
      </div>

      {/* Кнопки действий */}
      <div className="integration-actions">
        <button 
          className="admin-btn-primary sync-btn"
          onClick={handleManualSync}
          disabled={isSyncing || !status.enabled}
        >
          {isSyncing ? (
            <>
              <span className="sync-spinner"></span>
              Синхронизация...
            </>
          ) : (
            '🔄 Синхронизировать сейчас'
          )}
        </button>
      </div>

      {/* Лог обменов */}
      <div className="integration-log">
        <h3 className="card-title">📋 История обменов ({status.log?.length || 0})</h3>
        {(!status.log || status.log.length === 0) ? (
          <div className="empty-log">История пуста</div>
        ) : (
          <div className="log-list">
            {status.log.slice(0, 20).map((entry, index) => (
              <div key={index} className={`log-entry ${entry.status}`}>
                <div className="log-time">
                  {new Date(entry.timestamp).toLocaleTimeString('ru-RU')}
                </div>
                <div className="log-type">{entry.type}</div>
                <div className="log-message">{entry.message}</div>
                <div className={`log-status ${entry.status}`}>
                  {entry.status === 'success' ? '✅' : 
                   entry.status === 'error' ? '❌' : 
                   entry.status === 'skipped' ? '⏭️' : '️'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Инструкция по настройке */}
      <div className="integration-help">
        <h3 className="card-title">📖 Как настроить реальную 1С</h3>
        <ol className="help-steps">
          <li>
            <strong>В 1С:Предприятие</strong> откройте конфигурацию и создайте 
            <code>HTTP-сервис</code> с именем <code>maxshop</code>
          </li>
          <li>
            Добавьте методы: <code>POST /orders</code>, <code>GET /catalog</code>, <code>GET /sync</code>
          </li>
          <li>
            Опубликуйте веб-сервис на веб-сервере (Apache/Nginx/IIS)
          </li>
          <li>
            Укажите URL в формате: <code>http://server:port/base/hs/maxshop</code>
          </li>
          <li>
            Создайте пользователя 1С с ролью <code>maxshop_user</code>
          </li>
          <li>
            В <code>.env</code> установите <code>1C_EMULATION_MODE=false</code>
          </li>
        </ol>
      </div>
    </div>
  );
};

export default Integration1C;