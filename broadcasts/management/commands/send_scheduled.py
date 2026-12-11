from django.core.management.base import BaseCommand
from django.utils import timezone
from broadcasts.models import Broadcast


class Command(BaseCommand):
    help = "Publish scheduled broadcasts"

    def handle(self, *args, **options):
        now = timezone.now()

        broadcasts = Broadcast.objects.filter(
            status=Broadcast.Status.SCHEDULED,
            scheduled_at__lte=now
        )

        count = broadcasts.update(
            status=Broadcast.Status.SENT,
            sent_at=now
        )

        self.stdout.write(
            self.style.SUCCESS(
                f"{count} broadcasts published."
            )
        )
