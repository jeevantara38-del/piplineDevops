FROM node:22-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=5000

RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pip \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY frontend/package.json ./frontend/
RUN cd /app/frontend && npm install --legacy-peer-deps
COPY frontend/ ./frontend/
RUN cd /app/frontend && npm run build

COPY backend/requirements.txt ./backend/
RUN pip3 install --break-system-packages --no-cache-dir -r /app/backend/requirements.txt
COPY backend/ ./backend/

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD python3 -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:5000/health')" || exit 1

CMD ["sh", "-c", "(cd /app/frontend && npx vite preview --host 127.0.0.1 --port 4173) & sleep 2 && exec gunicorn --bind 0.0.0.0:${PORT:-5000} --workers 2 backend.app:app"]
