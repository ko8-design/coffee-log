import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import { DataProvider } from './data/store';
import '@radix-ui/colors/pink-dark.css';
import '@radix-ui/colors/plum-dark.css';
import '@radix-ui/colors/iris-dark.css';
import '@radix-ui/colors/violet-dark.css';
import '@radix-ui/colors/amber-dark.css';
import '@radix-ui/colors/lime-dark.css';
import '@radix-ui/colors/mauve-dark.css';
import '@radix-ui/colors/ruby-dark.css';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HashRouter>
      <DataProvider>
        <App />
      </DataProvider>
    </HashRouter>
  </React.StrictMode>,
);
