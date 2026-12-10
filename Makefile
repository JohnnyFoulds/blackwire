PYTHON ?= python3
PORT ?= 8080

.PHONY: test bundle serve sim

test:
	cd python && $(PYTHON) -m pytest -q

bundle:
	$(PYTHON) tools/bundle_python.py

sim:
	$(PYTHON) tools/simulate.py --games 12

serve: bundle
	$(PYTHON) -m http.server $(PORT) --bind 127.0.0.1 --directory web
