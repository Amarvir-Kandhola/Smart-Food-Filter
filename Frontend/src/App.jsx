import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import BrowseFoods from "./pages/BrowseFoods";
import Navbar from "./components/Navbar";
import { AuthProvider } from "./context/AuthContext";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";
import UpdatePreferences from "./pages/UpdatePreferences";
import RequestPasswordReset from "./pages/RequestPasswordReset";
import ConfirmPasswordReset from "./pages/ConfirmPasswordReset";
import ProtectedRoute from "./components/ProtectedRoute";
import SearchFoods from "./pages/SearchFoods";
import ProductDetail from './pages/ProductDetail';
import CheckSuitabilityPage from './pages/CheckSuitabilityPage';
import ScanBarcode from './pages/ScanBarcode';
import PreferencesRecommendations from './pages/PreferencesRecommendations';
import UserInteractions from "./pages/UserInteractions";
import FoodSearch from './pages/FoodSearch';
import SimilarFoods from './pages/SimilarFoods';
import ContentBasedRecommendations from './pages/ContentBasedRec';
import CollaborativeRecommendations from './pages/CollaborativeRecommendations';
import PopularRecommendations from './pages/PopularRecommendations';
import MLRecommendations from './pages/MLRecommendations';
import ConfigPage from './pages/ConfigPage';
import ChatbotWidget from './components/chatbot/Chatbot';

function App() {
  return (
    <AuthProvider>
      <Router>
        <Navbar />
        <ChatbotWidget />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/browse" element={<BrowseFoods />} />
          <Route path="/search" element={<SearchFoods />} />
          <Route path="/food/:id" element={<ProductDetail />} />
          <Route path="/find-similar" element={<FoodSearch />} />
          <Route path="/similar-foods/:product_id" element={<SimilarFoods />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/reset-password" element={<RequestPasswordReset />} />
          <Route path="/reset-password/confirm" element={<ConfirmPasswordReset />} />
          <Route path="/check-food" element={<CheckSuitabilityPage />} />
          <Route path="/scan-barcode" element={<ScanBarcode />} />
          <Route path="/config" element={<ConfigPage />} />

          {/* Protected routes */}
          <Route path="/contentBased-recommendations" element={
            <ProtectedRoute>
              <ContentBasedRecommendations />
            </ProtectedRoute>
          } />
          <Route path="/collaborative-recommendations" element={
            <ProtectedRoute>
              <CollaborativeRecommendations />
            </ProtectedRoute>
          } />
          <Route path="/profile/interactions" element={
            <ProtectedRoute>
              <UserInteractions />
            </ProtectedRoute>
          } />
          <Route path="/preferences-recommendations" element={
            <ProtectedRoute>
              <PreferencesRecommendations />
            </ProtectedRoute>
          } />
          <Route path="/popular-recommendations" element={
            <ProtectedRoute>
              <PopularRecommendations />
            </ProtectedRoute>
          } />
          <Route path="ml-recommendations" element={
            <ProtectedRoute>
              <MLRecommendations />
            </ProtectedRoute>
          } />
          <Route path="/profile" element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          } />
          <Route path="/profile/preferences" element={
            <ProtectedRoute>
              <UpdatePreferences />
            </ProtectedRoute>
          } />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;