from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("brands", "0001_initial"),
        ("vendors", "0002_simplify_registration"),
    ]

    operations = [
        migrations.AddField(
            model_name="vendor",
            name="brands",
            field=models.ManyToManyField(
                blank=True,
                help_text="Cylinder brands this shop sells.",
                related_name="vendors",
                to="brands.brand",
            ),
        ),
    ]
