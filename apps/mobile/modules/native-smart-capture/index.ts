import { requireOptionalNativeModule } from "expo-modules-core";
export interface NativeCandidate {
  title: string;
  amountMinor: number;
  occurredAt: string;
  provider: string;
  reference?: string;
  type: "income" | "expense";
}
interface NativeCapture {
  updateWidget(amount: string | null): Promise<void>;
  pickDate(current: string, includeTime: boolean): Promise<string>;
  recognize(uri: string): Promise<string>;
  consumeSharedImage(): Promise<string | null>;
  pendingNotifications(): Promise<NativeCandidate[]>;
  clearNotifications(): Promise<void>;
  notificationAccess(): boolean;
  requestNotificationAccess(): void;
  setNotificationCapture(enabled: boolean): void;
}
export default requireOptionalNativeModule<NativeCapture>("SmartCapture");
