import { useState } from 'react';
import { 
  Dialog, 
  DialogTitle, 
  DialogContent, 
  DialogActions, 
  TextField, 
  Button, 
  Typography 
} from '@mui/material';

const RecommendationCountPrompt = ({ 
  open, 
  onClose, 
  onSubmit, 
  defaultValue = 5,
  title = "Recommendation Preferences",
  description = "How many recommendations would you like to see?"
}) => {
  // State for recommendation count with default value
  const [count, setCount] = useState(defaultValue);

   /**
   * Handles form submission
   * Calls onSubmit with current count
   * Closes the dialog
   */
  const handleSubmit = () => {
    onSubmit(count);
    onClose();
  };

  return (
    // Dialog container with responsive width
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      {/* Dialog header with customizable title */}
      <DialogTitle>{title}</DialogTitle>
      
      {/* Dialog content area */}
      <DialogContent>
        {/* Customizable description text */}
        <Typography variant="body1" sx={{ mb: 2 }}>
          {description}
        </Typography>

        {/* Number input field with validation */}
        <TextField
          type="number"
          value={count}
          onChange={(e) => setCount(Math.max(1, parseInt(e.target.value) || defaultValue))}
          inputProps={{ min: 1, max: 250 }} // Input constraints
          label="Number of Recommendations"
          fullWidth
          variant="outlined"
          autoFocus // Auto-focus on open for better UX
        />
      </DialogContent>

      {/* Dialog action buttons */}
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={handleSubmit} variant="contained" color="primary">
          Get Recommendations
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default RecommendationCountPrompt;