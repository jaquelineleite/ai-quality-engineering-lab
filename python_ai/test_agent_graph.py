import pytest
from agent_graph import build_graph

def test_valid_assessment_requires_review():
    graph = build_graph(lambda _: {"classification": "APPLICATION_BUG", "summary": "Falha sintética"})
    result = graph.invoke({"evidence": "HTTP 500"})
    assert result["assessment"]["classification"] == "APPLICATION_BUG"
    assert result["status"] == "REVIEW_REQUIRED"

@pytest.mark.parametrize("response", [{}, {"classification": "INVALID", "summary": "x"}, {"classification": "UNKNOWN", "summary": "x", "extra": True}])
def test_invalid_assessment(response):
    result = build_graph(lambda _: response).invoke({"evidence": "synthetic"})
    assert result["assessment"] == {}
    assert result["status"] == "REVIEW_REQUIRED"

def test_timeout_requires_review():
    def evaluate(_):
        raise TimeoutError()
    assert build_graph(evaluate).invoke({"evidence": "synthetic"})["status"] == "REVIEW_REQUIRED"
