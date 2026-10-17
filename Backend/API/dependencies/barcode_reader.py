import cv2
import numpy as np
from pyzbar.pyzbar import decode

def scan_barcode(image_bytes):
    """Scans an uploaded image for a barcode and returns the barcode data."""
    # Convert image bytes to OpenCV format
    image_array = np.asarray(bytearray(image_bytes), dtype=np.uint8)
    image = cv2.imdecode(image_array, cv2.IMREAD_COLOR)

    # Decode barcodes
    barcodes = decode(image)

    if barcodes:
        return barcodes[0].data.decode("utf-8")  # Return first detected barcode
    return None
