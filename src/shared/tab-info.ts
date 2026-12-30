export type TabLoadingState = 'loading' | 'loaded' | 'failed';

export interface TabInfo {
  readonly id: number;
  readonly title: string;
  readonly url: string;
  readonly active: boolean;
  readonly favicon: string | null;
  readonly loadingState: TabLoadingState;
}
