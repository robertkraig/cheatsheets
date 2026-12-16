PORT ?= 8000

.DEFAULT_GOAL := help
.PHONY: help install build run dev api web test clean

help: ## Show this list
	@awk -F ':.*## ' '/^[a-z]+:.*## / {printf "  make %-8s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

install: web/node_modules/.package-lock.json ## Install Python and web dependencies
	uv sync

# Reinstalls only when the web dependencies change.
web/node_modules/.package-lock.json: web/package.json web/package-lock.json
	npm --prefix web ci
	@touch $@

build: install ## Type-check and build the web app
	npm --prefix web run build

run: build ## Build everything and serve the quiz (PORT=8000)
	uv run uvicorn app.main:app --port $(PORT)

dev: install ## Run the API and web app with live reload
	@$(MAKE) -j2 api web

# The web dev server forwards API calls to port 8000, so that port is fixed here.
api:
	uv run uvicorn app.main:app --port 8000 --reload --reload-dir app --reload-dir data --reload-include '*.yaml'

web:
	npm --prefix web run dev

test: build ## Run the Python tests and the web type-check and build
	uv run pytest

clean: ## Remove the web build and installed dependencies
	rm -rf .venv .pytest_cache web/dist web/node_modules
