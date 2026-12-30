# ==============================================================================
# Stage 1: deps (Dependency Installer)
# ==============================================================================
# Use the lightweight Alpine Linux Node.js 20 image as the build/install stage.
FROM node:20-alpine AS deps

# Set the working directory inside the container for all subsequent commands.
WORKDIR /app

# Copy only package manifests first.
# Why? Docker caches each instruction as a layer. If package.json hasn't changed,
# Docker reuses the cached `npm install` layer even when server.js changes.
COPY package*.json ./

# Install only production dependencies (skip devDependencies) and clean the npm
# cache to keep the layer small.
RUN npm install --omit=dev && npm cache clean --force


# ==============================================================================
# Stage 2: runner (Production Runtime)
# ==============================================================================
# Start from a fresh, clean node:20-alpine image so no build caches, temp files,
# or unnecessary artifacts from Stage 1 leak into the final production image.
FROM node:20-alpine AS runner

# Tell Node.js and Express to run in production mode (e.g., view caching,
# less verbose error responses).
ENV NODE_ENV=production

WORKDIR /app

# Copy only the installed node_modules from Stage 1, setting ownership to the
# built-in non-root `node` user so the app can read them without root access.
COPY --from=deps --chown=node:node /app/node_modules ./node_modules

# Copy the application manifest and entrypoint source code.
COPY --chown=node:node package.json server.js ./

# Drop root privileges: run the container process as the non-root `node` user
# (already created by the official node:20-alpine base image).
USER node

# Document the port the Express server listens on at runtime.
# (Does not publish the port by itself; use `-p 3000:3000` with `docker run`.)
EXPOSE 3000

# Built-in container health check: Docker periodically hits GET /health and
# marks the container healthy/unhealthy based on the exit code.
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

# Use exec form (`["node", "server.js"]`) instead of shell form so Node runs
# directly as PID 1 and receives SIGTERM signals from `docker stop`.
CMD ["node", "server.js"]
