from django.urls import path, include
from rest_framework.routers import DefaultRouter
from apps.users.views import ProfileViewSet

router = DefaultRouter()
# Registrations are mapped to root since URLs are nested under api/v1/users/
router.register('', ProfileViewSet, basename='profile')

urlpatterns = [
    path('', include(router.urls)),
]
