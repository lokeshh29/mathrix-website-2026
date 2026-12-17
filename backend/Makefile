VENV ?= $(HOME)/.venvs/mathrix
PYTHON := $(VENV)/bin/python
UVICORN := $(VENV)/bin/uvicorn
PORT ?= 8000

.PHONY: install run

install:
	python3 -m venv $(VENV)
	$(PYTHON) -m pip install --upgrade pip
	$(PYTHON) -m pip install -r requirements.txt

run:
	@if [ ! -x "$(UVICORN)" ]; then $(MAKE) install; fi
	$(UVICORN) main:app --reload --host 0.0.0.0 --port $(PORT)
