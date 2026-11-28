"""Typed API request and response models."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class AskRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=1000)
    reporting_date: str | None = None
    start_day: str | None = None
    end_day: str | None = None
    city: str | None = None
    store_id: str | None = None
    keyword: str | None = None


class ToolTrace(BaseModel):
    tool: str
    arguments: dict[str, Any]
    result: dict[str, Any] | list[Any]


class AskResponse(BaseModel):
    answer: str
    provider: str
    model: str
    grounded: bool
    interpreted_date_range: list[str | None]
    tool_traces: list[ToolTrace]
    limitations: list[str]
    error: str | None = None
