from django.contrib.auth.models import AbstractUser
from django.db import models


class CustomUser(AbstractUser):
    """Расширенная модель пользователя"""
    
    # Явно исключаем поля, которые не нужны
    is_staff = None
    is_superuser = None
    groups = None
    user_permissions = None
    
    email = models.EmailField(
        unique=True,
        verbose_name="Email",
        help_text="Адрес электронной почты"
    )
    
    # Переопределяем поле username для использования как логин
    username = models.CharField(
        max_length=150,
        unique=True,
        verbose_name="Логин",
        help_text="Уникальный логин пользователя"
    )
    
    first_name = models.CharField(
        max_length=150,
        blank=True,
        verbose_name="Имя"
    )
    
    last_name = models.CharField(
        max_length=150,
        blank=True,
        verbose_name="Фамилия"
    )
    
    date_joined = models.DateTimeField(
        auto_now_add=True,
        verbose_name="Дата регистрации"
    )
    
    is_active = models.BooleanField(
        default=True,
        verbose_name="Активен"
    )

    USERNAME_FIELD = 'username'
    REQUIRED_FIELDS = ['email']

    class Meta:
        verbose_name = "Пользователь"
        verbose_name_plural = "Пользователи"
        ordering = ['-date_joined']

    def __str__(self):
        return self.username

    @property
    def full_name(self):
        """Полное имя пользователя"""
        return f"{self.first_name} {self.last_name}".strip() or self.username