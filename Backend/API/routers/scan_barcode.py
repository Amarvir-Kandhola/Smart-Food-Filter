from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from pymongo.database import Database

from database.mongo import get_mongo_db
from dependencies.barcode_reader import UnreadableImage, scan_barcode
from services.products import CARD_FIELDS, find_product, to_card

router = APIRouter()

MAX_IMAGE_BYTES = 10 * 1024 * 1024


@router.post("/scan")
async def scan_barcode_api(file: UploadFile = File(...), db: Database = Depends(get_mongo_db)):
    """Read a barcode from an uploaded image and look the product up."""
    image = await file.read(MAX_IMAGE_BYTES + 1)
    if len(image) > MAX_IMAGE_BYTES:
        raise HTTPException(413, "Image is larger than 10 MB")

    try:
        barcode = await run_in_threadpool(scan_barcode, image)
    except UnreadableImage as error:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(error))
    if not barcode:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "No barcode detected.")

    product = await run_in_threadpool(find_product, db, barcode, CARD_FIELDS)
    if not product:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Barcode {barcode} was read, but the product is not in the database.")

    return {"message": "Barcode successfully scanned!", "barcode": barcode, "product_details": to_card(product)}
