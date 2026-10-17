"""Local SmartFoodBot, answered by a small GPT4All model running on this machine."""
import logging
import threading

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from config import settings

router = APIRouter()
logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are SmartFoodBot, the assistant for the Smart Food Filter website. Only describe the pages listed here.

Pages (in the top menu):
- Browse: page through all food products.
- Search: find products by name, barcode, ingredients or allergens.
- Scan barcode: upload a photo of a barcode to open that product.
- Similar foods: pick a product to see products with similar ingredients.
- Check a food (logged in): search for a product and see if it breaks your dietary restrictions, allergens or disliked ingredients. Product pages also have an "Is this suitable for me?" button.
- Recommendations (logged in): five tabs - For your diet, Similar to your likes, People like you, Popular, and Machine learning.
- Profile (logged in): see your preferences and activity, or delete your account.
- Preferences (logged in): choose dietary restrictions (such as vegan or gluten-free), allergens and disliked ingredients.
- My interactions (logged in): everything you liked, disliked, favourited or viewed.
- System: a health check of the databases and models, and a button to retrain the machine-learning model.
Use the thumbs up, thumbs down and heart buttons on a product to like, dislike or favourite it.
Sign up or log in with the buttons at the top right. "Forgot password?" on the login page resets a password.

Answer briefly in a friendly tone. If something is not covered above, say you are not sure."""

# Qwen2 chat format
PROMPT_TEMPLATE = "<|im_start|>user\n{0}<|im_end|>\n<|im_start|>assistant\n"
SYSTEM_TEMPLATE = "<|im_start|>system\n{0}<|im_end|>\n"

_model = None
_load_lock = threading.Lock()
_generate_lock = threading.Lock()  # a GPT4All model can only answer one prompt at a time


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)


def model_file_present() -> bool:
    return (settings.chatbot_model_dir / settings.chatbot_model_name).exists()


def is_loaded() -> bool:
    return _model is not None


def get_model():
    """Load the model on first use, falling back to the CPU if the GPU can't be used."""
    global _model
    if _model is not None:
        return _model
    if not model_file_present():
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            f"Chatbot model not found. Download {settings.chatbot_model_name} into {settings.chatbot_model_dir}.",
        )
    with _load_lock:
        if _model is None:
            from gpt4all import GPT4All  # imported lazily: it is slow and only needed here

            options = dict(
                model_name=settings.chatbot_model_name,
                model_path=str(settings.chatbot_model_dir),
                allow_download=False,
            )
            try:
                _model = GPT4All(device=settings.chatbot_device, **options)
            except Exception as error:
                if settings.chatbot_device == "cpu":
                    raise
                logger.warning("Could not load the chatbot on %s (%s); using the CPU", settings.chatbot_device, error)
                _model = GPT4All(device="cpu", **options)
            logger.info("Chatbot model loaded on %s", _model.model.device or "cpu")
    return _model


@router.post("/ask")
def ask_chatbot(request: ChatRequest):
    model = get_model()
    with _generate_lock:
        with model.chat_session(
            system_prompt=SYSTEM_TEMPLATE.format(SYSTEM_PROMPT), prompt_template=PROMPT_TEMPLATE
        ):
            answer = model.generate(request.message, max_tokens=450, temp=0.5)
    return {"response": answer.strip()}
