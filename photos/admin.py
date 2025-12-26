from django.contrib import admin
from .models import Photo


@admin.register(Photo)
class PhotoAdmin(admin.ModelAdmin):
    """Админ-панель для модели Photo"""
    
    list_display = ['name', 'created_at', 'updated_at']
    list_filter = ['created_at', 'updated_at']
    search_fields = ['name']
    readonly_fields = ['thumbnail', 'created_at', 'updated_at']
    
    fieldsets = (
        ('Основная информация', {
            'fields': ('name', 'image')
        }),
        ('Автоматически создаваемые поля', {
            'fields': ('thumbnail', 'created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )