import { useCallback, useEffect, useState } from 'react';
import Landing from './components/Landing';
import Editor from './components/Editor';
import { getTemplate, loadData } from './data/sample';

function parseRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [pathPart] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  if (segments[0] === 'editor') {
    return {
      view: 'editor',
      docType: segments[1] === 'surat' || segments[1] === 'cover' ? 'cover' : 'cv',
    };
  }
  return { view: 'landing', docType: 'cv' };
}

export default function App() {
  const [route, setRoute] = useState(parseRoute);
  const [data, setData] = useState(() => loadData());

  useEffect(() => {
    const handleHashChange = () => setRoute(parseRoute());
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route.view, route.docType]);

  const goHome = useCallback(() => {
    if (window.location.hash === '#/' || window.location.hash === '') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.location.hash = '#/';
    }
  }, []);

  const startDocument = useCallback((docType = 'cv', templateId = null) => {
    if (templateId) {
      const template = getTemplate(templateId);
      setData((previous) => ({
        ...previous,
        settings: {
          ...previous.settings,
          template: template.id,
          accent: template.accent,
          ...(template.font ? { font: template.font } : {}),
        },
      }));
    }
    window.location.hash = docType === 'cover' ? '#/editor/surat' : '#/editor/cv';
  }, []);

  const switchDoc = useCallback((nextDocType) => {
    window.location.hash = nextDocType === 'cover' ? '#/editor/surat' : '#/editor/cv';
  }, []);

  if (route.view === 'editor') {
    return (
      <Editor
        data={data}
        setData={setData}
        docType={route.docType}
        onSwitchDoc={switchDoc}
        onGoHome={goHome}
      />
    );
  }

  return <Landing onStart={startDocument} />;
}
