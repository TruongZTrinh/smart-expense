import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  AlertCircle,
  Camera,
  ChevronDown,
  ChevronRight,
  FileText,
  ImagePlus,
  ScanLine,
  ShieldCheck,
  Trash2,
} from "lucide-react-native";
import { tokens, type CaptureDraft } from "@expense/core";
type Palette = typeof tokens.light;
export function CaptureWorkspace({
  palette: p,
  drafts,
  busy,
  text,
  setText,
  money,
  onImage,
  onCamera,
  onFiles,
  onCancel,
  onParseText,
  onParseDocument,
  onReview,
  onDiscard,
}: {
  palette: Palette;
  drafts: CaptureDraft[];
  busy: boolean;
  text: string;
  setText: (text: string) => void;
  money: (value: number) => string;
  onImage: () => void;
  onCamera: () => void;
  onFiles: () => void;
  onCancel: () => void;
  onParseText: () => void;
  onParseDocument: () => void;
  onReview: (draft: CaptureDraft) => void;
  onDiscard: (index: number) => void;
}) {
  const s = captureStyles(p),
    [showText, setShowText] = useState(false),
    [showLimits, setShowLimits] = useState(false);
  return (
    <View style={s.workspace}>
      <View style={s.intro}>
        <Text style={s.heading}>Capture a transaction</Text>
        <Text style={s.description}>
          Start with a screenshot, receipt or PDF. Review the details before
          saving.
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Choose screenshots"
        disabled={busy}
        onPress={onImage}
        style={({ pressed }) => [
          s.primary,
          pressed && s.pressed,
          busy && s.disabled,
        ]}
      >
        <ImagePlus size={25} color="#fff" />
        <View style={s.grow}>
          <Text style={s.primaryLabel}>Choose screenshots</Text>
          <Text style={s.primaryHint}>From your photo library</Text>
        </View>
        <ChevronRight size={21} color="#fff" />
      </Pressable>
      <View style={s.sources}>
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          onPress={onCamera}
          style={({ pressed }) => [
            s.source,
            pressed && s.pressed,
            busy && s.disabled,
          ]}
        >
          <Camera size={22} color={p.accent} />
          <Text style={s.sourceLabel}>Scan a receipt</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Import PDF or image files"
          disabled={busy}
          onPress={onFiles}
          style={({ pressed }) => [
            s.source,
            pressed && s.pressed,
            busy && s.disabled,
          ]}
        >
          <FileText size={22} color={p.accent} />
          <Text style={s.sourceLabel}>Files / PDF</Text>
        </Pressable>
      </View>
      <View style={s.privacy}>
        <ShieldCheck size={15} color={p.muted} />
        <Text style={[s.meta, s.grow]}>
          Processed on this device. Nothing uploaded.
        </Text>
      </View>
      {busy && (
        <View style={s.processing} accessibilityLiveRegion="polite">
          <ActivityIndicator color={p.accent} />
          <Text style={[s.sourceLabel, s.grow]}>Reading your document...</Text>
          <Pressable
            accessibilityRole="button"
            onPress={onCancel}
            style={s.smallAction}
          >
            <Text style={s.actionLabel}>Cancel</Text>
          </Pressable>
        </View>
      )}
      <View style={s.queueHeading}>
        <Text style={s.sectionTitle}>Review queue</Text>
        <View style={s.count}>
          <Text style={s.countText}>{drafts.length}</Text>
        </View>
      </View>
      {drafts.length ? (
        drafts.map((draft, index) => (
          <DraftReviewCard
            key={index}
            draft={draft}
            index={index}
            palette={p}
            money={money}
            onReview={() => onReview(draft)}
            onDiscard={() => onDiscard(index)}
          />
        ))
      ) : (
        <View style={s.empty}>
          <View style={s.emptyIcon}>
            <ScanLine size={29} color={p.accent} />
          </View>
          <Text style={s.emptyTitle}>Your next transaction starts here</Text>
          <Text style={s.emptyText}>
            Choose a document above. Extracted details appear here for you to
            check.
          </Text>
        </View>
      )}
      <View style={s.disclosure}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showText }}
          onPress={() => setShowText(!showText)}
          style={s.disclosureHeading}
        >
          <View style={s.grow}>
            <Text style={s.sourceLabel}>Type or paste instead</Text>
            <Text style={s.meta}>Quick expenses or document text</Text>
          </View>
          <ChevronDown color={p.muted} size={20} />
        </Pressable>
        {showText && (
          <View style={s.textBody}>
            <Text style={s.sourceLabel}>Capture text</Text>
            <TextInput
              accessibilityLabel="Capture text"
              multiline
              style={s.textInput}
              placeholder="Lunch 45k, coffee 25k"
              placeholderTextColor={p.muted}
              value={text}
              onChangeText={setText}
            />
            <Pressable
              accessibilityRole="button"
              disabled={!text.trim() || busy}
              onPress={onParseText}
              style={[s.textAction, (!text.trim() || busy) && s.disabled]}
            >
              <Text style={s.actionLabel}>Create text drafts</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={!text.trim() || busy}
              onPress={onParseDocument}
              style={[s.textAction, (!text.trim() || busy) && s.disabled]}
            >
              <Text style={s.actionLabel}>Parse document text</Text>
            </Pressable>
          </View>
        )}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: showLimits }}
        onPress={() => setShowLimits(!showLimits)}
        style={s.limitsAction}
      >
        <Text style={s.meta}>Supported files and limits</Text>
        <ChevronDown size={16} color={p.muted} />
      </Pressable>
      {showLimits && (
        <Text style={s.description}>
          Choose up to 10 images or PDFs, 15 MB per file and 12 pages per PDF.
          Each PDF becomes one draft. Check that its pages belong to the same
          transaction. You can also share images/PDFs from another Android app.
        </Text>
      )}
    </View>
  );
}
function DraftReviewCard({
  draft: d,
  index,
  palette: p,
  money,
  onReview,
  onDiscard,
}: {
  draft: CaptureDraft;
  index: number;
  palette: Palette;
  money: (value: number) => string;
  onReview: () => void;
  onDiscard: () => void;
}) {
  const s = captureStyles(p),
    [expanded, setExpanded] = useState(false),
    missing = !d.amountMinor;
  return (
    <View style={s.draft}>
      <View style={s.cardTop}>
        <Text style={[s.meta, s.grow]}>
          {d.provider || d.document?.kind || "Transaction"}
        </Text>
        <View style={[s.badge, missing && s.badgeWarning]}>
          {missing && <AlertCircle size={13} color={s.warningText.color} />}
          <Text style={[s.badgeLabel, missing && s.warningText]}>
            {missing ? "Amount needed" : "Needs review"}
          </Text>
        </View>
      </View>
      <Text style={[s.amount, missing && s.missingAmount]}>
        {d.amountMinor ? money(d.amountMinor) : "Enter an amount"}
      </Text>
      <Text style={s.draftTitle}>{d.title}</Text>
      {d.occurredAt && (
        <Text style={s.meta}>
          {new Intl.DateTimeFormat("en-GB", {
            dateStyle: "medium",
            timeStyle: "short",
          }).format(new Date(d.occurredAt))}
        </Text>
      )}
      {d.warnings.length > 0 && (
        <View style={s.checks}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            onPress={() => setExpanded(!expanded)}
            style={s.checkHeading}
          >
            <AlertCircle size={16} color={s.warningText.color} />
            <Text style={[s.checkLabel, s.grow]}>
              {missing
                ? "Check the amount against your document"
                : `${d.warnings.length} ${d.warnings.length === 1 ? "detail" : "details"} to check`}
            </Text>
            <ChevronDown size={17} color={p.muted} />
          </Pressable>
          {expanded &&
            d.warnings.map((warning, i) => (
              <Text key={i} style={s.warning}>
                {warning}
              </Text>
            ))}
        </View>
      )}
      <View style={s.reviewActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Review draft ${index + 1}`}
          onPress={onReview}
          style={({ pressed }) => [s.reviewButton, pressed && s.pressed]}
        >
          <Text style={s.primaryLabel}>Review draft</Text>
          <ChevronRight size={19} color="#fff" />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Discard draft ${index + 1}`}
          onPress={onDiscard}
          style={({ pressed }) => [s.discard, pressed && s.pressed]}
        >
          <Trash2 size={19} color={p.muted} />
        </Pressable>
      </View>
    </View>
  );
}
function captureStyles(p: Palette) {
  const dark = p.bg === tokens.dark.bg;
  return StyleSheet.create({
    workspace: { gap: 16 },
    intro: { gap: 8, marginBottom: 4 },
    heading: {
      fontSize: 30,
      lineHeight: 36,
      fontWeight: "700",
      letterSpacing: -1.1,
      color: p.text,
    },
    description: { fontSize: 15, lineHeight: 23, color: p.muted },
    grow: { flex: 1, minWidth: 0 },
    primary: {
      backgroundColor: "#185B46",
      borderRadius: 18,
      padding: 18,
      minHeight: 82,
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
    },
    primaryLabel: { fontSize: 16, fontWeight: "700", color: "#fff" },
    primaryHint: {
      fontSize: 13,
      lineHeight: 20,
      color: "#d0e8dc",
      marginTop: 3,
    },
    pressed: { opacity: 0.72 },
    disabled: { opacity: 0.45 },
    sources: { flexDirection: "row", gap: 12 },
    source: {
      flex: 1,
      minHeight: 84,
      padding: 15,
      borderWidth: 1,
      borderColor: p.border,
      borderRadius: 16,
      backgroundColor: p.surface,
      gap: 10,
    },
    sourceLabel: {
      fontSize: 15,
      lineHeight: 21,
      fontWeight: "600",
      color: p.text,
    },
    privacy: { flexDirection: "row", gap: 7, alignItems: "center" },
    meta: { fontSize: 12, lineHeight: 18, color: p.muted },
    processing: {
      flexDirection: "row",
      gap: 12,
      alignItems: "center",
      padding: 12,
      backgroundColor: p.surface,
      borderRadius: 14,
    },
    smallAction: {
      minHeight: 48,
      paddingHorizontal: 10,
      justifyContent: "center",
    },
    actionLabel: { fontSize: 14, fontWeight: "700", color: p.accent },
    queueHeading: {
      flexDirection: "row",
      gap: 10,
      alignItems: "center",
      marginTop: 14,
    },
    sectionTitle: {
      fontSize: 19,
      fontWeight: "700",
      color: p.text,
      letterSpacing: -0.3,
    },
    count: {
      borderRadius: 10,
      backgroundColor: p.surface,
      minWidth: 25,
      padding: 4,
      alignItems: "center",
    },
    countText: { fontSize: 12, fontWeight: "700", color: p.muted },
    empty: {
      paddingVertical: 26,
      paddingHorizontal: 18,
      alignItems: "center",
      gap: 10,
    },
    emptyIcon: {
      backgroundColor: p.surface,
      padding: 16,
      borderRadius: 21,
      marginBottom: 3,
    },
    emptyTitle: {
      fontSize: 16,
      lineHeight: 23,
      fontWeight: "600",
      color: p.text,
      textAlign: "center",
    },
    emptyText: {
      fontSize: 14,
      lineHeight: 22,
      color: p.muted,
      textAlign: "center",
      maxWidth: 290,
    },
    disclosure: {
      borderWidth: 1,
      borderColor: p.border,
      borderRadius: 16,
      backgroundColor: p.surface,
      overflow: "hidden",
    },
    disclosureHeading: {
      minHeight: 74,
      padding: 16,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    textBody: { padding: 16, paddingTop: 0, gap: 12 },
    textInput: {
      borderWidth: 1,
      borderColor: p.border,
      backgroundColor: p.bg,
      borderRadius: 12,
      minHeight: 112,
      padding: 14,
      color: p.text,
      fontSize: 16,
      textAlignVertical: "top",
    },
    textAction: {
      minHeight: 48,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: p.border,
      justifyContent: "center",
      alignItems: "center",
      padding: 12,
    },
    limitsAction: {
      minHeight: 48,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },
    draft: {
      backgroundColor: p.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: p.border,
      padding: 18,
      gap: 9,
    },
    cardTop: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      flexWrap: "wrap",
    },
    badge: {
      backgroundColor: p.bg,
      borderRadius: 8,
      paddingHorizontal: 8,
      paddingVertical: 5,
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
    },
    badgeWarning: { backgroundColor: dark ? "#49361E" : "#FFF1D8" },
    badgeLabel: {
      fontSize: 11,
      lineHeight: 16,
      fontWeight: "600",
      color: p.muted,
    },
    warningText: { color: dark ? "#FFD28B" : "#805313" },
    amount: {
      fontSize: 28,
      lineHeight: 35,
      letterSpacing: -0.8,
      fontWeight: "700",
      fontVariant: ["tabular-nums"],
      color: p.text,
    },
    missingAmount: { fontSize: 23, color: dark ? "#FFD28B" : "#805313" },
    draftTitle: { fontSize: 14, lineHeight: 21, color: p.text },
    checks: {
      marginTop: 4,
      borderTopWidth: 1,
      borderTopColor: p.border,
      paddingTop: 3,
      gap: 4,
    },
    checkHeading: {
      minHeight: 48,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    checkLabel: { fontSize: 13, lineHeight: 20, color: p.muted },
    warning: {
      fontSize: 13,
      lineHeight: 20,
      color: p.muted,
      paddingLeft: 24,
      paddingBottom: 5,
    },
    reviewActions: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginTop: 5,
    },
    reviewButton: {
      flex: 1,
      minHeight: 49,
      borderRadius: 12,
      backgroundColor: "#185B46",
      padding: 13,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 8,
    },
    discard: {
      minWidth: 48,
      minHeight: 49,
      borderWidth: 1,
      borderColor: p.border,
      borderRadius: 12,
      justifyContent: "center",
      alignItems: "center",
    },
  });
}
