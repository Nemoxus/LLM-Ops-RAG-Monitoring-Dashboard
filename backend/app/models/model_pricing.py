from sqlalchemy import Column, String, Numeric

from app.database import Base


class ModelPricing(Base):
    __tablename__ = "model_pricing"

    model = Column(String(255), primary_key=True)
    input_price_per_1k = Column(Numeric(12, 8), nullable=False)   # USD per 1K input tokens
    output_price_per_1k = Column(Numeric(12, 8), nullable=False)  # USD per 1K output tokens
