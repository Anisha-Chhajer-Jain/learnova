import { createContext, useCallback, useContext, useMemo, useState } from "react";

const MediaContext = createContext(null);

export function MediaProvider({ children }) {
  const [capturedImage, setCapturedImage] = useState(null);
  const [savedFiles, setSavedFiles] = useState([]);

  const addSavedFile = useCallback((file) => {
    setSavedFiles((current) => [
      file,
      ...current.filter((item) => item.uri !== file.uri),
    ]);
  }, []);

  const value = useMemo(() => ({
    capturedImage,
    setCapturedImage,
    savedFiles,
    addSavedFile,
  }), [capturedImage, savedFiles, addSavedFile]);

  return <MediaContext.Provider value={value}>{children}</MediaContext.Provider>;
}

export function useMedia() {
  const context = useContext(MediaContext);
  if (!context) throw new Error("useMedia must be used inside MediaProvider.");
  return context;
}
