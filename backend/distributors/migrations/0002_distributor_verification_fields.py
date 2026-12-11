from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("distributors", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="distributor",
            name="phone_verified",
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name="distributor",
            name="terms_accepted_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
