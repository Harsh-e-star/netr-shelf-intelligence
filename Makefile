.PHONY: setup mock crawl backend frontend test test-backend eval kill-demo build export-snapshot restore-snapshot

setup:
	uv sync --locked
	cd frontend && npm ci

mock:
	.venv/bin/python quickshelf_mock.py --port 8765

crawl:
	.venv/bin/python -m backend.app.crawler.cli --base-url http://127.0.0.1:8765

backend:
	.venv/bin/uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload

frontend:
	cd frontend && npm run dev

build:
	cd frontend && npm run build

test: build
	.venv/bin/pytest backend/tests -v

test-backend:
	.venv/bin/pytest backend/tests -v -m "not frontend_build"

eval:
	.venv/bin/python scripts/run_evaluations.py

kill-demo:
	.venv/bin/python scripts/kill_restart_demo.py

export-snapshot:
	.venv/bin/python scripts/snapshot.py export

restore-snapshot:
	.venv/bin/python scripts/snapshot.py restore
