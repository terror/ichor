import { useEffect, useState } from 'react';

import { loadModule } from './ichor';
import { WASM } from './links';

type Loaded = { module: WebAssembly.Module | null; failed: boolean };

let loading: Promise<WebAssembly.Module> | undefined;

export function useModule(): Loaded {
  const [loaded, setLoaded] = useState<Loaded>({ module: null, failed: false });

  useEffect(() => {
    let mounted = true;

    loading ??= loadModule(WASM);

    loading
      .then((module) => mounted && setLoaded({ module, failed: false }))
      .catch(() => {
        loading = undefined;

        if (mounted) {
          setLoaded({ module: null, failed: true });
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  return loaded;
}
