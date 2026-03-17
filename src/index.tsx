import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import Routing from "./routing";
import { ThemeProvider } from "./contexts/theme-context";
import PageLayout from "./layout";

import "./assets/styles/main.scss";

const HostRouter = () => (
  <BrowserRouter>
    <ThemeProvider>
        <PageLayout>
            <Routing />
        </PageLayout>
    </ThemeProvider>
  </BrowserRouter>
);

createRoot(document.getElementById("root")!).render(<HostRouter />);
