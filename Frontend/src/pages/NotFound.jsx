import { Link as RouterLink } from 'react-router-dom';
import { Button } from '@mui/material';
import { EmptyState } from '../components/FoodGrid';

export default function NotFound() {
  return (
    <EmptyState
      title="Page not found"
      message="The page you're looking for doesn't exist."
      action={
        <Button component={RouterLink} to="/" variant="contained">
          Go home
        </Button>
      }
    />
  );
}
