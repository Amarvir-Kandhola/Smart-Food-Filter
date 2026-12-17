#!/usr/bin/env bash
# Stop and remove the demo containers.
podman rm -f sff-frontend sff-backend sff-mongo sff-postgres 2>/dev/null || true
