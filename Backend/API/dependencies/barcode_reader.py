import cv2
import numpy as np
from pyzbar.pyzbar import decode


class UnreadableImage(ValueError):
    pass


def scan_barcode(image_bytes: bytes) -> str | None:
    """Return the first barcode found in an image, or None if there isn't one."""
    image = cv2.imdecode(np.frombuffer(image_bytes, dtype=np.uint8), cv2.IMREAD_COLOR)
    if image is None:
        raise UnreadableImage("The file is not an image that can be read")

    barcodes = decode(image)
    if not barcodes:
        # Low-contrast photos often decode once converted to greyscale
        barcodes = decode(cv2.cvtColor(image, cv2.COLOR_BGR2GRAY))
    return barcodes[0].data.decode("utf-8") if barcodes else None
