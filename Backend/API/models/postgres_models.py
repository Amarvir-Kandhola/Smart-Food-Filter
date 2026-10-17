from sqlalchemy import Column, Integer, String, JSON, TIMESTAMP, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database.postgres import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, nullable=False)
    password_hash = Column(String, nullable=False)


""" 
The below is when I started and considered using PostgreSQL for the food database as well

class FoodProduct(Base):
    __tablename__ = "foods"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    barcode = Column(String, unique=True)
    brand = Column(String)
    category = Column(String)
    ingredients = Column(String)
    nutritional_info = Column(JSON)
    created_at = Column(TIMESTAMP, default=func.now())

    # Relationship to allergens
    allergens = relationship("Allergen", secondary="food_allergens", back_populates="foods")

class Allergen(Base):
    __tablename__ = "allergens"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, nullable=False)
    description = Column(String)

    # Relationship to foods
    foods = relationship("FoodProduct", secondary="food_allergens", back_populates="allergens")

class FoodAllergen(Base):
    __tablename__ = "food_allergens"

    food_id = Column(Integer, ForeignKey("foods.id"), primary_key=True)
    allergen_id = Column(Integer, ForeignKey("allergens.id"), primary_key=True)

"""