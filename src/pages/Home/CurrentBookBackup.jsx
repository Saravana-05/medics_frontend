import BackupScreen from "./BackupScreen";

export default function CurrentBookBackup({ onDismiss }) {
  return <BackupScreen scope="current_book" onDismiss={onDismiss} />;
}
