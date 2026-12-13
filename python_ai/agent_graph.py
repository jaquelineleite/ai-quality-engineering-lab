"""Orquestração experimental de avaliação, sem efeitos externos."""
from typing import Callable, TypedDict, Literal
from pydantic import BaseModel, ConfigDict, ValidationError
from langgraph.graph import StateGraph, START, END

class Assessment(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    classification: Literal["TEST_AUTOMATION", "APPLICATION_BUG", "ENVIRONMENT", "TEST_DATA", "API_DEPENDENCY", "UNKNOWN"]
    summary: str

class State(TypedDict, total=False):
    evidence: str
    assessment: dict
    status: str

def build_graph(evaluate: Callable[[str], dict]):
    def assess(state: State):
        try:
            result = Assessment.model_validate(evaluate(state["evidence"]))
        except (ValidationError, TimeoutError):
            return {"assessment": {}, "status": "REVIEW_REQUIRED"}
        return {"assessment": result.model_dump(), "status": "REVIEW_REQUIRED"}

    graph = StateGraph(State)
    graph.add_node("assess", assess)
    graph.add_edge(START, "assess")
    graph.add_edge("assess", END)
    return graph.compile()
