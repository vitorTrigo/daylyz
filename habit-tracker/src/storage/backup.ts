import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { validateDailyBackup } from './backupValidation';
import type { DailyBackup } from './backupValidation';

import { getHabits } from './habits';

export async function exportHabitsBackup(): Promise<void> {
  // Recupera os hábitos usando a leitura validada.
  const habits = await getHabits();

  // Monta o conteúdo do backup.
  const backup = {
    app: 'dailyz',
    version: 1,
    exportedAt: new Date().toISOString(),
    habits,
  };

  const content = JSON.stringify(backup, null, 2);

  // Cria o arquivo temporário.
  const fileName = `dailyz-backup-${Date.now()}.json`;
  const file = new File(Paths.cache, fileName);

  await file.create();
  await file.write(content);

  // Verifica se o compartilhamento está disponível.
  const available = await Sharing.isAvailableAsync();

  if (!available) {
    throw new Error(
      'O compartilhamento de arquivos não está disponível.'
    );
  }

  // Abre o menu de compartilhamento do dispositivo.
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Exportar backup do Daily',
  });
}

export async function selectHabitsBackup(): Promise<DailyBackup | null> {
  const result = await File.pickFileAsync({
    mimeTypes: ['application/json'],
    multipleFiles: false,
  });

  if (result.canceled) {
    return null;
  }

  const file = result.result;

  console.log('Arquivo selecionado:', {
    name: file.name,
    uriType: file.uri.split(':')[0],
    size: file.size,
  });

  // Limite inicial de 5 MB.
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('O arquivo excede o limite de 5 MB.');
  }

  let content: string;

  try {
    content = await file.text();
  } catch (error) {
    console.error('Falha na leitura do arquivo:', error);

    throw new Error(
      'Não foi possível ler o arquivo selecionado.'
    );
  }

  if (new TextEncoder().encode(content).length > 5 * 1024 * 1024) {
    throw new Error('O arquivo excede o limite de 5 MB.');
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error('O arquivo não contém um JSON válido.');
  }

  return validateDailyBackup(parsed);
}
