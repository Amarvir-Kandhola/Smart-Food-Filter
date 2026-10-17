from pydantic import BaseModel, ConfigDict, Field, field_validator

from services.dietary import DIETARY_RESTRICTIONS


class SignupRequest(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("username")
    @classmethod
    def strip_username(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 3:
            raise ValueError("Username must be at least 3 characters")
        return value


class LoginRequest(BaseModel):
    # No length rules here, so accounts created before they existed can still log in
    username: str
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserOut


def _clean_list(values: list[str]) -> list[str]:
    """Lower-case, trim and de-duplicate while keeping the user's order."""
    cleaned = []
    for value in values:
        value = value.strip().lower()
        if value and value not in cleaned:
            cleaned.append(value)
    return cleaned


class Preferences(BaseModel):
    dietary_restrictions: list[str] = []
    allergens: list[str] = []
    disliked_ingredients: list[str] = []

    @field_validator("dietary_restrictions", "allergens", "disliked_ingredients", mode="before")
    @classmethod
    def none_to_empty(cls, value):
        return [] if value is None else value

    @field_validator("dietary_restrictions", "allergens", "disliked_ingredients")
    @classmethod
    def clean(cls, value: list[str]) -> list[str]:
        return _clean_list(value)

    @field_validator("dietary_restrictions")
    @classmethod
    def known_restrictions(cls, value: list[str]) -> list[str]:
        unknown = [item for item in value if item not in DIETARY_RESTRICTIONS]
        if unknown:
            raise ValueError(f"Unknown dietary restriction(s): {', '.join(unknown)}")
        return value


class PreferencesResponse(BaseModel):
    preferences: Preferences


class ResetPasswordRequest(BaseModel):
    username: str


class ResetPasswordConfirm(BaseModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)
