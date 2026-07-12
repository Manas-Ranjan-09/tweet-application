#!/bin/sh

# If DB_HOST is defined, check port availability before starting
if [ -n "$DB_HOST" ]; then
    echo "Waiting for PostgreSQL database at $DB_HOST:5432..."
    while ! nc -z "$DB_HOST" 5432; do
      sleep 1
    done
    echo "PostgreSQL started!"
fi

# Run Django database migrations
echo "Applying database migrations..."
python manage.py migrate --noinput

# Collect Django static files
echo "Collecting static files..."
python manage.py collectstatic --noinput

# Start ASGI server using Daphne
echo "Starting Daphne ASGI WebServer..."
exec daphne -b 0.0.0.0 -p 8000 config.asgi:application
