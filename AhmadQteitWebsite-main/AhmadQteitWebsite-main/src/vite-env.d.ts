/// <reference types="vite/client" />
import 'react';

// allow CSS custom properties (--d, --len) in style objects
declare module 'react' {
  interface CSSProperties {
    [key: `--${string}`]: string | number | undefined;
  }
}
