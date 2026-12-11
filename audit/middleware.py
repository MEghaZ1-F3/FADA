from .models import AuditLog


class AuditMiddleware:

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)

        if (
            request.path.startswith("/api/")
            and request.method in ["POST", "PUT", "PATCH", "DELETE"]
            and response.status_code < 400
            and request.user.is_authenticated
        ):
            AuditLog.objects.create(
                user=request.user,
                action=f"{request.method} {request.path}",
                details=f"HTTP {response.status_code}",
                ip_address=self.get_client_ip(request)
            )

        return response

    def get_client_ip(self, request):
        return request.META.get("REMOTE_ADDR")
