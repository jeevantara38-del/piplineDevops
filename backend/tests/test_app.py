import pytest
from backend.app import app, ITEMS


@pytest.fixture
def client():
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client


def test_health_ok(client):
    res = client.get("/health")
    assert res.status_code == 200
    data = res.get_json()
    assert data["status"] == "ok"


def test_runs_endpoint(client):
    res = client.get("/api/runs")
    assert res.status_code == 200
    data = res.get_json()
    assert data["count"] >= 3


def test_items_crud(client):
    before = len(ITEMS)
    res = client.post("/api/items", json={"name": "Verify Render deploy"})
    assert res.status_code == 201
    assert res.get_json()["name"] == "Verify Render deploy"
    assert len(ITEMS) == before + 1
    ITEMS.pop()


def test_items_validation_error(client):
    res = client.post("/api/items", json={})
    assert res.status_code == 400


def test_simulated_500_error(client):
    res = client.get("/api/error")
    assert res.status_code == 500


def test_prometheus_metrics_exposed(client):
    client.get("/health")
    res = client.get("/metrics")
    assert res.status_code == 200
    assert b"http_requests_total" in res.data
    assert b"app_up" in res.data
