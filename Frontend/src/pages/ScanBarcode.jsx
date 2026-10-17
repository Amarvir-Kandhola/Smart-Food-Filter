import React from 'react';
import { Container, Typography } from '@mui/material';
import ScanForm from '../components/ScanForm';

const ScanBarcode = () => {
  return (
    // Main container with maximum width and vertical padding
    <Container maxWidth="sm" sx={{ py: 4 }}>
      {/* Page title with centered alignment */}
      <Typography variant="h4" component="h1" gutterBottom align="center">
        Barcode Scanner
      </Typography>

      {/* Page description with centered alignment and bottom margin */}
      <Typography variant="body1" paragraph align="center" sx={{ mb: 4 }}>
        Upload an image containing a barcode to get product information
      </Typography>

      {/* ScanForm component that handles the barcode scanning functionality */}
      <ScanForm />
    </Container>
  );
};

export default ScanBarcode;