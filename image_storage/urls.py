from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.views.generic import TemplateView
from django.http import FileResponse, Http404
from django.views.decorators.cache import never_cache
import os

def serve_js_file(request, filename):
    """Обслуживание JavaScript файлов из папки templates"""
    file_path = os.path.join(settings.BASE_DIR, 'templates', filename)
    if os.path.exists(file_path) and filename.endswith('.js'):
        return FileResponse(open(file_path, 'rb'), content_type='application/javascript')
    raise Http404("JavaScript file not found")

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('accounts.urls')),
    path('api/', include('photos.urls')),
    path('js/<str:filename>', never_cache(serve_js_file), name='serve_js'),
    path('', TemplateView.as_view(template_name='index.html'), name='home'),
]

# Стандартный способ обслуживания статических файлов в режиме разработки
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATICFILES_DIRS[0])