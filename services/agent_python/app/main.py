"""Optional external agent adapter for SE candidates."""

import asyncio
import os
from collections.abc import AsyncIterator

import httpx
from fastapi import FastAPI, Header, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

app = FastAPI(title="LankaPrint optional agent service", version="2.0.0")


class AgentRequest(BaseModel):
    conversationId: str
    message: str
    customer: dict[str, str]
    crmBaseUrl: str


async def words(text: str) -> AsyncIterator[str]:
    for word in text.split(" "):
        yield f"{word} "
        await asyncio.sleep(0.008)


@app.post("/chat")
async def chat(
    turn: AgentRequest,
    x_lankaprint_crm_token: str = Header(),
    x_agent_service_secret: str = Header(default=""),
) -> StreamingResponse:
    expected = os.environ.get("AGENT_SERVICE_SHARED_SECRET", "")
    if expected and x_agent_service_secret != expected:
        raise HTTPException(status_code=401, detail="Invalid service credential")

    # This transport credential must never enter a model prompt or application log.
    async with httpx.AsyncClient(base_url=turn.crmBaseUrl, timeout=10) as client:
        response = await client.get(
            "/api/crm/me/purchases",
            headers={"Authorization": f"Bearer {x_lankaprint_crm_token}"},
        )
        response.raise_for_status()
        purchase_count = len(response.json()["purchases"])

    first_name = turn.customer["name"].split(" ")[0]
    message = (
        f"Hello {first_name}. Your optional Python agent service is connected to "
        f"{purchase_count} registered printer"
        f"{'' if purchase_count == 1 else 's'}. Replace this baseline handler with "
        "the complaint workflow described in BRIEF.md."
    )
    return StreamingResponse(words(message), media_type="text/plain")
