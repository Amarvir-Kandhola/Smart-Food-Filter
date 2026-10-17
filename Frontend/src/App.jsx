import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { InteractionsProvider } from './context/InteractionsContext';
import { NotificationProvider } from './context/NotificationContext';
import BrowseFoods from './pages/BrowseFoods';
import CheckSuitabilityPage from './pages/CheckSuitabilityPage';
import ConfigPage from './pages/ConfigPage';
import ConfirmPasswordReset from './pages/ConfirmPasswordReset';
import FoodSearch from './pages/FoodSearch';
import Home from './pages/Home';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import ProductDetail from './pages/ProductDetail';
import Profile from './pages/Profile';
import Recommendations from './pages/Recommendations';
import { RECOMMENDERS } from './pages/recommenders';
import Register from './pages/Register';
import RequestPasswordReset from './pages/RequestPasswordReset';
import ScanBarcode from './pages/ScanBarcode';
import SearchFoods from './pages/SearchFoods';
import SimilarFoods from './pages/SimilarFoods';
import UpdatePreferences from './pages/UpdatePreferences';
import UserInteractions from './pages/UserInteractions';

const protect = (element) => <ProtectedRoute>{element}</ProtectedRoute>;

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/browse" element={<BrowseFoods />} />
        <Route path="/search" element={<SearchFoods />} />
        <Route path="/food/:id" element={<ProductDetail />} />
        <Route path="/find-similar" element={<FoodSearch />} />
        <Route path="/similar-foods/:product_id" element={<SimilarFoods />} />
        <Route path="/scan-barcode" element={<ScanBarcode />} />
        <Route path="/config" element={<ConfigPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/reset-password" element={<RequestPasswordReset />} />
        <Route path="/reset-password/confirm" element={<ConfirmPasswordReset />} />

        <Route path="/check-food" element={protect(<CheckSuitabilityPage />)} />
        {RECOMMENDERS.map(({ path }) => (
          <Route key={path} path={path} element={protect(<Recommendations />)} />
        ))}
        <Route path="/profile" element={protect(<Profile />)} />
        <Route path="/profile/preferences" element={protect(<UpdatePreferences />)} />
        <Route path="/profile/interactions" element={protect(<UserInteractions />)} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export function Providers({ children }) {
  return (
    <NotificationProvider>
      <AuthProvider>
        <InteractionsProvider>{children}</InteractionsProvider>
      </AuthProvider>
    </NotificationProvider>
  );
}

export default function App() {
  return (
    <Providers>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </Providers>
  );
}
