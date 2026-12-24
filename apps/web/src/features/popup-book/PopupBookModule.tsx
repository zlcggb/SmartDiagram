import { Navigate, Route, Routes } from 'react-router-dom';
import { DEFAULT_SAMPLE_ID } from './model/samples';
import { PopupBookEditorPage } from './pages/PopupBookEditorPage';
import { PopupBookListPage } from './pages/PopupBookListPage';
import { PopupBookPublicPage } from './pages/PopupBookPublicPage';
import { PopupBookReaderPage } from './pages/PopupBookReaderPage';

export function PopupBookModule() {
  return (
    <div className="h-full w-full overflow-hidden">
      <Routes>
        <Route index element={<PopupBookListPage />} />
        <Route path="sample" element={<Navigate to={`/popup/sample/${DEFAULT_SAMPLE_ID}`} replace />} />
        <Route path="sample/:sampleId" element={<PopupBookReaderPage />} />
        <Route path="s/:slug" element={<PopupBookPublicPage />} />
        <Route path=":id" element={<PopupBookEditorPage />} />
        <Route path="*" element={<Navigate to="/popup" replace />} />
      </Routes>
    </div>
  );
}

export default PopupBookModule;
