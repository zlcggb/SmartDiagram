import { Navigate, Route, Routes } from "react-router-dom";

import "streamdown/styles.css";
import "katex/dist/katex.min.css";
import "./learn.css";
import { LearnHomePage } from "./pages/LearnHomePage";

export function LearnModule() {
  return (
    <div className="learn-shell h-full w-full overflow-hidden" style={{ minHeight: 0 }}>
      <Routes>
        <Route index element={<LearnHomePage />} />
        <Route path="*" element={<Navigate to="/learn" replace />} />
      </Routes>
    </div>
  );
}

export default LearnModule;
