import { livePanels, type LivePanel } from "./panels";

export interface LiveScreenProps {
  panels?: readonly LivePanel[];
}

export function LiveScreen({ panels = livePanels }: LiveScreenProps) {
  void panels;
  return null;
}
