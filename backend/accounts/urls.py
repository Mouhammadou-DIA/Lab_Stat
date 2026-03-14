from django.urls import path
from . import views
from rest_framework_simplejwt.views import TokenRefreshView

urlpatterns = [
    path('login/',   views.CustomLoginView.as_view(),  name='login'),
    path('refresh/', TokenRefreshView.as_view(),        name='token_refresh'),
    path('me/',      views.MeView.as_view(),            name='me'),
    path('users/',   views.UserListCreateView.as_view(), name='users'),
]