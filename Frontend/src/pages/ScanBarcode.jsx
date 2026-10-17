import { Box } from '@mui/material';
import QrCodeScanner from '@mui/icons-material/QrCodeScanner';
import PageHeader from '../components/PageHeader';
import ScanForm from '../components/ScanForm';

export default function ScanBarcode() {
  return (
    <Box sx={{ maxWidth: 720, mx: 'auto' }}>
      <PageHeader
        icon={<QrCodeScanner />}
        title="Scan a barcode"
        subtitle="Upload a clear photo of a product's barcode and we'll find it in the database."
      />
      <ScanForm />
    </Box>
  );
}
