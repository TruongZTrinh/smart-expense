import React, { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as DocumentPicker from "expo-document-picker";
import * as Crypto from "expo-crypto";
import Papa from "papaparse";
import {
  csvFields,
  csvRows,
  importRows,
  tokens,
  type Ledger,
} from "@expense/core";
export function CsvPanel({
  ledger,
  onSave,
}: {
  ledger: Ledger;
  onSave: (l: Ledger) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const p = tokens[ledger.settings.theme];
  const action = async (kind: "import" | "export") => {
    setBusy(true);
    try {
      if (kind === "export") {
        if (!(await Sharing.isAvailableAsync()))
          throw Error("Sharing is unavailable");
        const path = FileSystem.cacheDirectory + "smart-expense.csv";
        try {
          await FileSystem.writeAsStringAsync(
            path,
            Papa.unparse(
              { fields: csvFields, data: csvRows(ledger) },
              { escapeFormulae: true },
            ),
          );
          await Sharing.shareAsync(path, { mimeType: "text/csv" });
        } finally {
          await FileSystem.deleteAsync(path, { idempotent: true });
        }
      } else {
        const selected = await DocumentPicker.getDocumentAsync({
          type: ["text/csv", "text/comma-separated-values", "application/csv"],
          copyToCacheDirectory: true,
        });
        if (selected.canceled) return;
        const file = selected.assets[0];
        try {
          if ((file.size ?? 0) > 5000000) throw Error("CSV must be under 5 MB");
          const result = Papa.parse<Record<string, string>>(
            await FileSystem.readAsStringAsync(file.uri),
            { header: true, skipEmptyLines: true },
          );
          if (result.errors.length) throw Error("CSV format is invalid");
          const imported = importRows(result.data, ledger, () =>
            Crypto.randomUUID(),
          );
          await onSave(imported.ledger);
          Alert.alert(
            "Imported",
            `${imported.count} transactions added. Duplicates skipped.`,
          );
        } finally {
          await FileSystem.deleteAsync(file.uri, { idempotent: true });
        }
      }
    } catch (e) {
      Alert.alert(
        "CSV transfer",
        e instanceof Error ? e.message : "Could not transfer records",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ gap: 14 }}>
      <Text style={{ fontSize: 18, fontWeight: "700", color: p.text }}>
        CSV transfer
      </Text>
      <Text style={{ fontSize: 13, lineHeight: 21, color: p.muted }}>
        CSV files are unencrypted. Import with account and category names that
        already exist here. Export a template to see the format.
      </Text>
      {(["export", "import"] as const).map((kind) => (
        <Pressable
          key={kind}
          disabled={busy}
          accessibilityRole="button"
          onPress={() => void action(kind)}
          style={({ pressed }) => ({
            minHeight: 50,
            justifyContent: "center",
            alignItems: "center",
            borderRadius: 10,
            borderWidth: 1,
            borderColor: p.border,
            opacity: pressed || busy ? 0.5 : 1,
            backgroundColor: p.surface,
          })}
        >
          <Text style={{ fontSize: 15, fontWeight: "600", color: p.text }}>
            {busy
              ? "Working…"
              : kind === "export"
                ? "Export CSV"
                : "Import CSV"}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
