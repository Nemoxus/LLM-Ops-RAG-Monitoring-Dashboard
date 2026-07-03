"""
WebSocket router — real-time live feed of ingested traces.

Maintains a global set of connected WebSocket clients.
The `broadcast_trace` function is called by the ingest router to push
new trace events to all connected dashboard clients.
"""
from __future__ import annotations

import asyncio
import json
from typing import Any

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from loguru import logger

router = APIRouter()

# Global registry of active WebSocket connections
connected_clients: set[WebSocket] = set()

_PING_INTERVAL_SECONDS = 30


@router.websocket("/ws/live-feed")
async def live_feed(websocket: WebSocket) -> None:
    """Accept a WebSocket connection and keep it alive with periodic pings."""
    await websocket.accept()
    connected_clients.add(websocket)
    logger.info(
        "WebSocket client connected. Total clients: {}", len(connected_clients)
    )

    try:
        while True:
            # Wait for either a client message or the ping interval
            try:
                await asyncio.wait_for(
                    websocket.receive_text(),
                    timeout=_PING_INTERVAL_SECONDS,
                )
            except asyncio.TimeoutError:
                # Send keepalive ping
                await websocket.send_json({"type": "ping"})
    except WebSocketDisconnect:
        logger.info("WebSocket client disconnected normally.")
    except Exception as exc:  # noqa: BLE001
        logger.warning("WebSocket error: {}", exc)
    finally:
        connected_clients.discard(websocket)
        logger.info(
            "WebSocket removed. Remaining clients: {}", len(connected_clients)
        )


async def broadcast_trace(trace_data: dict[str, Any]) -> None:
    """Push a trace event JSON to all currently connected WebSocket clients.

    Dead connections are removed from the registry automatically.
    """
    if not connected_clients:
        return

    payload = json.dumps({"type": "trace", "data": trace_data}, default=str)
    dead: set[WebSocket] = set()

    for ws in list(connected_clients):
        try:
            await ws.send_text(payload)
        except Exception:  # noqa: BLE001
            dead.add(ws)

    connected_clients.difference_update(dead)
    if dead:
        logger.debug("Removed {} stale WebSocket connection(s).", len(dead))
