import BackupScreen from "./BackupScreen";

export default function AllDataBackup({ onDismiss }) {
  return <BackupScreen scope="all_data" onDismiss={onDismiss} />;
}
