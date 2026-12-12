from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path("admin/", admin.site.urls),
    path("", include("accounts.urls")),
    path("api/", include("accounts.api_urls")),
    path("api/communication/", include("communication.urls")),
    path("api/grievances/", include("grievances.urls")),
    path("api/broadcasts/", include("broadcasts.urls")),
    path("api/classchat/", include("classchat.urls")),
]