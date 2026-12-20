import os

# Ensure pytest always runs against isolated local SQLite, never production Neon.
os.environ.pop("DATABASE_URL", None)
