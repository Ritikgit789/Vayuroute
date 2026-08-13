import os
import google.generativeai as genai
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional

router = APIRouter()

# Configure Google Gemini
model = None

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    message: str
    chat_history: Optional[List[ChatMessage]] = None
    search_history: Optional[List[dict]] = None

@router.post("/api/chat")
async def chat_with_vayu_bot(req: ChatRequest):
    global model
    if not model:
        api_key = os.getenv("GEMINI_API_KEY")
        if api_key:
            genai.configure(api_key=api_key)
            model = genai.GenerativeModel('gemini-2.5-flash-lite')
            
    if not model:
        raise HTTPException(
            status_code=503, 
            detail="Google Gemini API is not configured. Please set GOOGLE_API_KEY in your env file."
        )
        
    try:
        # Build RAG context from search history
        context = ""
        if req.search_history and len(req.search_history) > 0:
            context += "Here is the user's recent routing and air quality search history:\n"
            for idx, search in enumerate(req.search_history):
                # Search rows might be wrapped in Supabase search_data JSONB column
                data = search.get("search_data", search)
                
                origin = data.get("ground_truth", {}).get("start_point", {})
                dest = data.get("ground_truth", {}).get("end_point", {})
                
                context += f"\n[Search Route #{idx+1}]:\n"
                if origin and dest:
                    context += f"- Start Location: AQI {origin.get('aqi', 'N/A')} (PM2.5: {origin.get('pm25', 'N/A')} µg/m³, CO: {origin.get('co', 'N/A')} µg/m³)\n"
                    context += f"- Destination: AQI {dest.get('aqi', 'N/A')} (PM2.5: {dest.get('pm25', 'N/A')} µg/m³, CO: {dest.get('co', 'N/A')} µg/m³)\n"
                
                recommended = data.get("recommended")
                if recommended:
                    context += f"- Recommended Route: {recommended}\n"
                
                analysis = data.get("route_analysis", {})
                for route_id, r in analysis.items():
                    context += f"- {route_id}: Distance {r.get('distance')}, Duration {r.get('duration')}, Avg AQI {r.get('avg_aqi')} (PM2.5: {r.get('avg_pm25')}, CO: {r.get('avg_co')})\n"
            
            context += "\nRefer to this history if the user asks questions about their recent commutes, clean paths, or compared destinations.\n"
        
        system_prompt = (
            "You are VayuBot, the premium AI assistant for Vayuroute. "
            "Your job is to help users navigate clean air routes, understand air pollution metrics (PM2.5, PM10, CO), and provide witty health tips. "
            "Answer the user's question clearly, informatively, and with a GenZ-friendly, good human and buddy tone."
            "CRITICAL: Do NOT use markdown bold asterisks (**) or bold text. Do NOT use asterisks (*) for bullet points—use standard dashes (-) or plain spacing instead. "
            "Keep the responses concise, relatively short, and extremely clean. Never output double asterisks (**).\n\n"
        )
        
        # Build conversational history
        chat_context = ""
        if req.chat_history and len(req.chat_history) > 0:
            chat_context += "Here is the conversation history so far:\n"
            for msg in req.chat_history:
                role_label = "User" if msg.role == "user" else "VayuBot"
                chat_context += f"{role_label}: {msg.content}\n"
            chat_context += "\n"

        full_prompt = f"{system_prompt}{context}{chat_context}User Question: {req.message}\nAnswer:"
        
        response = model.generate_content(full_prompt)
        return {"response": response.text}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
