from pydantic import BaseModel
from typing import List, Optional

class UserSchema(BaseModel):
    id: Optional[str]
    username: str
    preferences: List[str]
    allergens: List[str]

    class Config:
        orm_mode = True
