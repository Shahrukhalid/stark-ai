"""In-process publish/subscribe bus. The dashboard receives these over SSE.

Events only ever describe things that actually happened in the backend; the
UI never animates work that isn't running.
"""

from __future__ import annotations

import asyncio
import json
from datetime import datetime, timezone
from typing import Any


class EventBus:
    def __init__(self, max_queue: int = 1000) -> None:
        self._subscribers: dict[asyncio.Queue[str], asyncio.AbstractEventLoop | None] = {}
        self._max_queue = max_queue
        self.history: list[dict[str, Any]] = []  # small ring buffer for late subscribers

    def subscribe(self) -> asyncio.Queue[str]:
        q: asyncio.Queue[str] = asyncio.Queue(maxsize=self._max_queue)
        try:
            self._subscribers[q] = asyncio.get_running_loop()
        except RuntimeError:
            self._subscribers[q] = None
        return q

    def unsubscribe(self, q: asyncio.Queue[str]) -> None:
        self._subscribers.pop(q, None)

    def publish(self, type_: str, data: dict[str, Any]) -> None:
        event = {"type": type_, "ts": datetime.now(timezone.utc).isoformat(), "data": data}
        self.history.append(event)
        del self.history[:-200]
        payload = json.dumps(event, default=str)
        try:
            here: asyncio.AbstractEventLoop | None = asyncio.get_running_loop()
        except RuntimeError:
            here = None
        for q, loop in list(self._subscribers.items()):
            if loop is None or loop is here:
                self._put(q, payload)
            else:  # published from a worker thread: queues may only be touched on their own loop
                try:
                    loop.call_soon_threadsafe(self._put, q, payload)
                except RuntimeError:  # that loop has closed
                    self._subscribers.pop(q, None)

    @staticmethod
    def _put(q: asyncio.Queue[str], payload: str) -> None:
        try:
            q.put_nowait(payload)
        except asyncio.QueueFull:  # slow consumer: drop its oldest event, never block agents
            try:
                q.get_nowait()
                q.put_nowait(payload)
            except (asyncio.QueueEmpty, asyncio.QueueFull):
                pass
