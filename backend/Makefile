VENV ?= $(HOME)/.venvs/mathrix
PYTHON := $(VENV)/bin/python
UVICORN := $(VENV)/bin/uvicorn
PORT ?= 8000

.PHONY: install run tag-2026-DONT

install:
	python3 -m venv $(VENV)
	$(PYTHON) -m pip install --upgrade pip
	$(PYTHON) -m pip install -r requirements.txt

run:
	@if [ ! -x "$(UVICORN)" ]; then $(MAKE) install; fi
	$(UVICORN) main:app --reload --host 0.0.0.0 --port $(PORT)

tag-2026-DONT: (DONT RUN THIS)
	@if [ ! -x "$(PYTHON)" ]; then $(MAKE) install; fi
	$(PYTHON) -c "from dotenv import load_dotenv; load_dotenv(); from utils.db_service import MongoDBService; print(MongoDBService().tag_existing_as_2026())"
