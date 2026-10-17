import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Box, Button, CircularProgress, Paper, Stack, Typography } from '@mui/material';
import CloudUpload from '@mui/icons-material/CloudUpload';
import QrCodeScanner from '@mui/icons-material/QrCodeScanner';
import { scanBarcode } from '../api/barcodeApi';

const ACCEPTED = 'image/jpeg,image/png,image/webp';

export default function ScanForm() {
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const choose = (candidate) => {
    setError(null);
    if (!candidate) return;
    if (!candidate.type.startsWith('image/')) {
      setError('Please choose an image (JPEG, PNG or WebP).');
      return;
    }
    setFile(candidate);
  };

  const handleScan = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await scanBarcode(file);
      navigate(`/food/${encodeURIComponent(result.product_details.product_id)}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
      <Box
        component="label"
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          choose(event.dataTransfer.files?.[0]);
        }}
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 1,
          minHeight: 240,
          p: 3,
          border: '2px dashed',
          borderColor: dragging ? 'primary.main' : 'divider',
          borderRadius: 3,
          bgcolor: dragging ? 'rgba(46, 125, 50, 0.06)' : 'background.default',
          cursor: 'pointer',
          textAlign: 'center',
          transition: 'border-color 0.2s, background-color 0.2s',
          '&:hover': { borderColor: 'primary.light' },
        }}
      >
        <input hidden type="file" accept={ACCEPTED} onChange={(event) => choose(event.target.files?.[0])} />
        {preview ? (
          <>
            <Box component="img" src={preview} alt="Selected barcode" sx={{ maxHeight: 200, maxWidth: '100%', borderRadius: 2 }} />
            <Typography variant="body2" color="text.secondary">
              {file.name} · click or drop to choose another
            </Typography>
          </>
        ) : (
          <>
            <CloudUpload color="primary" sx={{ fontSize: 48 }} />
            <Typography variant="h6">Drop a barcode photo here</Typography>
            <Typography variant="body2" color="text.secondary">
              or click to choose a JPEG, PNG or WebP image
            </Typography>
          </>
        )}
      </Box>

      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}

      <Stack direction="row" sx={{ mt: 2, justifyContent: 'flex-end' }}>
        <Button
          variant="contained"
          size="large"
          onClick={handleScan}
          disabled={!file || loading}
          startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <QrCodeScanner />}
        >
          {loading ? 'Scanning…' : 'Scan barcode'}
        </Button>
      </Stack>
    </Paper>
  );
}
