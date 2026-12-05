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
  addListener(
    event: "onDocumentsShared",
    listener: () => void,
  ): { remove(): void };
  updateWidget(amount: string | null): Promise<void>;
  pickDate(current: string, includeTime: boolean): Promise<string>;
  consumeSharedDocuments(): Promise<string[]>;
  readDocument(uri: string): Promise<string>;
  cancelRecognition(): void;
  pendingNotifications(): Promise<NativeCandidate[]>;
  clearNotifications(): Promise<void>;
  notificationCaptureAvailable(): boolean;
  notificationAccess(): boolean;
  requestNotificationAccess(): void;
  setNotificationCapture(enabled: boolean): void;
}
export default requireOptionalNativeModule<NativeCapture>("SmartCapture");
