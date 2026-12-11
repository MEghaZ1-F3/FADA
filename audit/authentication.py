from rest_framework.authentication import TokenAuthentication
from audit.models import AuditLog


class AuditedTokenAuthentication(TokenAuthentication):
    def authenticate(self, request):
        result = super().authenticate(request)

        if result is not None:
            user, token = result

            if (
                request.method in ["POST", "PUT", "PATCH", "DELETE"]
                and request.path.startswith("/api/")
            ):
                AuditLog.objects.create(
                    user=user,
                    action=f"{request.method} {request.path}",
                    details="Token-authenticated API request",
                    ip_address=request.META.get("REMOTE_ADDR"),
                )

        return result
