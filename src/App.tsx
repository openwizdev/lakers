import type { ScreenRoute } from "./routes";

export interface AppProps {
  routes?: ScreenRoute[];
}

export function App(_props: AppProps) {
  return <main />;
}
