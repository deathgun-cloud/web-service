import os
from django.db import models
from django.conf import settings
from django.core.validators import FileExtensionValidator
from PIL import Image
from io import BytesIO
from django.core.files.base import ContentFile


class Photo(models.Model):
    """Модель для хранения фотографий"""
    
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='photos',
        verbose_name="Владелец"
    )
    
    name = models.CharField(
        max_length=255, 
        verbose_name="Наименование",
        help_text="Название фотографии"
    )
    
    image = models.ImageField(
        upload_to='photos/',
        verbose_name="Изображение",
        validators=[FileExtensionValidator(allowed_extensions=['jpg', 'jpeg', 'png', 'gif'])],
        help_text="Поддерживаемые форматы: JPG, JPEG, PNG, GIF"
    )
    
    thumbnail = models.ImageField(
        upload_to='thumbnails/',
        blank=True,
        null=True,
        verbose_name="Миниатюра"
    )
    
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name="Дата создания"
    )
    
    updated_at = models.DateTimeField(
        auto_now=True,
        verbose_name="Дата обновления"
    )

    class Meta:
        verbose_name = "Фотография"
        verbose_name_plural = "Фотографии"
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} ({self.owner.username})"

    def save(self, *args, **kwargs):
        """Переопределяем метод save для создания миниатюры"""
        super().save(*args, **kwargs)
        
        if self.image and not self.thumbnail:
            self.create_thumbnail()

    def create_thumbnail(self, size=(200, 200)):
        """Создание миниатюры изображения"""
        if not self.image:
            return
            
        try:
            image = Image.open(self.image.path)
            image.thumbnail(size, Image.Resampling.LANCZOS)
            
            # Создаем BytesIO объект для сохранения миниатюры
            thumb_io = BytesIO()
            
            # Определяем формат изображения
            image_format = image.format if image.format else 'JPEG'
            if image_format == 'JPEG':
                image.save(thumb_io, format='JPEG', quality=85)
            else:
                image.save(thumb_io, format=image_format)
            
            # Создаем имя файла для миниатюры
            thumb_name = f"thumb_{os.path.basename(self.image.name)}"
            
            # Сохраняем миниатюру
            self.thumbnail.save(
                thumb_name,
                ContentFile(thumb_io.getvalue()),
                save=False
            )
            
            super().save(update_fields=['thumbnail'])
            
        except Exception as e:
            print(f"Ошибка при создании миниатюры: {e}")

    def delete(self, *args, **kwargs):
        """Переопределяем метод delete для удаления файлов"""
        if self.image:
            if os.path.isfile(self.image.path):
                os.remove(self.image.path)
        
        if self.thumbnail:
            if os.path.isfile(self.thumbnail.path):
                os.remove(self.thumbnail.path)
                
        super().delete(*args, **kwargs)