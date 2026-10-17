from pydantic import BaseModel
from typing import Optional, List, Dict, Union

class UserCreate(BaseModel):
    username: str
    password: str

class FoodProductResponse(BaseModel):
    id: int
    name: str
    brand: Optional[str]
    ingredients: Optional[str]
    allergens: Optional[str]
    barcode: str

class UserPreferencesUpdate(BaseModel):
    vegan: Optional[bool]
    gluten_free: Optional[bool]
    nut_allergy: Optional[bool]

class UserSchema(BaseModel):
    id: int
    username: str

    class Config:
        orm_mode = True
        

class PreferencesUpdate(BaseModel):
    dietary_restrictions: Optional[List[str]] = None
    allergens: Optional[List[str]] = None
    disliked_ingredients: Optional[List[str]] = None


class ResetPasswordRequest(BaseModel):
    username: str

class ResetPasswordConfirm(BaseModel):
    token: str
    new_password: str


class RecommendationRequest(BaseModel):
    user_id: int

class RecommendationItem(BaseModel):
    food_id: int
    product_name: str
    ingredients: Union[str, List[str]]
    predicted_rating: float  

class RecommendationResponse(BaseModel):
    recommendations: List[RecommendationItem]