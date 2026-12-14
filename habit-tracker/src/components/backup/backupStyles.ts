import { StyleSheet } from 'react-native';

export const backupStyles = StyleSheet.create({
  backupOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    padding: 24,
  },

  backupModal: {
    backgroundColor: '#161b22',
    borderWidth: 1,
    borderColor: '#30363d',
    borderRadius: 18,
    padding: 22,
  },

  backupTitle: {
    color: '#f0f6fc',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 12,
  },

  backupDescription: {
    color: '#8b949e',
    fontSize: 14,
    lineHeight: 21,
  },

  backupDivider: {
    height: 1,
    backgroundColor: '#30363d',
    marginVertical: 18,
  },

  backupInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 6,
  },

  backupInfoLabel: {
    color: '#8b949e',
    fontSize: 14,
  },

  backupInfoValue: {
    color: '#f0f6fc',
    fontSize: 16,
    fontWeight: '600',
  },

  backupWarningTitle: {
    color: '#d29922',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 8,
  },

  emptyBackups: {
    paddingVertical: 24,
    alignItems: 'center',
    gap: 10,
  },

  emptyBackupsTitle: {
    color: '#f0f6fc',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },

  restoreBackupCard: {
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: '#30363d',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
  },

  restoreBackupDate: {
    color: '#f0f6fc',
    fontSize: 14,
    fontWeight: '600',
  },

  recentBackupLabel: {
    color: '#3fb950',
    fontSize: 12,
    marginTop: 6,
  },

  closeBackupsText: {
    color: '#3fb950',
    fontSize: 14,
    fontWeight: '600',
  },

  inputActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16,
  },

  cancelButton: {
    padding: 12,
  },

  cancelText: {
    color: '#8b949e',
  },

  saveButton: {
    backgroundColor: '#238636',
    borderRadius: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },

  saveText: {
    color: '#ffffff',
    fontWeight: '600',
  },
});
