console.log('JavaScript file loaded');

class AuthManager {
    constructor() {
        this.token = localStorage.getItem('authToken');
        this.user = null;
        this.apiUrl = '/api/auth/';
        
        this.initializeElements();
        this.bindEvents();
        this.checkAuthentication();
    }

    initializeElements() {
        // Кнопки аутентификации
        this.loginBtn = document.getElementById('loginBtn');
        this.registerBtn = document.getElementById('registerBtn');
        this.logoutBtn = document.getElementById('logoutBtn');
        
        // Модальные окна
        this.loginModal = document.getElementById('loginModal');
        this.registerModal = document.getElementById('registerModal');
        
        // Формы
        this.loginForm = document.getElementById('loginForm');
        this.registerForm = document.getElementById('registerForm');
        
        // Контейнеры
        this.authButtons = document.getElementById('authButtons');
        this.userActions = document.getElementById('userActions');
        this.guestContent = document.getElementById('guestContent');
        this.photosSection = document.getElementById('photosSection');
        this.userGreeting = document.getElementById('userGreeting');
        
        // Кнопки отмены
        this.cancelLoginBtn = document.getElementById('cancelLoginBtn');
        this.cancelRegisterBtn = document.getElementById('cancelRegisterBtn');
    }

    bindEvents() {
        // Открытие модальных окон
        this.loginBtn.addEventListener('click', () => this.openLoginModal());
        this.registerBtn.addEventListener('click', () => this.openRegisterModal());
        
        // Закрытие модальных окон
        this.cancelLoginBtn.addEventListener('click', () => this.closeModal(this.loginModal));
        this.cancelRegisterBtn.addEventListener('click', () => this.closeModal(this.registerModal));
        
        // Отправка форм
        this.loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        this.registerForm.addEventListener('submit', (e) => this.handleRegister(e));
        
        // Выход
        this.logoutBtn.addEventListener('click', () => this.handleLogout());
        
        // Закрытие модальных окон по клику на крестик
        document.querySelectorAll('.close').forEach(closeBtn => {
            closeBtn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                this.closeModal(modal);
            });
        });
    }

    openLoginModal() {
        this.loginModal.style.display = 'block';
        document.getElementById('loginUsername').focus();
    }

    openRegisterModal() {
        this.registerModal.style.display = 'block';
        document.getElementById('regUsername').focus();
    }

    closeModal(modal) {
        modal.style.display = 'none';
        // Очищаем формы
        const form = modal.querySelector('form');
        if (form) form.reset();
    }

    async handleLogin(event) {
        event.preventDefault();
        
        const formData = new FormData(this.loginForm);
        const data = Object.fromEntries(formData);
        
        const submitBtn = document.getElementById('submitLoginBtn');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Вход...';

        try {
            const response = await fetch(`${this.apiUrl}login/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                this.token = result.token;
                this.user = result.user;
                localStorage.setItem('authToken', this.token);
                
                this.showNotification('Успешный вход в систему!', 'success');
                this.closeModal(this.loginModal);
                this.updateUI();
                
                // Загружаем фотографии пользователя
                if (window.photoManager) {
                    window.photoManager.loadPhotos(1);
                }
            } else {
                this.handleAuthErrors(result);
            }
        } catch (error) {
            console.error('Ошибка входа:', error);
            this.showNotification('Ошибка при входе в систему', 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Войти';
        }
    }

    async handleRegister(event) {
        event.preventDefault();
        
        const formData = new FormData(this.registerForm);
        const data = Object.fromEntries(formData);
        
        const submitBtn = document.getElementById('submitRegisterBtn');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Регистрация...';

        try {
            const response = await fetch(`${this.apiUrl}register/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                this.token = result.token;
                this.user = result.user;
                localStorage.setItem('authToken', this.token);
                
                this.showNotification('Регистрация прошла успешно!', 'success');
                this.closeModal(this.registerModal);
                this.updateUI();
                
                // Загружаем фотографии пользователя
                if (window.photoManager) {
                    window.photoManager.loadPhotos(1);
                }
            } else {
                this.handleAuthErrors(result);
            }
        } catch (error) {
            console.error('Ошибка регистрации:', error);
            this.showNotification('Ошибка при регистрации', 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Зарегистрироваться';
        }
    }

    async handleLogout() {
        try {
            await fetch(`${this.apiUrl}logout/`, {
                method: 'POST',
                headers: {
                    'Authorization': `Token ${this.token}`,
                    'Content-Type': 'application/json',
                }
            });
        } catch (error) {
            console.error('Ошибка выхода:', error);
        }

        this.token = null;
        this.user = null;
        localStorage.removeItem('authToken');
        
        this.showNotification('Вы успешно вышли из системы', 'success');
        this.updateUI();
    }

    async checkAuthentication() {
        if (!this.token) {
            this.updateUI();
            return;
        }

        try {
            const response = await fetch(`${this.apiUrl}check-auth/`, {
                headers: {
                    'Authorization': `Token ${this.token}`,
                }
            });

            if (response.ok) {
                const data = await response.json();
                this.user = data.user;
                this.updateUI();
                
                // Инициализируем менеджер фотографий для авторизованного пользователя
                if (window.photoManager) {
                    window.photoManager.loadPhotos(1);
                }
            } else {
                // Токен недействителен
                this.token = null;
                this.user = null;
                localStorage.removeItem('authToken');
                this.updateUI();
            }
        } catch (error) {
            console.error('Ошибка проверки аутентификации:', error);
            this.updateUI();
        }
    }

    updateUI() {
        if (this.isAuthenticated()) {
            // Показываем интерфейс для авторизованных пользователей
            this.authButtons.style.display = 'none';
            this.userActions.style.display = 'flex';
            this.guestContent.style.display = 'none';
            this.photosSection.style.display = 'block';
            
            // Обновляем приветствие
            const name = this.user.full_name || this.user.username;
            this.userGreeting.textContent = `Добро пожаловать, ${name}!`;
        } else {
            // Показываем интерфейс для гостей
            this.authButtons.style.display = 'flex';
            this.userActions.style.display = 'none';
            this.guestContent.style.display = 'block';
            this.photosSection.style.display = 'none';
        }
    }

    isAuthenticated() {
        return !!(this.token && this.user);
    }

    getAuthHeaders() {
        return this.token ? { 'Authorization': `Token ${this.token}` } : {};
    }

    handleAuthErrors(errors) {
        let errorMessage = 'Ошибка:';
        
        if (errors.username) {
            errorMessage += `\n- ${errors.username.join(', ')}`;
        }
        if (errors.email) {
            errorMessage += `\n- ${errors.email.join(', ')}`;
        }
        if (errors.password) {
            errorMessage += `\n- ${errors.password.join(', ')}`;
        }
        if (errors.password_confirm) {
            errorMessage += `\n- ${errors.password_confirm.join(', ')}`;
        }
        if (errors.non_field_errors) {
            errorMessage += `\n- ${errors.non_field_errors.join(', ')}`;
        }
        
        this.showNotification(errorMessage, 'error');
    }

    showNotification(message, type = 'success') {
        const notifications = document.getElementById('notifications');
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        notifications.appendChild(notification);
        
        // Автоматическое удаление через 5 секунд
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 5000);
        
        // Удаление по клику
        notification.addEventListener('click', () => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        });
    }
}


class PhotoManager {
    constructor() {
        this.apiUrl = '/api/photos/';
        this.currentPage = 1;
        this.totalPages = 1;
        this.currentPhotoId = null;
        this.isEditing = false;
        
        this.initializeElements();
        this.bindEvents();
        
        // Принудительно сбрасываем состояние пагинации
        console.log('PhotoManager initialized, currentPage:', this.currentPage);
    }

    initializeElements() {
        // Модальные окна
        this.uploadModal = document.getElementById('uploadModal');
        this.viewModal = document.getElementById('viewModal');
        this.editNameModal = document.getElementById('editNameModal');
        
        // Кнопки
        this.addPhotoBtn = document.getElementById('addPhotoBtn');
        this.cancelBtn = document.getElementById('cancelBtn');
        this.editPhotoBtn = document.getElementById('editPhotoBtn');
        this.deletePhotoBtn = document.getElementById('deletePhotoBtn');
        this.cancelEditNameBtn = document.getElementById('cancelEditNameBtn');
        this.saveNameBtn = document.getElementById('saveNameBtn');
        
        // Формы
        this.photoForm = document.getElementById('photoForm');
        this.editNameForm = document.getElementById('editNameForm');
        this.photoNameInput = document.getElementById('photoName');
        this.editPhotoNameInput = document.getElementById('editPhotoName');
        this.photoFileInput = document.getElementById('photoFile');
        this.photoFileLabel = document.getElementById('photoFileLabel');
        this.imagePreview = document.getElementById('imagePreview');
        this.submitBtn = document.getElementById('submitBtn');
        
        // Контейнеры
        this.photosTableContainer = document.getElementById('photosTableContainer');
        this.photosTableBody = document.getElementById('photosTableBody');
        this.loadingSpinner = document.getElementById('loadingSpinner');
        this.emptyState = document.getElementById('emptyState');
        this.pagination = document.getElementById('pagination');
        
        // Элементы просмотра
        this.fullImage = document.getElementById('fullImage');
        this.photoNameDisplay = document.getElementById('photoNameDisplay');
        this.photoDateDisplay = document.getElementById('photoDateDisplay');
        this.modalTitle = document.getElementById('modalTitle');
        this.viewModalTitle = document.getElementById('viewModalTitle');
    }

    bindEvents() {
        // Открытие модального окна добавления
        this.addPhotoBtn.addEventListener('click', () => this.openUploadModal());
        
        // Отмена
        this.cancelBtn.addEventListener('click', () => this.closeModal(this.uploadModal));
        this.cancelEditNameBtn.addEventListener('click', () => this.closeModal(this.editNameModal));
        
        // Отправка форм
        this.photoForm.addEventListener('submit', (e) => this.handleFormSubmit(e));
        this.editNameForm.addEventListener('submit', (e) => this.handleNameEdit(e));
        
        // Предварительный просмотр изображения
        this.photoFileInput.addEventListener('change', (e) => this.previewImage(e));
        
        // Кнопки в модальном окне просмотра
        this.editPhotoBtn.addEventListener('click', () => this.editCurrentPhoto());
        this.deletePhotoBtn.addEventListener('click', () => this.deleteCurrentPhoto());
    }

    // Управление модальными окнами
    openUploadModal(photoData = null) {
        if (!window.authManager.isAuthenticated()) {
            window.authManager.showNotification('Необходимо войти в систему', 'error');
            return;
        }

        this.isEditing = !!photoData;
        this.currentPhotoId = photoData ? photoData.id : null;
        
        this.modalTitle.textContent = this.isEditing ? 'Редактировать изображение' : 'Добавить фотографию';
        this.submitBtn.textContent = this.isEditing ? 'Обновить' : 'Сохранить';
        
        // Изменяем текст лейбла для поля файла
        if (this.isEditing) {
            this.photoFileLabel.textContent = 'Заменить изображение:';
            this.photoFileInput.required = false;
        } else {
            this.photoFileLabel.textContent = 'Изображение:';
            this.photoFileInput.required = true;
        }
        
        if (photoData) {
            this.photoNameInput.value = photoData.name;
        } else {
            this.photoForm.reset();
            this.imagePreview.innerHTML = '';
        }
        
        this.uploadModal.style.display = 'block';
        this.photoNameInput.focus();
    }

    closeModal(modal) {
        modal.style.display = 'none';
        if (modal === this.uploadModal) {
            this.photoForm.reset();
            this.imagePreview.innerHTML = '';
            this.isEditing = false;
            this.currentPhotoId = null;
        } else if (modal === this.editNameModal) {
            this.editNameForm.reset();
            this.currentPhotoId = null;
        }
    }

    // Быстрое редактирование названия
    async openNameEditModal(photoId) {
        if (!window.authManager.isAuthenticated()) {
            window.authManager.showNotification('Необходимо войти в систему', 'error');
            return;
        }

        const photoData = await this.loadPhotoDetails(photoId);
        if (!photoData) return;

        this.currentPhotoId = photoId;
        this.editPhotoNameInput.value = photoData.name;
        this.editNameModal.style.display = 'block';
        this.editPhotoNameInput.focus();
        this.editPhotoNameInput.select();
    }

    async handleNameEdit(event) {
        event.preventDefault();
        
        if (!this.currentPhotoId) return;

        const newName = this.editPhotoNameInput.value.trim();
        if (!newName) {
            window.authManager.showNotification('Название не может быть пустым', 'error');
            return;
        }

        this.saveNameBtn.disabled = true;
        this.saveNameBtn.textContent = 'Сохранение...';

        try {
            const formData = new FormData();
            formData.append('name', newName);

            const response = await fetch(`${this.apiUrl}${this.currentPhotoId}/`, {
                method: 'PATCH',
                headers: window.authManager.getAuthHeaders(),
                body: formData
            });

            if (response.ok) {
                window.authManager.showNotification('Название успешно изменено!', 'success');
                this.closeModal(this.editNameModal);
                this.loadPhotos(this.currentPage);
            } else {
                const errorData = await response.json();
                this.handleFormErrors(errorData);
            }
        } catch (error) {
            console.error('Ошибка:', error);
            window.authManager.showNotification('Произошла ошибка при сохранении', 'error');
        } finally {
            this.saveNameBtn.disabled = false;
            this.saveNameBtn.textContent = 'Сохранить';
        }
    }

    // Предварительный просмотр изображения
    previewImage(event) {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                this.imagePreview.innerHTML = `<img src="${e.target.result}" alt="Предварительный просмотр">`;
            };
            reader.readAsDataURL(file);
        } else {
            this.imagePreview.innerHTML = '';
        }
    }

    // Отправка формы
    async handleFormSubmit(event) {
        event.preventDefault();
        
        if (!window.authManager.isAuthenticated()) {
            window.authManager.showNotification('Необходимо войти в систему', 'error');
            return;
        }
        
        const formData = new FormData();
        formData.append('name', this.photoNameInput.value.trim());
        
        if (this.photoFileInput.files[0]) {
            formData.append('image', this.photoFileInput.files[0]);
        }

        this.submitBtn.disabled = true;
        this.submitBtn.textContent = 'Сохранение...';

        try {
            let response;
            const headers = window.authManager.getAuthHeaders();
            
            if (this.isEditing) {
                response = await fetch(`${this.apiUrl}${this.currentPhotoId}/`, {
                    method: 'PATCH',
                    headers: headers,
                    body: formData
                });
            } else {
                response = await fetch(this.apiUrl, {
                    method: 'POST',
                    headers: headers,
                    body: formData
                });
            }

            if (response.ok) {
                window.authManager.showNotification(
                    this.isEditing ? 'Фотография успешно обновлена!' : 'Фотография успешно добавлена!',
                    'success'
                );
                this.closeModal(this.uploadModal);
                this.loadPhotos(1);
            } else {
                const errorData = await response.json();
                this.handleFormErrors(errorData);
            }
        } catch (error) {
            console.error('Ошибка:', error);
            window.authManager.showNotification('Произошла ошибка при сохранении фотографии', 'error');
        } finally {
            this.submitBtn.disabled = false;
            this.submitBtn.textContent = this.isEditing ? 'Обновить' : 'Сохранить';
        }
    }

    // API методы
    async loadPhotos(page = 1) {
        if (!window.authManager.isAuthenticated()) {
            return;
        }

        // Принудительно приводим page к числу
        page = parseInt(page) || 1;
        
        console.log(`Loading photos for page: ${page}, current page before: ${this.currentPage}`);
        
        this.showLoading(true);
        
        try {
            const response = await fetch(`${this.apiUrl}?page=${page}`, {
                headers: window.authManager.getAuthHeaders()
            });
            
            if (response.ok) {
                const data = await response.json();
                
                // Устанавливаем currentPage ПЕРЕД рендерингом
                this.currentPage = page;
                
                console.log(`Current page after update: ${this.currentPage}, total count: ${data.count}`);
                
                this.renderPhotos(data.results);
                this.renderPagination(data);
            } else {
                throw new Error('Ошибка загрузки фотографий');
            }
        } catch (error) {
            console.error('Ошибка:', error);
            window.authManager.showNotification('Ошибка загрузки фотографий', 'error');
            this.renderPhotos([]);
        } finally {
            this.showLoading(false);
        }
    }

    async loadPhotoDetails(photoId) {
        try {
            const response = await fetch(`${this.apiUrl}${photoId}/full_info/`, {
                headers: window.authManager.getAuthHeaders()
            });
            
            if (response.ok) {
                return await response.json();
            } else {
                throw new Error('Ошибка загрузки деталей фотографии');
            }
        } catch (error) {
            console.error('Ошибка:', error);
            window.authManager.showNotification('Ошибка загрузки деталей фотографии', 'error');
            return null;
        }
    }

    // Отображение фотографий
    renderPhotos(photos) {
        if (photos.length === 0) {
            this.photosTableBody.innerHTML = '';
            this.photosTableContainer.style.display = 'none';
            this.emptyState.style.display = 'block';
            return;
        }

        this.emptyState.style.display = 'none';
        this.photosTableContainer.style.display = 'block';
        
        this.photosTableBody.innerHTML = photos.map(photo => `
            <tr data-photo-id="${photo.id}">
                <td class="thumbnail-cell" data-label="Миниатюра">
                    <img src="${photo.thumbnail_url || ''}" 
                         alt="${photo.name}" 
                         class="photo-thumbnail"
                         onclick="photoManager.openPhotoView(${photo.id})"
                         loading="lazy">
                </td>
                <td class="name-cell" data-label="Название" onclick="photoManager.openNameEditModal(${photo.id})">
                    <span class="photo-name" title="${photo.name}">${photo.name}</span>
                </td>
                <td class="actions-cell" data-label="Действия">
                    <div class="action-buttons">
                        <button class="btn-action btn-edit" onclick="photoManager.editPhoto(${photo.id})">
                            <span class="icon">✎</span>
                            Редактировать
                        </button>
                        <button class="btn-action btn-delete" onclick="photoManager.confirmDeletePhoto(${photo.id})">
                            <span class="icon">×</span>
                            Удалить
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    // Пагинация
    renderPagination(data) {
        const totalPages = Math.ceil(data.count / 12);
        this.totalPages = totalPages;
        
        console.log(`Rendering pagination: currentPage=${this.currentPage}, totalPages=${totalPages}`);
        
        // Если страниц меньше или равно 1, скрываем пагинацию
        if (totalPages <= 1) {
            this.pagination.innerHTML = '';
            return;
        }

        // Очищаем контейнер пагинации
        this.pagination.innerHTML = '';
        
        // Создаем кнопку "Предыдущая"
        const prevButton = document.createElement('button');
        prevButton.textContent = '← Предыдущая';
        const isPrevDisabled = this.currentPage <= 1;
        prevButton.disabled = isPrevDisabled;
        
        console.log(`Previous button disabled: ${isPrevDisabled} (currentPage: ${this.currentPage})`);
        
        prevButton.addEventListener('click', () => {
            console.log(`Previous button clicked, currentPage: ${this.currentPage}`);
            if (this.currentPage > 1) {
                this.loadPhotos(this.currentPage - 1);
            }
        });
        this.pagination.appendChild(prevButton);
        
        // Определяем диапазон страниц для отображения
        const maxVisiblePages = 5;
        let startPage = Math.max(1, this.currentPage - Math.floor(maxVisiblePages / 2));
        let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
        
        // Корректируем startPage если endPage достиг максимума
        if (endPage - startPage + 1 < maxVisiblePages) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }
        
        // Добавляем первую страницу и многоточие если нужно
        if (startPage > 1) {
            const firstPageButton = document.createElement('button');
            firstPageButton.textContent = '1';
            firstPageButton.addEventListener('click', () => this.loadPhotos(1));
            this.pagination.appendChild(firstPageButton);
            
            if (startPage > 2) {
                const dots = document.createElement('span');
                dots.textContent = '...';
                dots.className = 'pagination-dots';
                this.pagination.appendChild(dots);
            }
        }
        
        // Создаем кнопки для видимых страниц
        for (let i = startPage; i <= endPage; i++) {
            const pageButton = document.createElement('button');
            pageButton.textContent = i;
            
            const isActive = i === this.currentPage;
            if (isActive) {
                pageButton.className = 'active';
            }
            
            console.log(`Page button ${i}: active=${isActive} (currentPage: ${this.currentPage})`);
            
            pageButton.addEventListener('click', () => this.loadPhotos(i));
            this.pagination.appendChild(pageButton);
        }
        
        // Добавляем многоточие и последнюю страницу если нужно
        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                const dots = document.createElement('span');
                dots.textContent = '...';
                dots.className = 'pagination-dots';
                this.pagination.appendChild(dots);
            }
            
            const lastPageButton = document.createElement('button');
            lastPageButton.textContent = totalPages;
            lastPageButton.addEventListener('click', () => this.loadPhotos(totalPages));
            this.pagination.appendChild(lastPageButton);
        }
        
        // Создаем кнопку "Следующая"
        const nextButton = document.createElement('button');
        nextButton.textContent = 'Следующая →';
        const isNextDisabled = this.currentPage >= totalPages;
        nextButton.disabled = isNextDisabled;
        
        console.log(`Next button disabled: ${isNextDisabled} (currentPage: ${this.currentPage}, totalPages: ${totalPages})`);
        
        nextButton.addEventListener('click', () => {
            console.log(`Next button clicked, currentPage: ${this.currentPage}`);
            if (this.currentPage < totalPages) {
                this.loadPhotos(this.currentPage + 1);
            }
        });
        this.pagination.appendChild(nextButton);
    }

    // Просмотр фотографии
    async openPhotoView(photoId) {
        const photoData = await this.loadPhotoDetails(photoId);
        if (!photoData) return;

        this.currentPhotoId = photoId;
        this.viewModalTitle.textContent = photoData.name;
        this.fullImage.src = photoData.image_url;
        this.fullImage.alt = photoData.name;
        this.photoNameDisplay.textContent = photoData.name;
        this.photoDateDisplay.textContent = this.formatDate(photoData.created_at);
        
        this.viewModal.style.display = 'block';
    }

    // Редактирование текущей фотографии
    async editCurrentPhoto() {
        if (!this.currentPhotoId) return;
        
        const photoData = await this.loadPhotoDetails(this.currentPhotoId);
        if (!photoData) return;
        
        this.closeModal(this.viewModal);
        this.openUploadModal(photoData);
    }

    // Редактирование фотографии по ID
    async editPhoto(photoId) {
        const photoData = await this.loadPhotoDetails(photoId);
        if (!photoData) return;
        
        this.openUploadModal(photoData);
    }

    // Подтверждение удаления фотографии
    async confirmDeletePhoto(photoId) {
        if (!confirm('Вы уверены, что хотите удалить эту фотографию?')) {
            return;
        }

        try {
            const response = await fetch(`${this.apiUrl}${photoId}/`, {
                method: 'DELETE',
                headers: window.authManager.getAuthHeaders()
            });
            
            if (response.ok) {
                window.authManager.showNotification('Фотография успешно удалена!', 'success');
                this.loadPhotos(this.currentPage);
            } else {
                throw new Error('Ошибка удаления фотографии');
            }
        } catch (error) {
            console.error('Ошибка:', error);
            window.authManager.showNotification('Ошибка при удалении фотографии', 'error');
        }
    }

    // Удаление текущей фотографии
    async deleteCurrentPhoto() {
        if (!this.currentPhotoId) return;
        
        if (!confirm('Вы уверены, что хотите удалить эту фотографию?')) {
            return;
        }

        try {
            const response = await fetch(`${this.apiUrl}${this.currentPhotoId}/`, {
                method: 'DELETE',
                headers: window.authManager.getAuthHeaders()
            });
            
            if (response.ok) {
                window.authManager.showNotification('Фотография успешно удалена!', 'success');
                this.closeModal(this.viewModal);
                this.loadPhotos(this.currentPage);
            } else {
                throw new Error('Ошибка удаления фотографии');
            }
        } catch (error) {
            console.error('Ошибка:', error);
            window.authManager.showNotification('Ошибка при удалении фотографии', 'error');
        }
    }

    // Утилиты
    showLoading(show) {
        this.loadingSpinner.style.display = show ? 'block' : 'none';
        this.photosTableContainer.style.display = show ? 'none' : 'block';
        
        // Если нет фотографий и загрузка завершена, показываем пустое состояние
        if (!show && this.photosTableBody && this.photosTableBody.children.length === 0) {
            this.photosTableContainer.style.display = 'none';
        }
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('ru-RU', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    handleFormErrors(errorData) {
        let errorMessage = 'Ошибка при сохранении:';
        
        if (errorData.name) {
            errorMessage += `\n- ${errorData.name.join(', ')}`;
        }
        if (errorData.image) {
            errorMessage += `\n- ${errorData.image.join(', ')}`;
        }
        if (errorData.non_field_errors) {
            errorMessage += `\n- ${errorData.non_field_errors.join(', ')}`;
        }
        
        window.authManager.showNotification(errorMessage, 'error');
    }
}

// Инициализация приложения
let authManager, photoManager;

document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing managers');
    authManager = new AuthManager();
    photoManager = new PhotoManager();
    
    // Делаем менеджеры доступными глобально для обработчиков событий
    window.authManager = authManager;
    window.photoManager = photoManager;
    
    // Закрытие модальных окон по клику вне их области
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            if (e.target === document.getElementById('loginModal')) {
                authManager.closeModal(authManager.loginModal);
            } else if (e.target === document.getElementById('registerModal')) {
                authManager.closeModal(authManager.registerModal);
            } else if (e.target === document.getElementById('uploadModal')) {
                photoManager.closeModal(photoManager.uploadModal);
            } else if (e.target === document.getElementById('viewModal')) {
                photoManager.closeModal(photoManager.viewModal);
            } else if (e.target === document.getElementById('editNameModal')) {
                photoManager.closeModal(photoManager.editNameModal);
            }
        }
    });
});