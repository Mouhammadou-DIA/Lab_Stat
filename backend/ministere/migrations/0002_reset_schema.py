from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ('ministere', '0001_initial'),
    ]

    def rebuild_table(apps, schema_editor):
        vendor = schema_editor.connection.vendor
        if vendor == 'sqlite':
            schema_editor.execute("DROP TABLE IF EXISTS ministere_besoin;")
            schema_editor.execute(
                """
                CREATE TABLE ministere_besoin (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    branche_activite VARCHAR(300) NOT NULL,
                    region VARCHAR(100) NOT NULL,
                    emplois_generes INTEGER NOT NULL DEFAULT 0,
                    annee INTEGER NOT NULL
                );
                """
            )
        else:
            schema_editor.execute("DROP TABLE IF EXISTS ministere_besoin;")
            schema_editor.execute(
                """
                CREATE TABLE ministere_besoin (
                    id BIGSERIAL PRIMARY KEY,
                    branche_activite VARCHAR(300) NOT NULL,
                    region VARCHAR(100) NOT NULL,
                    emplois_generes INTEGER NOT NULL DEFAULT 0,
                    annee INTEGER NOT NULL
                );
                """
            )

    def drop_table(apps, schema_editor):
        schema_editor.execute("DROP TABLE IF EXISTS ministere_besoin;")

    operations = [
        migrations.RunPython(rebuild_table, reverse_code=drop_table),
    ]

