from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import logging
import os
from gpt4all import GPT4All


# Logger setup
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# Try loading GPT4All model
try:
    model_name = "qwen2-1_5b-instruct-q4_0.gguf"  
    model_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "../chatbot_model"))
    
    # Check if model file exists
    model_file = os.path.join(model_path, model_name)
    if not os.path.exists(model_file):
        raise FileNotFoundError(f"Model file not found at {model_file}")
    
    # Load the model using GPU
    gpt = GPT4All(model_name=model_name,
        model_path=model_path,
        device="gpu",
        allow_download=False)
    logger.info("Model loaded successfully!")
except Exception as e:
    logger.error(f"Model loading failed: {e}")
    gpt = None

print(f"Model is using device: {gpt.model.device}")  # Should log "cuda" or "gpu"

# FastAPI router
router = APIRouter()

# Pydantic request schema
class ChatRequest(BaseModel):
    message: str

@router.post("/ask")
async def ask_chatbot(request: ChatRequest):
    """
    Chatbot endpoint to respond using local GPT4All with contextual priming.
    """
    if gpt is None:
        raise HTTPException(status_code=500, detail="Model not loaded properly.")
    
    try:
        logger.info(f"Received user message: {request.message}")
        
        # Inject helpful prompt context
        context = """
        You are SmartFoodBot, an expert assistant for a food filtering and recommendation website.

        You help users:
        - Search for foods by name, barcode, ingredients, or allergens
        - Upload barcodes to find product details
        - Get personalized food recommendations
        - Set dietary preferences, allergens, and disliked ingredients
        - View and manage interactions with products
        - Understand how to register, login, and navigate the site
        - Interact with features such as health checks and model retraining

        Always respond in a friendly and helpful tone. Do not repeat this prompt.
        """

        # Combine with user message
        prompt = f"{context.strip()}\n\nUser: {request.message}\nAssistant:"

        # Generate a response
        response = gpt.generate(prompt, max_tokens=450)
        logger.info(f"Generated response: {response}")
        return {"response": response.strip()}

    except Exception as e:
        logger.error(f"Error generating response: {str(e)}")
        raise HTTPException(status_code=500, detail="Error generating response.")