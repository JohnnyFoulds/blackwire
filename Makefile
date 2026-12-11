PYTHON ?= python3
NODE ?= node
PORT ?= 8080

.PHONY: test test-rules bundle serve serve-web sim

test:
	cd python && $(PYTHON) -m pytest -q

test-rules:
	$(NODE) tools/test_rules.mjs

bundle:
	$(PYTHON) tools/bundle_python.py

sim:
	$(PYTHON) tools/simulate.py --games 12

serve-web:
	$(PYTHON) -m http.server $(PORT) --bind 127.0.0.1 --directory web

serve: bundle
	$(PYTHON) -m http.server $(PORT) --bind 127.0.0.1 --directory web
