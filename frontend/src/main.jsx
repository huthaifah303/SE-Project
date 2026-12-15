import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/plus-jakarta-sans';
import { AuthProvider } from './context/AuthContext';
import App from './App';
import './theme.css';
import './styles.css';
import './modern.css'; // after styles.css so its component styles apply; colours come from theme.css

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
