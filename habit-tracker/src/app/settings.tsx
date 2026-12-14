import { useRouter, usePreventRemove } from 'expo-router';
import {
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useState } from 'react';
import BackupSettings from '../components/backup/BackupSettings';

export default function SettingsScreen() {
  const router = useRouter();
  const [backupBusy, setBackupBusy] = useState(false);

  usePreventRemove(backupBusy, () => {});

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity
            style={[
              styles.backButton,
              backupBusy && { opacity: 0.5 },
            ]}
            disabled={backupBusy}
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/');
              }
            }}
            accessibilityLabel="Voltar"
            accessibilityRole="button"
          >
            <Text style={styles.backIcon}>‹</Text>
          </TouchableOpacity>

          <Text style={styles.title}>
            Configurações
          </Text>
        </View>

        <Text style={styles.sectionTitle}>
          DADOS E ARMAZENAMENTO
        </Text>

        <BackupSettings onBusyChange={setBackupBusy} />

        <Text style={styles.sectionTitle}>
          SOBRE
        </Text>

        <View style={styles.section}>
          <View style={styles.versionRow}>
            <Text style={styles.itemTitle}>
              Versão do aplicativo
            </Text>

            <Text style={styles.versionText}>
              1.0.0
            </Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.logo}>daily.</Text>

          <Text style={styles.subtitle}>
            Pequenos passos, grandes mudanças.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d1117',
  },

  content: {
    padding: 24,
    paddingTop: 60,
    paddingBottom: 50,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 36,
  },

  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#161b22',
    borderWidth: 1,
    borderColor: '#30363d',
    alignItems: 'center',
    justifyContent: 'center',
  },

  backIcon: {
    color: '#f0f6fc',
    fontSize: 30,
    lineHeight: 34,
  },

  title: {
    color: '#f0f6fc',
    fontSize: 26,
    fontWeight: 'bold',
  },

  sectionTitle: {
    color: '#8b949e',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.8,
    marginBottom: 12,
  },

  section: {
    backgroundColor: '#161b22',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#30363d',
    marginBottom: 30,
    padding: 18,
  },

  versionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },

  itemTitle: {
    color: '#f0f6fc',
    fontSize: 15,
    fontWeight: '500',
    flexShrink: 1,
  },

  versionText: {
    color: '#8b949e',
    fontSize: 14,
  },

  footer: {
    alignItems: 'center',
    marginTop: 24,
    gap: 8,
  },

  logo: {
    color: '#3fb950',
    fontSize: 28,
    fontWeight: 'bold',
  },

  subtitle: {
    color: '#8b949e',
    fontSize: 12,
    textAlign: 'center',
  },
});
