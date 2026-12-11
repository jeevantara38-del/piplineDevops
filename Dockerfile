FROM node:22-slim

WORKDIR /app

# Install Python 3 + pip
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pip \
    && rm -rf /var/lib/apt/lists/*

# Install backend dependencies
COPY backend/requirements.txt ./backend/
RUN pip3 install --no-cache-dir --break-system-packages -r backend/requirements.txt

# Install & build frontend as a production Node server
COPY frontend/package.json ./frontend/
RUN cd frontend && npm install --legacy-peer-deps
COPY frontend/ ./frontend/
RUN cd frontend && NITRO_PRESET=node-server npm run build

# Copy backend code
COPY backend/ ./backend/

ENV FLASK_ENV=production
EXPOSE 5000

CMD ["sh", "-c", "NITRO_PORT=4173 NITRO_HOST=127.0.0.1 node /app/frontend/.output/server/index.mjs & sleep 2 && exec gunicorn --bind 0.0.0.0:${PORT:-5000} --workers 2 backend.app:app"]
