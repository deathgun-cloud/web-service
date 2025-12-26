from rest_framework import serializers
from .models import Photo


class PhotoSerializer(serializers.ModelSerializer):
    """Сериализатор для модели Photo"""
    
    image_url = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()
    
    class Meta:
        model = Photo
        fields = [
            'id', 
            'name', 
            'image', 
            'thumbnail',
            'image_url',
            'thumbnail_url',
            'created_at', 
            'updated_at'
        ]
        read_only_fields = ['thumbnail', 'created_at', 'updated_at']

    def get_image_url(self, obj):
        """Получение полного URL изображения"""
        if obj.image:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.image.url)
            return obj.image.url
        return None

    def get_thumbnail_url(self, obj):
        """Получение полного URL миниатюры"""
        if obj.thumbnail:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.thumbnail.url)
            return obj.thumbnail.url
        return None

    def validate_name(self, value):
        """Валидация наименования"""
        if not value.strip():
            raise serializers.ValidationError("Наименование не может быть пустым")
        return value.strip()

    def validate_image(self, value):
        """Валидация изображения"""
        if value.size > 10 * 1024 * 1024:  # 10MB
            raise serializers.ValidationError("Размер файла не должен превышать 10MB")
        return value


class PhotoListSerializer(serializers.ModelSerializer):
    """Упрощенный сериализатор для списка фотографий"""
    
    thumbnail_url = serializers.SerializerMethodField()
    
    class Meta:
        model = Photo
        fields = ['id', 'name', 'thumbnail_url', 'created_at']

    def get_thumbnail_url(self, obj):
        """Получение полного URL миниатюры"""
        if obj.thumbnail:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.thumbnail.url)
            return obj.thumbnail.url
        return None