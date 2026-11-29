// Components
import { ChepioTechFooter } from '@/components/ChepioTechFooter/ChepioTechFooter';
import { SessionsProvider } from '@/app/SessionsProvider';

// Navigation
import { RootNavigator } from '@/navigation/RootNavigator';

// Theme
import { ThemeProvider } from '@/theme/ThemeProvider';

const App = () => (
  <ThemeProvider>
    <SessionsProvider>
      <RootNavigator />
      <ChepioTechFooter />
    </SessionsProvider>
  </ThemeProvider>
);

export default App;
