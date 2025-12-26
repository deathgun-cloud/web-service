from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser
from django.shortcuts import get_object_or_404
from .models import Photo
from .serializers import PhotoSerializer, PhotoListSerializer


class PhotoViewSet(viewsets.ModelViewSet):
    """ViewSet для работы с фотографиями"""
    
    serializer_class = PhotoSerializer
    parser_classes = (MultiPartParser, FormParser)
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        """Возвращаем только фотографии текущего пользователя"""
        return Photo.objects.filter(owner=self.request.user)

    def get_serializer_class(self):
        """Выбор сериализатора в зависимости от действия"""
        if self.action == 'list':
            return PhotoListSerializer
        return PhotoSerializer

    def perform_create(self, serializer):
        """Создание фотографии с привязкой к текущему пользователю"""
        serializer.save(owner=self.request.user)

    def create(self, request, *args, **kwargs):
        """Создание новой фотографии"""
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            photo = serializer.save(owner=request.user)
            return Response(
                PhotoSerializer(photo, context={'request': request}).data,
                status=status.HTTP_201_CREATED
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def update(self, request, *args, **kwargs):
        """Обновление фотографии"""
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        
        # Проверяем, что пользователь является владельцем фотографии
        if instance.owner != request.user:
            return Response(
                {'error': 'У вас нет прав для редактирования этой фотографии'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        # Сохраняем старые файлы для возможного удаления
        old_image = instance.image
        old_thumbnail = instance.thumbnail
        
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        if serializer.is_valid():
            # Если изображение изменилось, удаляем старую миниатюру
            if 'image' in request.data and old_image != request.data['image']:
                instance.thumbnail = None
            
            photo = serializer.save()
            return Response(
                PhotoSerializer(photo, context={'request': request}).data
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def destroy(self, request, *args, **kwargs):
        """Удаление фотографии"""
        instance = self.get_object()
        
        # Проверяем, что пользователь является владельцем фотографии
        if instance.owner != request.user:
            return Response(
                {'error': 'У вас нет прав для удаления этой фотографии'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        instance.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=['get'])
    def full_info(self, request, pk=None):
        """Получение полной информации о фотографии"""
        photo = get_object_or_404(Photo, pk=pk, owner=request.user)
        serializer = PhotoSerializer(photo, context={'request': request})
        return Response(serializer.data)