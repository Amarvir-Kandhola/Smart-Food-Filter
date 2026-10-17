import { Alert, AlertTitle, Box, Button, Chip, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

const SECTIONS = [
  { key: 'allergen_violations', label: 'Allergens', color: 'error' },
  { key: 'restriction_violations', label: 'Dietary restrictions', color: 'warning' },
  { key: 'disliked_violations', label: 'Disliked ingredients', color: 'secondary' },
];

const hasPreferences = (preferences) =>
  preferences && Object.values(preferences).some((values) => values?.length);

function TraceWarning({ traces }) {
  if (!traces?.length) return null;
  return (
    <Alert severity="warning" variant="outlined" sx={{ bgcolor: 'background.paper', mt: 1.5 }}>
      May contain traces of <strong>{traces.join(', ')}</strong>. Take care if your allergy is severe.
    </Alert>
  );
}

// Shows the result of GET /foods/{id}/check
export default function SuitabilityResult({ result }) {
  if (!result) return null;
  return (
    <>
      <Verdict result={result} />
      <TraceWarning traces={result.trace_warnings} />
    </>
  );
}

function Verdict({ result }) {
  if (result.is_suitable) {
    return (
      <Alert severity="success" variant="outlined" sx={{ bgcolor: 'background.paper' }}>
        <AlertTitle sx={{ fontWeight: 700 }}>Suitable for you</AlertTitle>
        {hasPreferences(result.preferences) ? (
          <>{result.product_name} matches your dietary restrictions, allergens and dislikes.</>
        ) : (
          <>
            You haven&apos;t set any preferences yet, so nothing is filtered out.{' '}
            <Button component={RouterLink} to="/profile/preferences" size="small">
              Set preferences
            </Button>
          </>
        )}
      </Alert>
    );
  }

  return (
    <Alert severity="error" variant="outlined" sx={{ bgcolor: 'background.paper' }}>
      <AlertTitle sx={{ fontWeight: 700 }}>Not suitable for you</AlertTitle>
      <Typography variant="body2" sx={{ mb: 1.5 }}>
        {result.product_name} conflicts with your preferences:
      </Typography>
      <Stack spacing={1.5}>
        {SECTIONS.filter(({ key }) => result[key]?.length).map(({ key, label, color }) => (
          <Box key={key}>
            <Typography variant="caption" sx={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
              {label}
            </Typography>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mt: 0.5 }}>
              {result[key].map((item) => (
                <Chip key={item} label={item} color={color} size="small" />
              ))}
            </Stack>
          </Box>
        ))}
      </Stack>
    </Alert>
  );
}
