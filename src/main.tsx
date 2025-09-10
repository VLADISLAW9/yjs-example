import { createTheme, MantineProvider } from '@mantine/core';
import { createRoot } from 'react-dom/client';

import { App } from './App.tsx';

import '@mantine/core/styles.css';

const theme = createTheme({});

createRoot(document.getElementById('root')!).render(
  <MantineProvider theme={theme}>
    <App />
  </MantineProvider>
);
