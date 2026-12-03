import React, { useState, useEffect } from 'react';
import './Admin.css';
import { useMax } from '../../hooks/useMax';
import { useApi } from '../../hooks/useApi';
import PromoManager from './PromoManager';
import Statistics from './Statistics';
import OrdersList from './OrdersList';
import FeatureSettings from './FeatureSettings';
import Integration1C from './Integration1C';

const Admin = ({ onBack, products, categories, onAddProduct, onDeleteProduct }) => {
  const { mx } = useMax();
  const { request } = useApi();
  
  const [activeTab, setActiveTab] = useState('orders');
  const [adminToken, setAdminToken] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCheckingToken, setIsCheckingToken] = useState(true);
  
  const [loginData, setLoginData] = useState({ userId: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  const [newProduct, setNewProduct] = useState({
    title: '',
    description: '',
    price: '',
    categoryId: '',
    icon: '📦',
    photoFiles: [], // 🔥 Теперь массив файлов
    existingPhotos: [] // 🔥 Существующие фото при редактировании
  });

  const safeCategories = Array.isArray(categories) ? categories : [];

  useEffect(() => {
    const savedToken = localStorage.getItem('adminToken');
    if (savedToken) {
      validateToken(savedToken);
    } else {
      setIsCheckingToken(false);
    }
  }, []);

  const validateToken = async (token) => {
    try {
      await request('/api/admin/orders', {
        headers: { 'x-admin-token': token }
      });
      setAdminToken(token);
      setIsAuthenticated(true);
    } catch (error) {
      localStorage.removeItem('adminToken');
      setAdminToken('');
      setIsAuthenticated(false);
    } finally {
      setIsCheckingToken(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setLoginError('');

    try {
      const result = await request('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify(loginData)
      });

      if (result.success && result.token) {
        setAdminToken(result.token);
        localStorage.setItem('adminToken', result.token);
        setIsAuthenticated(true);
        if (mx?.HapticFeedback) mx.HapticFeedback.notificationOccurred('success');
      }
    } catch (error) {
      setLoginError(error.message || 'Неверный ID или пароль');
      if (mx?.HapticFeedback) mx.HapticFeedback.notificationOccurred('error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await request('/api/admin/logout', {
        method: 'POST',
        headers: { 'x-admin-token': adminToken }
      });
    } catch (error) {
      console.error('Ошибка при выходе:', error);
    }
    localStorage.removeItem('adminToken');
    setAdminToken('');
    setIsAuthenticated(false);
    setLoginData({ userId: '', password: '' });
  };

  // 🔥 ОБНОВЛЕННАЯ ФУНКЦИЯ СОХРАНЕНИЯ (поддержка множественных фото)
  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (mx?.HapticFeedback) mx.HapticFeedback.impactOccurred('medium');

    try {
      const formData = new FormData();
      formData.append('title', newProduct.title);
      formData.append('description', newProduct.description);
      formData.append('price', Number(newProduct.price));
      formData.append('categoryId', newProduct.categoryId);
      formData.append('icon', newProduct.icon);
      
      // 🔥 Добавляем ВСЕ новые фото с одинаковым именем 'photos'
      if (newProduct.photoFiles && newProduct.photoFiles.length > 0) {
        newProduct.photoFiles.forEach(file => {
          formData.append('photos', file);
        });
      }

      let result;
      if (editingId) {
        result = await request(`/api/products/${editingId}`, {
          method: 'PUT',
          headers: { 'x-admin-token': adminToken },
          body: formData
        });
        
        alert('✅ Товар успешно обновлен!');
        
        setNewProduct({ title: '', description: '', price: '', categoryId: '', icon: '📦', photoFiles: [], existingPhotos: [] });
        setEditingId(null);
        setShowAddForm(false);
        setActiveTab('products');
        
        window.location.reload(); 
        
      } else {
        result = await request('/api/products', {
          method: 'POST',
          headers: { 'x-admin-token': adminToken },
          body: formData
        });

        if (onAddProduct) {
          onAddProduct({
            ...newProduct,
            id: result?.product?.id || result?.id || Date.now().toString(),
            price: Number(newProduct.price)
          });
        }

        setNewProduct({ title: '', description: '', price: '', categoryId: '', icon: '📦', photoFiles: [], existingPhotos: [] });
        setShowAddForm(false);
        setActiveTab('products');
        alert('✅ Товар успешно добавлен!');
      }
    } catch (error) {
      alert('❌ Ошибка сохранения товара: ' + error.message);
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!confirm('Удалить этот товар?')) return;
    if (mx?.HapticFeedback) mx.HapticFeedback.notificationOccurred('warning');

    try {
      await request(`/api/products/${productId}`, {
        method: 'DELETE',
        headers: { 'x-admin-token': adminToken }
      });

      if (onDeleteProduct) {
        onDeleteProduct(productId);
      }
    } catch (error) {
      alert('❌ Ошибка удаления: ' + error.message);
    }
  };

  if (isCheckingToken) {
    return (
      <div className="admin-container loading-container">
        <div className="loading-spinner"></div>
        <p>Проверка авторизации...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="admin-container login-page">
        <button className="back-button" onClick={onBack}>← Назад в главное меню</button>
        
        <div className="login-card">
          <div className="login-icon">🔐</div>
          <h2 className="login-title">Вход в админ-панель</h2>
          <p className="login-subtitle">Введите данные администратора для продолжения</p>
          
          <form onSubmit={handleLogin} className="login-form">
            <div className="form-group">
              <label className="form-label">ID пользователя</label>
              <input
                className="form-input"
                type="text"
                value={loginData.userId}
                onChange={(e) => setLoginData({ ...loginData, userId: e.target.value })}
                placeholder="Например: 12345678"
                required
                autoComplete="off"
              />
            </div>
            
            <div className="form-group">
              <label className="form-label">Пароль</label>
              <input
                className="form-input"
                type="password"
                value={loginData.password}
                onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                placeholder="Введите пароль"
                required
              />
            </div>
            
            {loginError && <div className="error-message">⚠️ {loginError}</div>}
            
            <button type="submit" className="submit-btn" disabled={isLoading}>
              {isLoading ? 'Проверка...' : 'Войти'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-container">
      <div className="admin-header">
        <button className="back-button" onClick={onBack}>← Назад</button>
        <h2 className="admin-main-title">⚙️ Панель управления</h2>
        <button className="logout-btn" onClick={handleLogout}>Выйти</button>
      </div>

      <div className="admin-tabs">
        <button className={`admin-tab ${activeTab === 'orders' ? 'active' : ''}`} onClick={() => setActiveTab('orders')}>📋 Заказы</button>
        <button className={`admin-tab ${activeTab === 'products' ? 'active' : ''}`} onClick={() => setActiveTab('products')}>📦 Товары</button>
        <button className={`admin-tab ${activeTab === 'add' ? 'active' : ''}`} onClick={() => { setActiveTab('add'); setShowAddForm(true); }}>➕ Добавить</button>
        <button className={`admin-tab ${activeTab === 'promo' ? 'active' : ''}`} onClick={() => setActiveTab('promo')}>🎟️ Промокоды</button>
        <button className={`admin-tab ${activeTab === 'statistics' ? 'active' : ''}`} onClick={() => setActiveTab('statistics')}>📊 Статистика</button>
        <button className={`admin-tab ${activeTab === 'features' ? 'active' : ''}`} onClick={() => setActiveTab('features')}>⚙️ Функции</button>
        <button className={`admin-tab ${activeTab === '1c' ? 'active' : ''}`} onClick={() => setActiveTab('1c')}>🔄 1С</button>
      </div>

      <div className="admin-content">
        {activeTab === 'orders' && <OrdersList token={adminToken} />}

        {activeTab === 'products' && (
          <div className="admin-products-section">
            <div className="section-header">
              <h3 className="section-title">📦 Управление товарами</h3>
              <button className="admin-btn-primary" onClick={() => { setActiveTab('add'); setShowAddForm(true); }}>➕ Добавить товар</button>
            </div>

            {products.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">📦</span>
                <p>Товары не найдены</p>
              </div>
            ) : (
              <div className="admin-products-list">
                {products.map(product => (
                  <div key={product.id} className="admin-product-card">
                    <div className="admin-product-icon">
                      {(product.photo || product.image) ? (
                        <img 
                          src={product.photo ? `http://10.100.1.70:8000${product.photo}` : product.image}
                          alt={product.title} 
                          style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '8px' }} 
                        />
                      ) : (
                        product.icon || '📦'
                      )}
                    </div>
                    
                    <div className="admin-product-info">
                      <div className="admin-product-title">{product.title}</div>
                      <div className="admin-product-meta">
                        <span className="admin-product-price">{Number(product.price).toLocaleString('ru-RU')} ₽</span>
                        <span className="admin-product-category">
                          {safeCategories.find(c => c.id === product.categoryId)?.title || 'Без категории'}
                        </span>
                        {product.photos && product.photos.length > 1 && (
                          <span style={{ fontSize: '0.8em', color: '#666', marginLeft: '10px' }}>
                            📸 {product.photos.length} фото
                          </span>
                        )}
                      </div>
                    </div>
                    <div style={{ display: 'flex' }}>
                      <button 
                        className="admin-edit-btn"
                        onClick={() => {
                          setNewProduct({ 
                            title: product.title, 
                            description: product.description, 
                            price: product.price, 
                            categoryId: product.categoryId, 
                            icon: product.icon || '📦',
                            photoFiles: [],
                            existingPhotos: product.photos || (product.photo ? [product.photo] : [])
                          });
                          setEditingId(product.id);
                          setShowAddForm(true);
                          setActiveTab('add');
                        }}
                        title="Редактировать"
                        style={{ marginRight: '10px', background: '#4facfe', color: 'white', border: 'none', borderRadius: '5px', padding: '5px 10px', cursor: 'pointer' }}
                      >
                        ✏️
                      </button>
                      <button 
                        className="admin-delete-btn"
                        onClick={() => handleDeleteProduct(product.id)}
                        title="Удалить"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'add' && showAddForm && (
          <div className="admin-form-section">
            <h3 className="section-title">
              {editingId ? '✏️ Редактировать товар' : '➕ Добавить новый товар'}
            </h3>
            
            <form onSubmit={handleSaveProduct} className="admin-form">
              <div className="form-group">
                <label className="form-label">Название товара *</label>
                <input
                  className="form-input"
                  type="text"
                  value={newProduct.title}
                  onChange={(e) => setNewProduct({ ...newProduct, title: e.target.value })}
                  placeholder="Например: Атол Онлайн"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Описание</label>
                <textarea
                  className="form-textarea"
                  value={newProduct.description}
                  onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                  placeholder="Краткое описание товара"
                  rows="3"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Цена (₽) *</label>
                <input
                  className="form-input"
                  type="number"
                  value={newProduct.price}
                  onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                  placeholder="24900"
                  min="0"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Категория *</label>
                <select
                  className="form-select"
                  value={newProduct.categoryId}
                  onChange={(e) => setNewProduct({ ...newProduct, categoryId: e.target.value })}
                  required
                >
                  <option value="">Выберите категорию</option>
                  {safeCategories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.title}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Иконка (эмодзи)</label>
                <input
                  className="form-input"
                  type="text"
                  value={newProduct.icon}
                  onChange={(e) => setNewProduct({ ...newProduct, icon: e.target.value })}
                  placeholder="📦"
                  maxLength="2"
                />
              </div>

              {/* 🔥 НОВОЕ: Загрузка НЕСКОЛЬКИХ фотографий */}
              <div className="form-group">
                <label className="form-label">Фотографии товара (до 10 штук)</label>
                <input
                  className="form-input"
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => setNewProduct({ ...newProduct, photoFiles: Array.from(e.target.files) })}
                />
                {newProduct.photoFiles && newProduct.photoFiles.length > 0 && (
                  <p style={{ fontSize: '0.9em', color: 'green', marginTop: '5px' }}>
                    Выбрано новых фото: {newProduct.photoFiles.length}
                  </p>
                )}
                
                {/* Показываем существующие фото при редактировании */}
                {editingId && newProduct.existingPhotos && newProduct.existingPhotos.length > 0 && (
                  <div style={{ marginTop: '10px' }}>
                    <p style={{ fontSize: '0.9em', color: '#666' }}>Существующие фото (будут заменены, если загрузите новые):</p>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '5px' }}>
                      {newProduct.existingPhotos.map((photo, idx) => (
                        <img 
                          key={idx}
                          src={`http://10.100.1.70:8000${photo}`}
                          alt={`Фото ${idx + 1}`}
                          style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px', border: '2px solid #ddd' }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="form-actions">
                <button 
                  type="button" 
                  className="admin-btn-secondary"
                  onClick={() => { 
                    setShowAddForm(false); 
                    setEditingId(null);
                    setNewProduct({ title: '', description: '', price: '', categoryId: '', icon: '📦', photoFiles: [], existingPhotos: [] });
                    setActiveTab('products'); 
                  }}
                >
                  Отмена
                </button>
                <button type="submit" className="admin-btn-primary">
                  {editingId ? '💾 Сохранить изменения' : '✅ Добавить товар'}
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === 'promo' && <PromoManager token={adminToken} />}
        {activeTab === 'statistics' && <Statistics token={adminToken} />}
        {activeTab === 'features' && <FeatureSettings />}
        {activeTab === '1c' && <Integration1C token={adminToken} />}
      </div>
    </div>
  );
};

export default Admin;