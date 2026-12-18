FROM oven/bun:1

WORKDIR /app

# Install backend and frontend dependencies first for better layer caching
COPY package.json bun.lock ./
COPY web/package.json web/bun.lock ./web/
RUN bun install --frozen-lockfile && bun install --cwd=web --frozen-lockfile

# Copy application source, official syllabus PDFs, and prebuilt assets
COPY tsconfig.json ./
COPY src ./src
COPY scripts ./scripts
COPY web ./web
COPY data ./data
COPY public ./public

# Rebuild the production frontend bundle
RUN bun run build:web

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

# Ensure cohort_state.json exists on fresh containers (idempotent with live Geniffy), then serve
CMD ["sh", "-c", "[ -f data/cohort_state.json ] || bun run seed; exec bun run src/server.ts"]
