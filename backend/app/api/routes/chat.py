"""Chat route — for frontend testing."""
from fastapi import APIRouter
from app.langgraph_flows.chat import run_chat
from app.models.document import ChatMessageIn, ChatMessageOut

router = APIRouter()


@router.post("", response_model=ChatMessageOut)
async def chat(body: ChatMessageIn):
    result = await run_chat(body.session_id, body.message)
    return ChatMessageOut(
        response=result["response"],
        intent=result["intent"],
        session_id=body.session_id,
    )
