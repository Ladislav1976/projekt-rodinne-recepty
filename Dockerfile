FROM node:20-alpine AS frontend-build
WORKDIR /app/frontend
COPY frontend/ ./
RUN npm install --legacy-peer-deps
RUN npm run build


FROM python:3.9-slim
WORKDIR /app
COPY .env /app/.env



RUN apt-get update && apt-get install -y \
    build-essential \
    libjpeg-dev \
    zlib1g-dev \
    libmariadb-dev \
    pkg-config \
    && rm -rf /var/lib/apt/lists/*





COPY api/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY api/ .
COPY --from=frontend-build /app/frontend/build ./static_frontend

RUN mkdir -p /app/media /app/staticfiles

ENV PYTHONDONTWRITEBYTECODE 1
ENV PYTHONUNBUFFERED 1
ENV DJANGO_DEBUG False


RUN pip show python-dotenv
RUN DJANGO_SECRET_KEY=build-key \
    DATABASE_URL="sqlite:///:memory:" \
    python manage.py collectstatic --noinput

CMD ["sh", "-c", "mkdir -p /app/media/image /app/media/profile_image && python manage.py migrate --noinput && gunicorn FilkaWebRecepty.wsgi:application --bind 0.0.0.0:8000"]
