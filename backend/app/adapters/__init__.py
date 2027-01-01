"""Adapter protocol definitions and concrete implementations."""

from app.adapters.local_json import (
    JsonlAnnotationAdapter,
    LocalJsonConfigAdapter,
    LocalJsonRoutingAdapter,
    LocalJsonTelemetryAdapter,
    LocalJsonTicketAdapter,
)
from app.adapters.protocols import (
    AnnotationAdapter,
    ConfigAdapter,
    RoutingAdapter,
    TelemetryAdapter,
    TicketAdapter,
)

__all__ = [
    "AnnotationAdapter",
    "ConfigAdapter",
    "JsonlAnnotationAdapter",
    "LocalJsonConfigAdapter",
    "LocalJsonRoutingAdapter",
    "LocalJsonTelemetryAdapter",
    "LocalJsonTicketAdapter",
    "RoutingAdapter",
    "TelemetryAdapter",
    "TicketAdapter",
]
