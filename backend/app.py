import os
import time
import urllib.error
import urllib.request
from flask import Flask, jsonify, request, Response
from prometheus_client import (
    Counter,
    Histogram,
    Gauge,
    generate_latest,
    CONTENT_TYPE_LATEST,
)

app = Flask(__name__)

ITEMS = [
    {"id": 1, "name": "Configure GitHub Actions CI", "done": True},
    {"id": 2, "name": "Containerize PipelineOps with Docker", "done": True},
    {"id": 3, "name": "Deploy to Render with /health smoke test", "done": True},
]

RUNS = [
    {
        "id": "128",
        "sha": "a3f9c21",
        "message": "feat: add /health endpoint",
        "branch": "main",
        "author": "jeevan",
        "status": "success",
        "duration": "2m 41s",
    },
    {
        "id": "127",
        "sha": "9be1d04",
        "message": "test: break price calc on purpose",
        "branch": "demo/fail",
        "author": "jeevan",
        "status": "failed",
        "duration": "1m 02s",
    },
    {
        "id": "126",
        "sha": "51ac7e8",
        "message": "chore: tag images with commit SHA",
        "branch": "main",
        "author": "priya",
        "status": "success",
        "duration": "2m 37s",
    },
]

REQUEST_COUNT = Counter(
    "http_requests_total",
    "Total HTTP requests",
    ["method", "endpoint", "status"],
)
REQUEST_LATENCY = Histogram(
    "http_request_duration_seconds",
    "HTTP request latency in seconds",
    ["endpoint"],
)
APP_UP = Gauge("app_up", "Application health status (1 = up, 0 = down)")
APP_UP.set(1)


@app.before_request
def start_timer():
    request._start_time = time.time()


@app.after_request
def record_metrics(response):
    endpoint = request.endpoint or "unknown"
    if endpoint != "metrics":
        latency = time.time() - getattr(request, "_start_time", time.time())
        REQUEST_LATENCY.labels(endpoint=endpoint).observe(latency)
        REQUEST_COUNT.labels(
            method=request.method,
            endpoint=endpoint,
            status=str(response.status_code),
        ).inc()
    return response


@app.route("/health", methods=["GET"])
def health():
    return jsonify(
        {
            "status": "ok",
            "service": "pipelineops-fullstack",
            "version": os.getenv("APP_VERSION", "1.0.0"),
        }
    ), 200


@app.route("/api/runs", methods=["GET"])
def list_runs():
    return jsonify({"runs": RUNS, "count": len(RUNS)}), 200


@app.route("/api/items", methods=["GET"])
def list_items():
    return jsonify({"items": ITEMS, "count": len(ITEMS)}), 200


@app.route("/api/items", methods=["POST"])
def create_item():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    if not name:
        return jsonify({"error": "Field 'name' is required"}), 400
    item = {
        "id": len(ITEMS) + 1,
        "name": name,
        "done": bool(data.get("done", False)),
    }
    ITEMS.append(item)
    return jsonify(item), 201


@app.route("/api/error", methods=["GET"])
def trigger_error():
    """Intentional HTTP 500 endpoint for live Prometheus alert demo."""
    return jsonify({"error": "Simulated 500 error for monitoring alert demo"}), 500


@app.route("/metrics", methods=["GET"])
def metrics():
    return Response(generate_latest(), mimetype=CONTENT_TYPE_LATEST)


@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_frontend(path):
    target = f"http://127.0.0.1:4173/{path}"
    if request.query_string:
        target += f"?{request.query_string.decode()}"
    try:
        with urllib.request.urlopen(target, timeout=10) as resp:
            return Response(
                resp.read(),
                status=resp.status,
                content_type=resp.headers.get("Content-Type", "text/html"),
            )
    except urllib.error.HTTPError as err:
        return Response(
            err.read(),
            status=err.code,
            content_type=err.headers.get("Content-Type", "text/html"),
        )
    except Exception:
        return jsonify(
            {
                "service": "pipelineops-fullstack",
                "status": "running",
                "endpoints": [
                    "/health",
                    "/api/runs",
                    "/api/items",
                    "/api/error",
                    "/metrics",
                ],
            }
        ), 200


if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    app.run(host="0.0.0.0", port=port)
