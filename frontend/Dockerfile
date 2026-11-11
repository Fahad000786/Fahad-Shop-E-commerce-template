# Fahad Shop frontend - Vite dev server
# Runs inside Docker Compose; the browser reaches it on http://localhost:5173
# and calls the backend directly at http://localhost:8000 (mapped by Compose).
FROM node:26-alpine

WORKDIR /app

ENV NODE_ENV=development \
    CHOKIDAR_USEPOLLING=true

# Install dependencies first (better layer caching).
COPY package.json package-lock.json ./
RUN npm install

# Copy application source.
COPY . .

EXPOSE 5173

# --host allows access from outside the container (Docker Compose port mapping).
CMD ["npm", "run", "dev", "--", "--host"]
