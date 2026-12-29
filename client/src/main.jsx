import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import './index.css'

import "./styles/statistics.css";
import "./styles/buttons.css";
import "./styles/tables.css";
import "./styles/badges.css";
import "./styles/panels.css";
import "./styles/dialogs.css";
import "./styles/forms.css";
import "./styles/feedback.css";
import "./styles/filters.css";
import "./styles/actions.css";

import App from './App.jsx'
import AuthProvider from "./context/AuthProvider";

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
)
