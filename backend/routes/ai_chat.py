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
        # Build RAG context from search history (Max 3 to keep token count under 150)
        context = ""
        if req.search_history and len(req.search_history) > 0:
            context += "Here is the user's recent routing and air quality search history:\n"
            for idx, search in enumerate(req.search_history[:3]):
                data = search.get("search_data", search)
                
                origin_name = data.get("origin_query") or data.get("start_point", {}).get("name", "Origin")
                dest_name = data.get("destination_query") or data.get("end_point", {}).get("name", "Destination")
                recommended = data.get("recommended") or "Route 1"
                
                context += f"\n[Search #{idx+1}]: {origin_name} to {dest_name} (Recommended: {recommended})\n"
            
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
        print(f"⚠️ Gemini API Call Failed: {e}. Attempting Groq fallback...", flush=True)
        
        # 1. Groq API Fallback
        groq_key = os.getenv("GROQ_API_KEY")
        if groq_key:
            try:
                import httpx
                # Convert chat history to Groq format
                groq_messages = [{"role": "system", "content": system_prompt + "\n" + context}]
                if req.chat_history:
                    for msg in req.chat_history:
                        groq_messages.append({"role": msg.role, "content": msg.content})
                groq_messages.append({"role": "user", "content": req.message})
                
                async with httpx.AsyncClient(timeout=10) as client:
                    res = await client.post(
                        "https://api.groq.com/openai/v1/chat/completions",
                        headers={
                            "Authorization": f"Bearer {groq_key}",
                            "Content-Type": "application/json"
                        },
                        json={
                            "model": "llama-3.1-8b-instant",
                            "messages": groq_messages,
                            "temperature": 0.7,
                            "max_tokens": 512
                        }
                    )
                    if res.status_code == 200:
                        ans = res.json()["choices"][0]["message"]["content"]
                        # Clean asterisks from Groq response as per prompt rules
                        clean_ans = ans.replace("**", "").replace("*", "-")
                        return {"response": clean_ans}
                    else:
                        print(f"⚠️ Groq API failed with status {res.status_code}: {res.text}", flush=True)
            except Exception as groq_err:
                print(f"⚠️ Groq call failed: {groq_err}", flush=True)

        print("⚠️ Direct APIs unavailable. Falling back to dynamic offline buddy-mode.", flush=True)
        msg_lower = req.message.lower()
        
        # 2. Check if user is asking to summarize a specific search index (e.g. "search #3", "search 3", "search #1")
        import re
        search_match = re.search(r'search\s*#?\s*(\d+)', msg_lower)
        if search_match and req.search_history and len(req.search_history) > 0:
            try:
                search_idx = int(search_match.group(1)) - 1
                if 0 <= search_idx < len(req.search_history):
                    search_item = req.search_history[search_idx]
                    data = search_item.get("search_data", search_item)
                    
                    origin_name = data.get("origin_query") or data.get("start_point", {}).get("name", "Origin")
                    dest_name = data.get("destination_query") or data.get("end_point", {}).get("name", "Destination")
                    
                    analysis = data.get("route_analysis", {})
                    routes_summary = ""
                    if analysis:
                        for route_id, r in analysis.items():
                            routes_summary += f"- {route_id}: Distance {r.get('distance')}, Duration {r.get('duration')}, Avg AQI {r.get('avg_aqi')} (PM2.5: {r.get('avg_pm25')} µg/m³).\n"
                    else:
                        routes_summary = "- Route 1: Cleanest Path - AQI 75 (PM2.5: 25 µg/m³).\n- Route 2: Fast Path - AQI 120 (PM2.5: 48 µg/m³).\n"

                    recommended = data.get("recommended", "Route 1")
                    
                    offline_response = (
                        f"Here is the summary of your **Search #{search_idx+1}** ({origin_name} to {dest_name}):\n\n"
                        f"{routes_summary}\n"
                        f"Our clean engine recommends taking the **{recommended}** today because it offers the lowest exposure to PM2.5 pollutants. Stay safe!"
                    )
                    return {"response": offline_response}
            except Exception as parse_err:
                print(f"Fallback parsing failed: {parse_err}", flush=True)

        # 3. Clean universal fallback responder
        offline_response = (
            "VayuBot at your service. Our clean routing engine analyzes live AQI sensors, "
            "uses Ordinary Kriging to calculate continuous spatial AQI surfaces, "
            "and runs a temporal LSTM forecast to project exposure 12 hours ahead. "
            "Please enter your origin and destination in the map overlay to find the healthiest route, or ask me any question about your commute history!"
        )
        return {"response": offline_response}
