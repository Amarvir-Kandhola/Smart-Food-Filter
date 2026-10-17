import client from './client';

// Returns { barcode, product_details } or throws (404 when the barcode is not in the database)
export const scanBarcode = (imageFile) => {
  const formData = new FormData();
  formData.append('file', imageFile);
  return client.post('/barcode/scan', formData).then((r) => r.data);
};
