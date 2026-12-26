# ChangelogForge — static studio + Python CLI in one small image.
#   docker build -t changelog-forge .
#   docker run --rm -p 8080:8080 changelog-forge        # web studio
#   git log --oneline | docker run --rm -i changelog-forge \
#       python3 /app/cli/changelog_forge.py --current 1.4.2   # CLI
FROM python:3.12-alpine

WORKDIR /app
COPY index.html icon.svg manifest.json robots.txt sitemap.xml ./
COPY assets ./assets
COPY cli ./cli

# Drop root: the studio is read-only static files.
RUN adduser -D forge && chown -R forge /app
USER forge

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s \
  CMD wget -qO- http://127.0.0.1:8080/ >/dev/null || exit 1
CMD ["python3", "-m", "http.server", "8080"]
