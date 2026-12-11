from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("vendors", "0003_vendor_brands"),
    ]

    operations = [
        migrations.AddField(
            model_name="vendor",
            name="phone_verified",
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name="vendor",
            name="terms_accepted_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
