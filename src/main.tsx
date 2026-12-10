import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import { DataProvider } from './data/store';
import '@radix-ui/colors/pink.css';
import '@radix-ui/colors/plum.css';
import '@radix-ui/colors/iris.css';
import '@radix-ui/colors/violet.css';
import '@radix-ui/colors/amber.css';
import '@radix-ui/colors/lime.css';
import '@radix-ui/colors/mauve.css';
import '@radix-ui/colors/ruby.css';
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
