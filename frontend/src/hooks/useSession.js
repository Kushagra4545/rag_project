import { useCallback, useState } from 'react';

const key = 'rag-session';

export function useSession() {
  const [token, setToken] = useState(() => sessionStorage.getItem(key));
  const updateSession = useCallback(value => {
    if (value) sessionStorage.setItem(key, value);
    else sessionStorage.removeItem(key);
    setToken(value);
  }, []);
  return [token, updateSession];
}
